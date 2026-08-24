package expo.modules.cattledetector

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class CattleDetectorModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CattleDetector")

    AsyncFunction("isAvailable") {
      true
    }

    AsyncFunction("loadModel") { modelPath: String ->
      val context = appContext.reactContext
        ?: throw IllegalStateException("Contexto Android indisponível")
      if (modelPath.isBlank()) {
        YoloOnnxDetector.loadFromAssets(context)
      } else {
        YoloOnnxDetector.load(modelPath)
      }
      true
    }

    AsyncFunction("detect") { imageUri: String, options: Map<String, Any>? ->
      val context = appContext.reactContext
        ?: throw IllegalStateException("Contexto Android indisponível")
      val classIds = (options?.get("classIds") as? List<*>)?.mapNotNull { value ->
        (value as? Number)?.toInt()
      } ?: listOf(19)
      val config = DetectConfig(
        confidenceThreshold = (options?.get("confidenceThreshold") as? Number)?.toFloat() ?: 0.25f,
        nmsIou = (options?.get("nmsIou") as? Number)?.toFloat() ?: 0.45f,
        classIds = classIds,
        tileSize = (options?.get("tileSize") as? Number)?.toInt() ?: 960,
        overlap = (options?.get("overlap") as? Number)?.toInt() ?: 240
      )
      YoloOnnxDetector.detect(context, imageUri, config).map { det ->
        mapOf(
          "x" to det.x,
          "y" to det.y,
          "width" to det.width,
          "height" to det.height,
          "confidence" to det.confidence,
          "classId" to det.classId
        )
      }
    }
  }
}
