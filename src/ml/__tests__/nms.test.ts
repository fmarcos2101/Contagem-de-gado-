import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { BoundingBox } from '../../domain/types';
import { nms } from '../nms';

function box(partial: Partial<BoundingBox> & Pick<BoundingBox, 'x' | 'y'>): BoundingBox {
  return {
    width: 80,
    height: 80,
    confidence: 0.9,
    ...partial,
  };
}

describe('nms', () => {
  it('keeps distant animals', () => {
    const kept = nms(
      [box({ x: 10, y: 10, confidence: 0.9 }), box({ x: 400, y: 400, confidence: 0.8 })],
      0.45
    );
    assert.equal(kept.length, 2);
  });

  it('drops a duplicate in the tile overlap (high IoU)', () => {
    const kept = nms(
      [
        box({ x: 100, y: 100, width: 100, height: 80, confidence: 0.92 }),
        box({ x: 110, y: 105, width: 100, height: 80, confidence: 0.71 }),
      ],
      0.45
    );
    assert.equal(kept.length, 1);
    assert.equal(kept[0].confidence, 0.92);
  });

  it('merges near-duplicate centers even with moderate IoU', () => {
    const kept = nms(
      [
        box({ x: 50, y: 50, width: 60, height: 60, confidence: 0.8 }),
        box({ x: 62, y: 54, width: 60, height: 60, confidence: 0.6 }),
      ],
      0.45
    );
    assert.equal(kept.length, 1);
  });
});
