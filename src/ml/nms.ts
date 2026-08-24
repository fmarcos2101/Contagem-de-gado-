import type { BoundingBox } from '@/domain/types';

export function iou(a: BoundingBox, b: BoundingBox): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = a.width * a.height + b.width * b.height - inter;
  if (union <= 0) return 0;
  return inter / union;
}

export function centerDistanceRatio(a: BoundingBox, b: BoundingBox): number {
  const acx = a.x + a.width / 2;
  const acy = a.y + a.height / 2;
  const bcx = b.x + b.width / 2;
  const bcy = b.y + b.height / 2;
  const dist = Math.hypot(acx - bcx, acy - bcy);
  const avgSize = (Math.min(a.width, a.height) + Math.min(b.width, b.height)) / 2;
  if (avgSize <= 0) return Number.POSITIVE_INFINITY;
  return dist / avgSize;
}

/**
 * Remove detecções duplicadas da sobreposição entre tiles.
 * Equivalente a Nms.kt no módulo nativo.
 */
export function nms(detections: BoundingBox[], iouThreshold: number): BoundingBox[] {
  const sorted = [...detections].sort((a, b) => b.confidence - a.confidence);
  const suppressed = new Array(sorted.length).fill(false);
  const kept: BoundingBox[] = [];

  for (let i = 0; i < sorted.length; i += 1) {
    if (suppressed[i]) continue;
    const current = sorted[i];
    kept.push(current);
    for (let j = i + 1; j < sorted.length; j += 1) {
      if (suppressed[j]) continue;
      const other = sorted[j];
      if (iou(current, other) >= iouThreshold || centerDistanceRatio(current, other) < 0.4) {
        suppressed[j] = true;
      }
    }
  }

  return kept;
}
