import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { computeTiles } from '../tiling';

describe('computeTiles', () => {
  it('keeps a small image as a single tile', () => {
    const tiles = computeTiles(640, 480, 960, 240);
    assert.deepEqual(tiles, [{ x: 0, y: 0, width: 640, height: 480 }]);
  });

  it('covers a large image without gaps', () => {
    const width = 4000;
    const height = 3000;
    const tileSize = 960;
    const overlap = 240;
    const tiles = computeTiles(width, height, tileSize, overlap);
    assert.ok(tiles.length > 1);

    const coverage = Array.from({ length: height }, () => Array(width).fill(false));
    for (const tile of tiles) {
      for (let y = tile.y; y < tile.y + tile.height; y += 1) {
        for (let x = tile.x; x < tile.x + tile.width; x += 1) {
          coverage[y][x] = true;
        }
      }
    }

    for (let y = 0; y < height; y += 97) {
      for (let x = 0; x < width; x += 97) {
        assert.equal(coverage[y][x], true, `gap at ${x},${y}`);
      }
    }
  });

  it('overlaps adjacent tiles so animals on edges can be merged later', () => {
    const tiles = computeTiles(2000, 960, 960, 240);
    assert.ok(tiles.length >= 2);
    const [first, second] = tiles;
    const overlapWidth = first.x + first.width - second.x;
    assert.ok(overlapWidth >= 240);
  });

  it('aligns the last tile to the image edge', () => {
    const tiles = computeTiles(1000, 1000, 640, 128);
    const last = tiles[tiles.length - 1];
    assert.equal(last.x + last.width, 1000);
    assert.equal(last.y + last.height, 1000);
  });
});
