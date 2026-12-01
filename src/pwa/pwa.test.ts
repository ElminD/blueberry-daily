import { describe, expect, it } from 'vitest';
import { buildPrecacheList, hashText, renderWorker } from './precache';
import { shouldReloadNow } from './reload';

describe('buildPrecacheList', () => {
  const files = [
    'index.html',
    'manifest.webmanifest',
    'icon-192.png',
    'assets/index-abc123.js',
    'assets/index-abc123.css',
    'assets/index-abc123.js.map',
    'assets/jersey-15-latin-400-normal-xyz.woff2',
    'sw.js',
    '_headers',
  ];

  it('lists the shell as "/" and every built file, without maps, the worker or header files', () => {
    expect(buildPrecacheList(files)).toEqual([
      '/',
      '/assets/index-abc123.css',
      '/assets/index-abc123.js',
      '/assets/jersey-15-latin-400-normal-xyz.woff2',
      '/icon-192.png',
      '/manifest.webmanifest',
    ]);
  });

  it('is stable regardless of input order and handles Windows separators', () => {
    expect(buildPrecacheList([...files].reverse())).toEqual(buildPrecacheList(files));
    expect(buildPrecacheList(['assets\\a.js'])).toEqual(['/', '/assets/a.js']);
  });

  it('puts every URL under the base path when the app is not at the domain root', () => {
    expect(buildPrecacheList(['index.html', 'assets/a.js', 'icon-192.png'], '/blueberry-daily/')).toEqual([
      '/blueberry-daily/',
      '/blueberry-daily/assets/a.js',
      '/blueberry-daily/icon-192.png',
    ]);
    expect(buildPrecacheList(['assets/a.js'], '/blueberry-daily')).toEqual(['/blueberry-daily/', '/blueberry-daily/assets/a.js']);
  });
});

describe('renderWorker', () => {
  it('fills both placeholders', () => {
    const out = renderWorker('const A = __PRECACHE_URLS__; const V = __CACHE_VERSION__;', ['/', '/a.js'], 'v1');
    expect(out).toBe('const A = ["/","/a.js"]; const V = "v1";');
  });

  it('hashes different text differently and the same text the same', () => {
    expect(hashText('a')).toBe(hashText('a'));
    expect(hashText('a')).not.toBe(hashText('b'));
  });
});

describe('shouldReloadNow', () => {
  const base = { hadController: true, isPlaying: false, alreadyReloaded: false };

  it('reloads when an update takes over and she is not in a Level', () => {
    expect(shouldReloadNow(base)).toBe(true);
  });

  it('does not reload on the very first install', () => {
    expect(shouldReloadNow({ ...base, hadController: false })).toBe(false);
  });

  it('never reloads during a Level', () => {
    expect(shouldReloadNow({ ...base, isPlaying: true })).toBe(false);
  });

  it('never reloads twice', () => {
    expect(shouldReloadNow({ ...base, alreadyReloaded: true })).toBe(false);
  });
});
