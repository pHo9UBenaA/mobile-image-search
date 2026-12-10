import assert from 'node:assert/strict';
import fc from 'fast-check';
import { test } from 'vitest';
import { isNonEmptyImage } from '../public/image-file.js';

test('accepts a non-empty phone photo', () => {
  assert.equal(isNonEmptyImage(new File(['photo'], 'photo.heic', { type: 'image/heic' })), true);
});

test('rejects a missing file', () => {
  assert.equal(isNonEmptyImage(null), false);
});

test('rejects every empty image and accepts the same image type with bytes', () => {
  const imageSubtype = fc.stringMatching(/^[a-z][a-z0-9+.-]{0,24}$/);
  fc.assert(fc.property(imageSubtype, fc.uint8Array({ minLength: 1 }), (subtype, bytes) => {
    const options = { type: `image/${subtype}` };
    assert.equal(isNonEmptyImage(new File([], 'photo', options)), false);
    assert.equal(isNonEmptyImage(new File([bytes], 'photo', options)), true);
  }));
});

test('fuzzes file metadata without trusting the filename to identify images', () => {
  const mimeType = fc.oneof(fc.string(), fc.string().map((suffix) => `text/image/${suffix}`));
  fc.assert(fc.property(mimeType, fc.string(), fc.uint8Array({ minLength: 1 }), (type, name, bytes) => {
    const file = new File([bytes], `${name}.png`, { type });
    fc.pre(!file.type.startsWith('image/'));
    assert.equal(isNonEmptyImage(file), false);
  }), { numRuns: 500 });
});
