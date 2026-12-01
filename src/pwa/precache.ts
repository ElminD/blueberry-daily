/** Pure helpers for the build step that writes the service worker. */

/** Files that must never be listed in the precache. */
const SKIPPED = [/\.map$/, /(^|\/)sw\.js$/, /(^|\/)_headers$/, /(^|\/)_redirects$/];

/**
 * Turns the files in the build output (paths relative to dist, forward slashes) into the URLs the
 * worker precaches. The shell is the base path (the cached index.html), plus every other built
 * file under it. `base` is Vite's base: "/" at a domain root, "/blueberry-daily/" on GitHub Pages.
 * Output is sorted so the same build always gives the same list.
 */
export function buildPrecacheList(files: readonly string[], base = '/'): string[] {
  const root = base.endsWith('/') ? base : `${base}/`;
  const urls = new Set<string>([root]);
  for (const file of files) {
    const path = file.replace(/\\/g, '/').replace(/^\.?\//, '');
    if (SKIPPED.some((pattern) => pattern.test(path))) continue;
    if (path === 'index.html') continue;
    urls.add(`${root}${path}`);
  }
  return [...urls].sort();
}

/** A short stable hash of text, used to name the cache so each build gets its own. */
export function hashText(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Fills the placeholders in the worker template. */
export function renderWorker(template: string, urls: readonly string[], version: string): string {
  return template.replace('__PRECACHE_URLS__', JSON.stringify(urls)).replace('__CACHE_VERSION__', JSON.stringify(version));
}
