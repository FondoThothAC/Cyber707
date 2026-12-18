import { describe, expect, it } from 'vitest';
import { publicAssetUrl, viteBaseUrl } from '../../../src/config/publicPaths';

describe('viteBaseUrl', () => {
  it('returns the configured base or root', () => {
    expect(viteBaseUrl()).toBe('/');
  });
});

describe('publicAssetUrl', () => {
  it('prefixes root-relative paths with the base and leaves other URLs untouched', () => {
    expect(publicAssetUrl('/models/ferrari.glb', '/kino-vice/')).toBe('/kino-vice/models/ferrari.glb');
    expect(publicAssetUrl('/draco/', '/kino-vice')).toBe('/kino-vice/draco/');
    expect(publicAssetUrl('https://example.com/x.png', '/kino-vice/')).toBe('https://example.com/x.png');
    expect(publicAssetUrl('//cdn.example.com/x.png', '/kino-vice/')).toBe('//cdn.example.com/x.png');
    expect(publicAssetUrl('relative.png', '/kino-vice/')).toBe('relative.png');
  });

  it('uses the runtime base by default', () => {
    expect(publicAssetUrl('/audio/x.mp3')).toBe('/audio/x.mp3');
  });
});
