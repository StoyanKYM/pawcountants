import { getParts } from '@/lib/receipt-photo';

test.each([
  [3000, 4000],
  [4000, 3000],
  [3456, 4608],
  [1500, 2000],
  [1400, 1400],
  [1401, 2800],
  [720, 1280],
])('a code anywhere in a picture of %s x %s is whole in one part', (width, height) => {
  const parts = getParts(width, height);
  for (const part of parts) {
    expect(part.originX).toBeGreaterThanOrEqual(0);
    expect(part.originY).toBeGreaterThanOrEqual(0);
    expect(part.originX + part.width).toBeLessThanOrEqual(width);
    expect(part.originY + part.height).toBeLessThanOrEqual(height);
  }

  const size = Math.min(700, width, height);
  for (let x = 0; x <= width - size; x += 20) {
    for (let y = 0; y <= height - size; y += 20) {
      const isInOne = parts.some(
        (part) =>
          x >= part.originX &&
          y >= part.originY &&
          x + size <= part.originX + part.width &&
          y + size <= part.originY + part.height
      );
      if (!isInOne) {
        throw new Error(`No part holds a code at ${x}, ${y}.`);
      }
    }
  }
});

test('the middle of the picture comes first, and a usual picture has 20 parts', () => {
  const parts = getParts(3000, 4000);
  expect(parts).toHaveLength(20);
  expect(parts[0].originY).toBe(1300);
  expect([533, 1067]).toContain(parts[0].originX);
});

test('a small picture is one part', () => {
  expect(getParts(1280, 960)).toEqual([{ originX: 0, originY: 0, width: 1280, height: 960 }]);
});
