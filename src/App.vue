<template>
  <div id="app">
    <main class="app-main">
      <InsuranceCalculator />
    </main>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount } from 'vue';
import InsuranceCalculator from './components/InsuranceCalculator.vue';

// ── Высота iframe ────────────────────────────────────────────────
// Калькулятор встроен в сайт через <iframe>, родитель ставит ему высоту по
// нашему сообщению. Логика перенесена из Saqtau Senim / Invest БЕЗ ИЗМЕНЕНИЙ:
// ⚠️ замер — бокс <html> (getBoundingClientRect), а не scrollHeight: тот снизу
//    зажат высотой, которую родитель поставил по НАШЕМУ же прошлому сообщению;
// ⚠️ пересчёт и при смене ширины, и после загрузки шрифтов;
// ⚠️ мёртвая зона 1px, одно сообщение на кадр (requestAnimationFrame).
let resizeObserver = null;
let lastHeight = 0;
let raf = 0;

// ⚠️ Во встроенном виде высоту окна (iframe) ставит сайт — по нашему же сообщению
//    о высоте. Размеры «от высоты окна» (--tall) тогда раскачивали бы друг друга:
//    выше окно → крупнее калькулятор → выше окно… Поэтому в iframe — компактный вид.
if (window.parent !== window) document.documentElement.classList.add('embedded');

function sendHeight() {
  if (window.parent === window) return;
  const h = Math.ceil(document.documentElement.getBoundingClientRect().height);
  if (Math.abs(h - lastHeight) <= 1) return;
  lastHeight = h;
  window.parent.postMessage({ type: 'resize', height: h }, '*');
}

function scheduleHeight() {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    sendHeight();
  });
}

onMounted(() => {
  sendHeight();
  resizeObserver = new ResizeObserver(scheduleHeight);
  resizeObserver.observe(document.body);
  resizeObserver.observe(document.documentElement);
  window.addEventListener('resize', scheduleHeight);
  window.addEventListener('load', scheduleHeight);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleHeight).catch(() => {});
  }
});

onBeforeUnmount(() => {
  if (resizeObserver) resizeObserver.disconnect();
  if (raf) cancelAnimationFrame(raf);
  window.removeEventListener('resize', scheduleHeight);
  window.removeEventListener('load', scheduleHeight);
});
</script>

<style>
/* ── Светлая тема дашборда (концепт 2026-11) ─────────────────────────── */
:root {
  --page:        #EEF3F8;
  --card:        #FFFFFF;
  --card-soft:   #F6F9FC;
  --line:        #E3EAF2;
  --line-strong: #D5DFEA;
  --ink:         #13294B;
  --ink-2:       #3B4A60;
  --muted:       #6B7A90;
  --navy:        #1F3B5C;
  --navy-2:      #16324F;
  --blue:        #1E5AA8;
  --blue-2:      #2E6DB4;
  --blue-soft:   #E8F1FC;
  --green:       #43A047;
  --green-2:     #6DBE45;
  --green-soft:  #E8F5E1;
  --yellow:      #F5C242;
  --purple:      #7E57C2;
  --danger:      #C62828;

  --seg-premium: #2E9BF0;   /* взносы / резерв */
  --seg-state:   #7CC04B;   /* государство */
  --seg-company: #F5C242;   /* компания / СОК */

  --radius:      18px;
  --shadow:      0 6px 22px rgba(20, 50, 90, 0.07);

  /* ── Размеры от высоты окна (просьба заказчика 30.11.2026) ──────────────
     На низком экране (окно ≤ 800 px) калькулятор компактный и помещается без
     прокрутки; на высоком — крупнее и занимает окно целиком, а не полосу сверху.
     --tall плавно растёт от 0px (окно ≤ 800 px) до 1px (окно ≥ 1020 px).
     В компонентах: calc(<база> + <прирост> * var(--tall)) — «база на низком
     экране, плюс прирост на высоком». Пример: calc(36px + 10 * var(--tall)) —
     36 px при 800 px, 46 px при 1020 px и выше.
     Только для раскладки в две колонки: на узком экране страница прокручивается;
     и не во встроенном виде (класс embedded — см. скрипт выше).
     USD: свой разгон — см. .with-currency-row в InsuranceCalculator.vue. */
  --tall: 0px;
}
@media (min-width: 1181px) {
  :root:not(.embedded) { --tall: clamp(0px, (100vh - 800px) / 220, 1px); }
}

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

html {
  overflow-x: hidden;
  /* ⚠️ Фон — здесь, а не инлайном в index.html: на проде CSP без 'unsafe-inline'. */
  background: var(--page);
}
body {
  background: var(--page);
  color: var(--ink);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  line-height: 1.45;
  overflow-x: hidden;
}

.app-main { padding: 4px; }
@media (max-width: 720px) { .app-main { padding: 6px; } }

/* Печать: только расчёт, без формы и кнопок */
@media print {
  html, body { background: #fff; }
  .app-main { padding: 0; }
}
</style>
