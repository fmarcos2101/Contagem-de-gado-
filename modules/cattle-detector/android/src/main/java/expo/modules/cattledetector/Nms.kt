package expo.modules.cattledetector

import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

/**
 * NMS entre tiles: remove duplicatas da região de sobreposição.
 * Além do IoU clássico, funde caixas com centros muito próximos
 * (animal cortado/duplicado na borda do bloco).
 */
object Nms {
  fun iou(a: DetectionResult, b: DetectionResult): Float {
    val x1 = max(a.x, b.x)
    val y1 = max(a.y, b.y)
    val x2 = min(a.x + a.width, b.x + b.width)
    val y2 = min(a.y + a.height, b.y + b.height)
    val inter = max(0f, x2 - x1) * max(0f, y2 - y1)
    val union = a.width * a.height + b.width * b.height - inter
    if (union <= 0f) return 0f
    return inter / union
  }

  fun centerDistanceRatio(a: DetectionResult, b: DetectionResult): Float {
    val acx = a.x + a.width / 2f
    val acy = a.y + a.height / 2f
    val bcx = b.x + b.width / 2f
    val bcy = b.y + b.height / 2f
    val dx = acx - bcx
    val dy = acy - bcy
    val dist = sqrt(dx * dx + dy * dy)
    val avgSize = (min(a.width, a.height) + min(b.width, b.height)) / 2f
    if (avgSize <= 0f) return Float.MAX_VALUE
    return dist / avgSize
  }

  fun suppress(detections: List<DetectionResult>, iouThreshold: Float): List<DetectionResult> {
    val sorted = detections.sortedByDescending { it.confidence }
    val suppressed = BooleanArray(sorted.size)
    val kept = mutableListOf<DetectionResult>()

    for (i in sorted.indices) {
      if (suppressed[i]) continue
      val current = sorted[i]
      kept.add(current)
      for (j in i + 1 until sorted.size) {
        if (suppressed[j]) continue
        val other = sorted[j]
        if (iou(current, other) >= iouThreshold || centerDistanceRatio(current, other) < 0.4f) {
          suppressed[j] = true
        }
      }
    }

    return kept
  }
}
