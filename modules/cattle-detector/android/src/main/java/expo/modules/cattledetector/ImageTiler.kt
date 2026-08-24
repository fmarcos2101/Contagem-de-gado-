package expo.modules.cattledetector

import android.graphics.Rect
import kotlin.math.min

/**
 * Divide uma imagem grande em blocos com sobreposição.
 * O último bloco de cada eixo é alinhado à borda para manter o tamanho do tile.
 */
object ImageTiler {
  fun computeTiles(width: Int, height: Int, tileSize: Int, overlap: Int): List<Rect> {
    if (width <= 0 || height <= 0) {
      return emptyList()
    }

    if (width <= tileSize && height <= tileSize) {
      return listOf(Rect(0, 0, width, height))
    }

    val step = (tileSize - overlap).coerceAtLeast(1)
    val tiles = mutableListOf<Rect>()

    var y = 0
    while (true) {
      val y2 = min(y + tileSize, height)
      val y1 = if (y2 == height && height >= tileSize) height - tileSize else y

      var x = 0
      while (true) {
        val x2 = min(x + tileSize, width)
        val x1 = if (x2 == width && width >= tileSize) width - tileSize else x
        tiles.add(Rect(x1, y1, x2, y2))
        if (x2 >= width) break
        x += step
      }

      if (y2 >= height) break
      y += step
    }

    return tiles.distinct()
  }
}
