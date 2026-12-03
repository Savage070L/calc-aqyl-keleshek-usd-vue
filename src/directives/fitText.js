/**
 * v-fit-text: shrinks an element's font-size until its content fits within its
 * parent's content box. Re-runs on parent resize and on content updates.
 *
 * Usage:
 *   <span v-fit-text>{{ value }}</span>
 *   <span v-fit-text="{ min: 12, max: 56 }">{{ value }}</span>
 *   <span v-fit-text="{ min: 20, max: 'css' }">{{ value }}</span>
 *
 * max: 'css' — the largest size is the element's own CSS font-size (it may depend
 * on the window, e.g. calc(44px + 12 * var(--tall))); re-checked on window resize.
 */

// окно элемента: в PDF подгонка повторяется в iframe шириной в лист (см. refitText)
const winOf = (el) => (el.ownerDocument && el.ownerDocument.defaultView) || window;

function computeAvailableWidth(el) {
  const parent = el.parentElement;
  if (!parent) return 0;
  const cs = winOf(el).getComputedStyle(parent);
  const pad = parseFloat(cs.paddingLeft || 0) + parseFloat(cs.paddingRight || 0);
  return parent.clientWidth - pad - 1;
}

function maxSize(el, opts) {
  if (opts.max !== 'css') return opts.max ?? 60;
  el.style.fontSize = '';                               // снять прошлую подгонку и прочитать CSS
  return Math.floor(parseFloat(winOf(el).getComputedStyle(el).fontSize)) || 60;
}

function fitOne(el) {
  const opts = el._fitOpts || {};
  const min = opts.min ?? 10;
  const available = computeAvailableWidth(el);
  if (available <= 0) return;

  // Start at max, shrink until fits. Preserves scale for short values.
  let size = maxSize(el, opts);
  el.style.fontSize = size + 'px';
  // scrollWidth also accounts for overflow
  while (el.scrollWidth > available && size > min) {
    size -= 1;
    el.style.fontSize = size + 'px';
  }
}

/**
 * PDF (03.12.2026): копия страницы раскладывается в iframe шириной 1000 px, а размер шрифта,
 * подогнанный на экране (на телефоне — меньше, на большом мониторе — больше), попадал в файл
 * как есть. Здесь — та же подгонка уже по ширине листа.
 */
export function refitText(root) {
  root.querySelectorAll('[data-fit-text]').forEach((el) => {
    try { el._fitOpts = JSON.parse(el.dataset.fitText || '{}'); } catch { el._fitOpts = {}; }
    fitOne(el);
  });
}

export const vFitText = {
  mounted(el, binding) {
    const opts = (binding && typeof binding.value === 'object' && binding.value) || {};
    el._fitOpts = opts;
    el.dataset.fitText = JSON.stringify(opts);   // метка для копии в PDF: там подгонка — заново

    const run = () => fitOne(el);
    el._fitRun = run;

    const parent = el.parentElement;
    if (parent && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => run());
      ro.observe(parent);
      el._fitRO = ro;
    }

    const mo = new MutationObserver(() => run());
    mo.observe(el, { childList: true, characterData: true, subtree: true });
    el._fitMO = mo;

    // CSS-размер может зависеть от высоты окна — ширина родителя при этом не меняется
    if (opts.max === 'css') window.addEventListener('resize', run);

    // Initial pass after paint
    requestAnimationFrame(() => requestAnimationFrame(run));
  },

  updated(el, binding) {
    if (binding && typeof binding.value === 'object' && binding.value) {
      el._fitOpts = binding.value;
    }
    if (el._fitRun) requestAnimationFrame(el._fitRun);
  },

  beforeUnmount(el) {
    if (el._fitRO) el._fitRO.disconnect();
    if (el._fitMO) el._fitMO.disconnect();
    if (el._fitRun) window.removeEventListener('resize', el._fitRun);
    el._fitRO = null;
    el._fitMO = null;
    el._fitRun = null;
  },
};
