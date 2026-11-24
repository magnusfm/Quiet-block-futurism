import { BOUNDARY_GAP } from './lattice.js';
import { clamp } from './math.js';
import { rgb, tileColor } from './palette.js';

const LAB_DEFAULTS = { size: 30, pad: 10, flow: 8, contrast: 4, accent: '#efb58c' };

export function bindStudioInput({ invalidate, replay, restart, togglePause, isPaused }) {
  const rail = document.querySelector('#rail');
  const railMarker = rail.querySelector('b');
  const pause = document.querySelector('#pause');
  const controls = Object.fromEntries(Object.keys(LAB_DEFAULTS)
    .map(id => [id, document.getElementById(id)]));
  const config = {
    size: LAB_DEFAULTS.size,
    pad: LAB_DEFAULTS.pad / 10,
    flow: LAB_DEFAULTS.flow / 100,
    contrast: LAB_DEFAULTS.contrast,
    accent: LAB_DEFAULTS.accent,
  };
  const pointer = { x: -1000, y: -1000, strength: 0 };
  let lastPointer;
  let pulse = null;
  let activeSection = 'experience';

  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || event.target.closest('button,a,input,#rail')) {
      pointer.strength = 0;
      return;
    }
    const now = performance.now();
    const elapsed = Math.max(8, now - (lastPointer?.time || now - 16));
    const speed = Math.hypot(event.clientX - (lastPointer?.x ?? event.clientX),
      event.clientY - (lastPointer?.y ?? event.clientY)) / elapsed;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.strength = 1 / (1 + speed * 1.6);
    lastPointer = { x: pointer.x, y: pointer.y, time: now };
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.strength = 0; });

  window.addEventListener('scroll', () => {
    const sections = [...document.querySelectorAll('main section')];
    const current = sections.reduce((a, b) =>
      Math.abs(b.getBoundingClientRect().top - 100) < Math.abs(a.getBoundingClientRect().top - 100) ? b : a);
    if (current.id === activeSection) return;
    activeSection = current.id;
    for (const link of document.querySelectorAll('nav a')) {
      link.classList.toggle('active', link.hash === '#' + activeSection);
    }
  }, { passive: true });

  function updateLab() {
    config.size = +controls.size.value;
    config.pad = +controls.pad.value / 10;
    config.flow = +controls.flow.value / 100;
    config.contrast = +controls.contrast.value;
    config.accent = controls.accent.value;
    document.documentElement.style.setProperty('--pitch', config.size + BOUNDARY_GAP + 'px');
    document.documentElement.style.setProperty('--accent', config.accent);
    document.documentElement.style.setProperty('--tile', rgb(tileColor(config.contrast)));
    document.querySelector('#sizeOut').textContent = config.size + ' px';
    document.querySelector('#padOut').textContent = config.pad.toFixed(1) + ' ×';
    document.querySelector('#flowOut').textContent = Math.round(config.flow * 100) + '%';
    document.querySelector('#contrastOut').textContent = config.contrast;
    invalidate();
  }

  function syncPauseButton() {
    const paused = isPaused();
    pause.textContent = paused ? 'Resume motion' : 'Pause motion';
    pause.setAttribute('aria-pressed', paused);
  }

  document.querySelector('#replay').onclick = replay;
  document.querySelector('#restart').onclick = restart;
  pause.onclick = () => {
    togglePause();
    syncPauseButton();
  };
  if (isPaused()) syncPauseButton();

  for (const control of Object.values(controls)) control.oninput = updateLab;
  document.querySelector('#reset').onclick = () => {
    for (const [id, value] of Object.entries(LAB_DEFAULTS)) controls[id].value = value;
    updateLab();
  };

  function startPulse(x, y, kind) {
    pulse = { x, y: y + scrollY, time: performance.now(), kind };
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('.material-button');
    if (!button) {
      const overContent = event.target.closest(
        '[data-zone], [data-accent], .embedded-study, #rail, a, button, input, select, textarea, label, summary, [contenteditable]',
      );
      if (!isPaused() && !event.defaultPrevented && event.pointerType === 'mouse' && event.button === 0 &&
          !overContent && window.getSelection()?.isCollapsed !== false) {
        startPulse(event.clientX, event.clientY, 'grid');
      }
      return;
    }

    const rect = button.getBoundingClientRect();
    const x = event.detail ? event.clientX : rect.left + rect.width / 2;
    const y = event.detail ? event.clientY : rect.top + rect.height / 2;
    if (!isPaused()) {
      const marker = document.createElement('span');
      marker.className = 'pulse';
      marker.style.left = x - rect.left + 'px';
      marker.style.top = y - rect.top + 'px';
      button.append(marker);
      setTimeout(() => marker.remove(), 700);
      startPulse(x, y, 'button');
    }

    button.classList.remove('pulsing');
    void button.offsetWidth;
    button.classList.add('pulsing');
    if (!button.dataset.demo) return;
    const feedback = document.querySelector('#feedback');
    if (button.dataset.demo === 'Solid') {
      button.classList.add('confirmed');
      button.textContent = 'Sent ✓';
      feedback.textContent = 'Solid / sent (demo only)';
    } else if (button.dataset.demo === 'Outline') {
      const selected = button.classList.toggle('confirmed');
      button.textContent = selected ? 'Selected ✓' : 'Outline ↗';
      button.setAttribute('aria-pressed', selected);
      feedback.textContent = selected ? 'Outline / selected' : 'Outline / cleared';
    } else {
      button.textContent = 'Acknowledged ✓';
      feedback.textContent = 'Hollow / acknowledged';
      clearTimeout(button._restore);
      button._restore = setTimeout(() => { button.textContent = 'Hollow ↗'; }, 1500);
    }
    invalidate();
  });

  function scrollRail(event) {
    const rect = rail.getBoundingClientRect();
    window.scrollTo({
      top: clamp((event.clientY - rect.top) / rect.height) * (document.documentElement.scrollHeight - innerHeight),
      behavior: 'instant',
    });
  }

  rail.addEventListener('pointerdown', event => {
    rail.setPointerCapture(event.pointerId);
    scrollRail(event);
  });
  rail.addEventListener('pointermove', event => {
    if (rail.hasPointerCapture(event.pointerId)) scrollRail(event);
  });
  rail.addEventListener('keydown', event => {
    const distance = {
      ArrowDown: 100, ArrowUp: -100, PageDown: innerHeight, PageUp: -innerHeight, Home: -1e8, End: 1e8,
    }[event.key];
    if (distance === undefined) return;
    event.preventDefault();
    window.scrollBy({ top: distance, behavior: 'instant' });
  });

  return {
    config,
    pointer,
    get pulse() { return pulse; },
    railVisible: () => getComputedStyle(rail).display !== 'none',
    positionRail(x) {
      rail.style.left = x + BOUNDARY_GAP / 2 + 'px';
      rail.style.width = config.size + 'px';
    },
    syncRail(progress) {
      railMarker.style.top = progress * 100 + '%';
      rail.setAttribute('aria-valuenow', Math.round(progress * 100));
    },
  };
}
