// Layout audit for Blueberry Daily. Paste this whole file as one expression into the browser
// (the ui-pass agent runs it with the browser pane's javascript tool) on any screen, at a phone
// size. It returns a JSON report of layout problems on what is showing right now:
//
//   page-overflow   the page scrolls sideways
//   off-screen      a visible element sticks out past the left or right edge
//   clipped-text    text cut off inside its box (it is wider or taller than the box shows)
//   overlap         two pieces of content (text, buttons, fields, sprites) sit on top of each other
//   small-target    a button or field smaller than 32x32 CSS px (44 is the comfortable size)
//   tiny-text       text under 12 CSS px
//   below-fold      on a screen that should fit the phone (no scrolling), a button sits below the bottom
//   empty-graphic   an image or sprite with no size
//
// Decorative layers (aria-hidden, the falling fruit, the page pattern) are ignored. Each issue
// names the element with a short CSS path and its box, so a fix can find it in the code.
(() => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const issues = [];
  const add = (type, el, detail) => issues.push({ type, at: path(el), text: label(el), box: box(el), detail });

  function path(el) {
    const parts = [];
    for (let node = el; node && node.nodeType === 1 && node !== document.body && parts.length < 4; node = node.parentElement) {
      const cls = [...node.classList].filter((c) => !c.startsWith('bb-frame')).slice(0, 2);
      parts.unshift(node.tagName.toLowerCase() + (cls.length ? '.' + cls.join('.') : ''));
    }
    return parts.join(' > ');
  }
  function label(el) {
    const text = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
    return text.length > 40 ? text.slice(0, 40) + '…' : text;
  }
  function box(el) {
    const r = el.getBoundingClientRect();
    return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
  }
  function decorative(el) {
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      if (node.getAttribute('aria-hidden') === 'true') return true;
      if (node.classList.contains('falling-fruit')) return true;
    }
    return false;
  }
  function visible(el) {
    const r = el.getBoundingClientRect();
    // Nothing to see, or screen-reader-only text clipped to a 1px box on purpose.
    if (r.width <= 1 && r.height <= 1) return false;
    const style = getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0.05;
  }
  const all = [...document.querySelectorAll('body *')].filter((el) => visible(el) && !decorative(el));

  // The page scrolling sideways.
  const scrollW = document.documentElement.scrollWidth;
  if (scrollW > vw + 1) issues.push({ type: 'page-overflow', detail: `page is ${scrollW}px wide on a ${vw}px screen` });

  // Elements sticking out past the sides (only the outermost offender of a nested group).
  const offenders = all.filter((el) => {
    const r = el.getBoundingClientRect();
    return r.right > vw + 1 || r.left < -1;
  });
  for (const el of offenders) {
    if (offenders.some((other) => other !== el && other.contains(el))) continue;
    const r = el.getBoundingClientRect();
    add('off-screen', el, `spans ${Math.round(r.left)} to ${Math.round(r.right)} on a ${vw}px screen`);
  }

  // Text cut off in its box: only boxes that hide overflow, or set an ellipsis.
  for (const el of all) {
    if (!el.textContent || !el.textContent.trim() || el.children.length > 3) continue;
    const style = getComputedStyle(el);
    const hides = ['hidden', 'clip'].includes(style.overflowX) || ['hidden', 'clip'].includes(style.overflowY) || style.textOverflow === 'ellipsis';
    if (!hides) continue;
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2) {
      add('clipped-text', el, `content ${el.scrollWidth}x${el.scrollHeight} in a ${el.clientWidth}x${el.clientHeight} box`);
    }
  }

  // Content sitting on top of other content.
  const candidates = all.filter((el) => {
    if (el.matches('button, a[href], input, select, textarea, [role="button"], [role="img"], img, h1, h2, h3')) return true;
    // Leaf text: a paragraph or span with its own text and no element children.
    return el.matches('p, span, label, li') && el.children.length === 0 && el.textContent.trim().length > 0;
  });
  // Only the outermost piece of content counts (a sprite inside a button is the button).
  const content = candidates.filter((el) => !candidates.some((other) => other !== el && other.contains(el)));
  const rects = content.map((el) => [el, el.getBoundingClientRect()]);
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const [a, ra] = rects[i];
      const [b, rb] = rects[j];
      if (a.contains(b) || b.contains(a)) continue;
      const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (w > 4 && h > 4) {
        issues.push({ type: 'overlap', at: `${path(a)}  ×  ${path(b)}`, text: `${label(a)} × ${label(b)}`, box: [box(a), box(b)], detail: `${Math.round(w)}x${Math.round(h)}px overlap` });
      }
    }
  }

  // Tap targets and text sizes.
  for (const el of all) {
    if (el.matches('button, a[href], input, select, textarea, [role="button"]') && !el.disabled) {
      const r = el.getBoundingClientRect();
      if (r.width < 32 || r.height < 32) add('small-target', el, `${Math.round(r.width)}x${Math.round(r.height)}px`);
    }
    if (el.children.length === 0 && el.textContent.trim()) {
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 12) add('tiny-text', el, `${size}px`);
    }
    if (el.matches('img, svg[role="img"]')) {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) add('empty-graphic', el, 'no size');
    }
  }

  // Screens meant to fit the phone without scrolling (play screens): buttons below the bottom edge.
  const fitsPhone = document.querySelector('.word-screen, .map-play, .sudoku-screen, .play-screen, .show');
  // Results pages are long on purpose and scroll.
  const isResults = document.querySelector('.results-summary, [class*="results"]');
  if (fitsPhone && !isResults) {
    for (const el of all.filter((e) => e.matches('button'))) {
      const r = el.getBoundingClientRect();
      if (r.bottom > vh + 1) add('below-fold', el, `bottom at ${Math.round(r.bottom)} on an ${vh}px screen`);
    }
  }

  const counts = issues.reduce((acc, issue) => ({ ...acc, [issue.type]: (acc[issue.type] || 0) + 1 }), {});
  return { url: location.pathname + location.search, viewport: `${vw}x${vh}`, counts, issues: issues.slice(0, 60) };
})();
