package expo.modules.cattledetector

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapRegionDecoder
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.net.Uri
import java.io.File
import java.nio.FloatBuffer
import kotlin.math.max
import kotlin.math.min

data class DetectionResult(
  val x: Float,
  val y: Float,
  val width: Float,
  val height: Float,
  val confidence: Float,
  val classId: Int
)

data class DetectConfig(
  val confidenceThreshold: Float = 0.25f,
  val nmsIou: Float = 0.45f,
  val classIds: List<Int> = listOf(19),
  val tileSize: Int = 960,
  val overlap: Int = 240
)

object YoloOnnxDetector {
  private val env: OrtEnvironment = OrtEnvironment.getEnvironment()
  private var session: OrtSession? = null
  private var inputName: String = "images"
  private var inputSize: Int = 640

  @Synchronized
  fun isLoaded(): Boolean = session != null

  @Synchronized
  fun loadFromAssets(context: Context) {
    val dest = File(context.filesDir, "yolov8n.onnx")
    if (!dest.exists() || dest.length() == 0L) {
      context.assets.open("models/yolov8n.onnx").use { input ->
        dest.outputStream().use { output -> input.copyTo(output) }
      }
    }
    load(dest.absolutePath)
  }

  @Synchronized
  fun load(modelPath: String) {
    val file = File(modelPath.removePrefix("file://"))
    if (!file.exists()) {
      throw IllegalArgumentException("Modelo ONNX não encontrado: $modelPath")
    }

    session?.close()
    val opts = OrtSession.SessionOptions()
    opts.setIntraOpNumThreads(4)
    opts.setOptimizationLevel(OrtSession.SessionOptions.OptLevel.ALL_OPT)
    session = env.createSession(file.absolutePath, opts)

    val loaded = session!!
    inputName = loaded.inputNames.iterator().next()
    val inputInfo = loaded.inputInfo[inputName]?.info
    if (inputInfo is ai.onnxruntime.TensorInfo) {
      val shape = inputInfo.shape
      if (shape.size >= 4 && shape[2] > 0) {
        inputSize = shape[2].toInt()
      }
    }
  }

  @Synchronized
  fun detect(context: Context, imageUri: String, config: DetectConfig): List<DetectionResult> {
    val loaded = session ?: throw IllegalStateException("Modelo ONNX não carregado")
    val file = resolveFile(context, imageUri)
    val bounds = decodeBounds(file)
    val tiles = ImageTiler.computeTiles(bounds.first, bounds.second, config.tileSize, config.overlap)
    val raw = mutableListOf<DetectionResult>()

    val decoder = createDecoder(file)
    try {
      val options = BitmapFactory.Options().apply {
        inPreferredConfig = Bitmap.Config.ARGB_8888
      }
      for (tile in tiles) {
        val bitmap = decoder.decodeRegion(tile, options) ?: continue
        try {
          raw += inferTile(loaded, bitmap, tile, config)
        } finally {
          bitmap.recycle()
        }
      }
    } finally {
      decoder.recycle()
    }

    return Nms.suppress(raw, config.nmsIou)
  }

  private fun inferTile(
    session: OrtSession,
    bitmap: Bitmap,
    tile: Rect,
    config: DetectConfig
  ): List<DetectionResult> {
    val (letterboxed, scale, pad) = letterbox(bitmap, inputSize)
    val tensor = toNchwTensor(letterboxed, inputSize)
    if (letterboxed != bitmap) {
      letterboxed.recycle()
    }

    tensor.use { input ->
      val feeds = mapOf(inputName to input)
      session.run(feeds).use { results ->
        val output = results[0]
        return parseYoloOutput(output, tile, scale, pad.first, pad.second, config)
      }
    }
  }

  private fun parseYoloOutput(
    output: ai.onnxruntime.OnnxValue,
    tile: Rect,
    scale: Float,
    padX: Float,
    padY: Float,
    config: DetectConfig
  ): List<DetectionResult> {
    val tensor = output as OnnxTensor
    val shape = tensor.info.shape
    if (shape.size < 3) return emptyList()

    val d1 = shape[1].toInt()
    val d2 = shape[2].toInt()
    val transposed = d1 < d2
    val numAttrs = if (transposed) d1 else d2
    val numPreds = if (transposed) d2 else d1
    val hasObjectness = numAttrs == 85
    val classOffset = if (hasObjectness) 5 else 4
    val numClasses = numAttrs - classOffset
    val allowedClasses = if (numClasses == 1) listOf(0) else config.classIds
    val buffer = tensor.floatBuffer.duplicate()
    buffer.rewind()
    val data = FloatArray(buffer.remaining())
    buffer.get(data)

    fun at(attr: Int, pred: Int): Float {
      return if (transposed) {
        data[attr * numPreds + pred]
      } else {
        data[pred * numAttrs + attr]
      }
    }

    val detections = mutableListOf<DetectionResult>()
    for (i in 0 until numPreds) {
      var bestClass = 0
      var bestScore = 0f
      for (c in 0 until numClasses) {
        val score = at(classOffset + c, i)
        if (score > bestScore) {
          bestScore = score
          bestClass = c
        }
      }

      val objectness = if (hasObjectness) at(4, i) else 1f
      val confidence = objectness * bestScore
      if (confidence < config.confidenceThreshold) continue
      if (allowedClasses.isNotEmpty() && !allowedClasses.contains(bestClass)) continue

      var cx = at(0, i)
      var cy = at(1, i)
      var w = at(2, i)
      var h = at(3, i)

      if (cx <= 1.5f && cy <= 1.5f && w <= 1.5f && h <= 1.5f) {
        cx *= inputSize
        cy *= inputSize
        w *= inputSize
        h *= inputSize
      }

      val xTile = (cx - w / 2f - padX) / scale
      val yTile = (cy - h / 2f - padY) / scale
      val wOrig = w / scale
      val hOrig = h / scale

      val x = (tile.left + xTile).coerceIn(0f, tile.right.toFloat())
      val y = (tile.top + yTile).coerceIn(0f, tile.bottom.toFloat())
      val maxW = tile.right - x
      val maxH = tile.bottom - y
      val boxW = wOrig.coerceIn(1f, max(1f, maxW))
      val boxH = hOrig.coerceIn(1f, max(1f, maxH))

      detections.add(
        DetectionResult(
          x = x,
          y = y,
          width = boxW,
          height = boxH,
          confidence = confidence,
          classId = bestClass
        )
      )
    }

    return detections
  }

  private fun letterbox(src: Bitmap, size: Int): Triple<Bitmap, Float, Pair<Float, Float>> {
    val scale = min(size.toFloat() / src.width, size.toFloat() / src.height)
    val newW = max(1, (src.width * scale).toInt())
    val newH = max(1, (src.height * scale).toInt())
    val padX = (size - newW) / 2f
    val padY = (size - newH) / 2f
    val out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(out)
    canvas.drawColor(Color.rgb(114, 114, 114))
    val scaled = Bitmap.createScaledBitmap(src, newW, newH, true)
    canvas.drawBitmap(scaled, padX, padY, Paint(Paint.FILTER_BITMAP_FLAG))
    if (scaled != src) {
      scaled.recycle()
    }
    return Triple(out, scale, padX to padY)
  }

  private fun toNchwTensor(bitmap: Bitmap, size: Int): OnnxTensor {
    val pixels = IntArray(size * size)
    bitmap.getPixels(pixels, 0, size, 0, 0, size, size)
    val area = size * size
    val r = FloatArray(area)
    val g = FloatArray(area)
    val b = FloatArray(area)
    for (i in pixels.indices) {
      val p = pixels[i]
      r[i] = ((p shr 16) and 0xFF) / 255f
      g[i] = ((p shr 8) and 0xFF) / 255f
      b[i] = (p and 0xFF) / 255f
    }
    val floatBuf = FloatBuffer.allocate(3 * area)
    floatBuf.put(r)
    floatBuf.put(g)
    floatBuf.put(b)
    floatBuf.rewind()
    return OnnxTensor.createTensor(env, floatBuf, longArrayOf(1, 3, size.toLong(), size.toLong()))
  }

  private fun resolveFile(context: Context, imageUri: String): File {
    val raw = imageUri.removePrefix("file://")
    val file = File(raw)
    if (file.exists()) return file

    val uri = Uri.parse(imageUri)
    val dest = File(context.cacheDir, "detect-${System.currentTimeMillis()}.jpg")
    context.contentResolver.openInputStream(uri)?.use { input ->
      dest.outputStream().use { output -> input.copyTo(output) }
    } ?: throw IllegalArgumentException("Não foi possível abrir a imagem")
    return dest
  }

  private fun decodeBounds(file: File): Pair<Int, Int> {
    val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(file.absolutePath, options)
    if (options.outWidth <= 0 || options.outHeight <= 0) {
      throw IllegalArgumentException("Imagem inválida")
    }
    return options.outWidth to options.outHeight
  }

  @Suppress("DEPRECATION")
  private fun createDecoder(file: File): BitmapRegionDecoder {
    return BitmapRegionDecoder.newInstance(file.absolutePath, false)
      ?: throw IllegalStateException("Falha ao decodificar a imagem")
  }
}
