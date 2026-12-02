<template>
  <div class="hero">
    <!-- Фоны — картинки заказчика (иллюстрация справа, место под текст слева) -->
    <div class="hero-card payout">
      <div class="body">
        <span class="label">{{ t('results.totalPayout') }} <InfoTooltip v-bind="tip('totalPayout')" /></span>
        <span class="value" v-fit-text="{ min: 20, max: 'css' }" :data-final="result ? money(result.totalPayout) : null">{{ result ? money(animated.totalPayout) : '—' }}</span>
        <span v-if="result && alt(result.totalPayout)" class="alt">{{ alt(result.totalPayout) }}</span>
        <!-- до расчёта — подсказка; после расчёта подписи нет (по просьбе заказчика) -->
        <span v-if="!result" class="sub">{{ t('results.payoutHint') }}</span>
      </div>
    </div>
    <div class="hero-card sa">
      <div class="body">
        <span class="label">{{ t('results.sumAssured') }} <InfoTooltip v-bind="tip('sumAssured')" /></span>
        <span class="value" v-fit-text="{ min: 20, max: 'css' }" :data-final="result ? money(result.sumAssured) : null">{{ result ? money(animated.sumAssured) : '—' }}</span>
        <span v-if="result && alt(result.sumAssured)" class="alt">{{ alt(result.sumAssured) }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, watch } from 'vue';
import InfoTooltip from './InfoTooltip.vue';
import { useMoney } from '../composables/useMoney.js';
import { useI18n } from '../i18n/index.js';

const props = defineProps({ result: { type: Object, default: null } });
const { t, tip } = useI18n();
const { money, alt } = useMoney();

// Счётчик «набегает» к новому значению — как в Senim/Invest.
const animated = reactive({ totalPayout: 0, sumAssured: 0 });
function animateTo(key, target, duration = 700) {
  const start = Number(animated[key] || 0), end = Number(target || 0), t0 = performance.now();
  function tick(now) {
    const p = Math.min((now - t0) / duration, 1);
    animated[key] = start + (end - start) * (1 - Math.pow(1 - p, 3));
    if (p < 1) requestAnimationFrame(tick);
    else animated[key] = end;
  }
  requestAnimationFrame(tick);
}
watch(() => props.result, (r) => {
  if (!r) return;
  animateTo('totalPayout', r.totalPayout);
  animateTo('sumAssured', r.sumAssured);
}, { immediate: true });
</script>

<style scoped>
.hero { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: calc(12px + 4 * var(--tall)); }
/* Карточка — картинка заказчика. Картинки расширены до 8:1 (ровный фон продлён влево),
   поэтому «cover» масштабирует их ПО ВЫСОТЕ карточки: иллюстрация справа видна целиком,
   ничего не обрезается, пока карточка не шире 8:1 (страница ≤ 1880 px → карточка ≤ ~675 px,
   при высоте 90 px это 7,5:1). Место под иллюстрацию справа (padding-right) — в той же
   пропорции к высоте, текст на неё не заходит.
   2026-12-02, просьба заказчика «высоту меньше, фото не обрезать, пропорционально меньше»:
   90 → 120 px (было 104 → 160), картинка уменьшается вместе с карточкой. */
.hero-card {
  position: relative; overflow: hidden;
  display: flex; align-items: center;
  min-height: calc(90px + 30 * var(--tall));
  padding: 12px calc(100px + 20 * var(--tall)) 12px calc(20px + 6 * var(--tall));
  border-radius: var(--radius);
  border: 1px solid #DCE4F7;
  background-color: #E6ECFD;
  background-repeat: no-repeat;
  background-size: cover;
  background-position: right center;
  color: var(--ink);
  box-shadow: var(--shadow);
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
/* ⚠️ Имена с «-wide»: после замены картинок браузер держал в кэше старые (обрезанные) —
   новое имя файла гарантирует, что подтянется новая версия. */
/* «Сумма на образование» — фото заказчика «Книги, блокнот и выпускная шапочка» (30.11.2026):
   иллюстрация шире, чем у щита (≈ 0,86 × высоты карточки) — и место под неё справа больше */
.payout {
  background-image: url('../assets/hero-education-v2.jpg');
  padding-right: calc(106px + 23 * var(--tall));
}
.sa { background-image: url('../assets/hero-sum-assured-wide.jpg'); }       /* щит с монетами и листьями */
/* ⚠️ align-items: flex-start — иначе строки растягиваются на всю ширину колонки,
   scrollWidth всегда равен ширине, и v-fit-text сжимает сумму до минимума. */
.body {
  display: flex; flex-direction: column; align-items: flex-start; gap: calc(2px + 2 * var(--tall));
  min-width: 0; flex: 1; position: relative; z-index: 1;
}
.label { display: inline-flex; align-items: center; gap: 8px; font-size: calc(14px + 1.5 * var(--tall)); font-weight: 700; color: var(--ink-2); }
/* font-size — наибольший размер суммы; v-fit-text (max: 'css') уменьшает его, если сумма не влезает */
.value {
  font-size: calc(40px + 8 * var(--tall)); font-weight: 800; line-height: 1.05; letter-spacing: -0.01em;
  white-space: nowrap; max-width: 100%;
  font-variant-numeric: tabular-nums;
}
.payout .value { color: var(--green); }
.sa .value { color: var(--blue); }
.alt { font-size: calc(14px + 1 * var(--tall)); font-weight: 700; color: var(--ink-2); font-variant-numeric: tabular-nums; }
.sub { font-size: calc(13.5px + 1 * var(--tall)); font-weight: 500; color: var(--muted); }

@media (max-width: 980px) {
  .hero { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 480px) {
  .hero-card { min-height: 86px; padding: 10px 96px 10px 14px; }
  .label { font-size: 14px; }
}
</style>
