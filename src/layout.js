function documentBounds(rect, scroll) {
  return {
    l: rect.left,
    r: rect.right,
    t: rect.top + scroll,
    b: rect.bottom + scroll,
    w: rect.width,
    h: rect.height,
  };
}

function bounds(element, scroll) {
  return documentBounds(element.getBoundingClientRect(), scroll);
}

function lineBounds(element, scroll) {
  if (element.matches('h1,h2,p') && !element.querySelector('button')) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const lines = [];
    while (walker.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      for (const rect of range.getClientRects()) {
        if (rect.width > 1) lines.push(documentBounds(rect, scroll));
      }
    }
    if (lines.length) return lines;
  }
  return [bounds(element, scroll)];
}

function placeEmbeddedDisplay(scroll, pitch) {
  const element = document.querySelector('#embedded');
  const slot = bounds(element.parentElement, scroll);
  const label = bounds(element.parentElement.previousElementSibling, scroll);
  const x = Math.ceil(slot.l / pitch) * pitch;
  const y = Math.max(Math.round(slot.t / pitch), Math.ceil(label.b / pitch)) * pitch;
  const cols = Math.max(0, Math.min(6, Math.floor((slot.r - x) / pitch)));

  element.style.left = x - slot.l + 'px';
  element.style.top = y - slot.t + 'px';
  element.style.width = cols * pitch + 'px';
  element.style.height = 2 * pitch + 'px';
  return { x, y, cols };
}

export function measureLayout({ scroll, pitch, size, clearance }) {
  const zones = [];
  const parts = [];
  for (const element of document.querySelectorAll('[data-zone]')) {
    const fontSize = parseFloat(getComputedStyle(element).fontSize) || 16;
    const pad = size * clearance + Math.max(0, fontSize - 24) * .22;
    const reveals = element.classList.contains('reveal') && !element.classList.contains('pixel');
    for (const rect of lineBounds(element, scroll)) {
      zones.push({ l: rect.l - pad, r: rect.r + pad, t: rect.t - pad, b: rect.b + pad });
      if (reveals) {
        const kind = element.matches('img') ? 'image' : element.matches('button,a') ? 'button' : 'text';
        parts.push({ element, rect, index: parts.length, kind });
      }
    }
  }

  const accents = Array.from(document.querySelectorAll('[data-accent]'), element => bounds(element, scroll));
  const glyphRegions = Array.from(document.querySelectorAll('.pixel'), element => ({
    id: element.id,
    rect: bounds(element, scroll),
  }));
  const dividers = Array.from(document.querySelectorAll('[data-divider]'), element => ({
    ...bounds(element, scroll),
    type: element.dataset.divider,
  }));

  const embedded = placeEmbeddedDisplay(scroll, pitch);
  return { zones, parts, accents, glyphRegions, dividers, embedded };
}

export function measureFrame(scroll) {
  return {
    scrollHeight: document.documentElement.scrollHeight,
    footerTop: document.querySelector('#footer').getBoundingClientRect().top + scroll,
  };
}
