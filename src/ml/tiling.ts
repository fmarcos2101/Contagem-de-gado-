export type TileRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

/**
 * Divide imagens grandes em blocos com sobreposição.
 * O último bloco de cada eixo é alinhado à borda para manter o tamanho do tile.
 * A implementação nativa Android (ImageTiler.kt) deve permanecer equivalente.
 */
export function computeTiles(
  imageWidth: number,
  imageHeight: number,
  tileSize: number,
  overlap: number
): TileRect[] {
  if (imageWidth <= 0 || imageHeight <= 0) {
    return [];
  }

  if (imageWidth <= tileSize && imageHeight <= tileSize) {
    return [{ x: 0, y: 0, width: imageWidth, height: imageHeight }];
  }

  const step = Math.max(1, tileSize - overlap);
  const tiles: TileRect[] = [];

  let y = 0;
  while (true) {
    const y2 = Math.min(y + tileSize, imageHeight);
    const y1 = y2 === imageHeight && imageHeight >= tileSize ? imageHeight - tileSize : y;

    let x = 0;
    while (true) {
      const x2 = Math.min(x + tileSize, imageWidth);
      const x1 = x2 === imageWidth && imageWidth >= tileSize ? imageWidth - tileSize : x;
      tiles.push({ x: x1, y: y1, width: x2 - x1, height: y2 - y1 });
      if (x2 >= imageWidth) break;
      x += step;
    }

    if (y2 >= imageHeight) break;
    y += step;
  }

  const key = (t: TileRect) => `${t.x}:${t.y}:${t.width}:${t.height}`;
  const seen = new Set<string>();
  return tiles.filter((tile) => {
    const k = key(tile);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
