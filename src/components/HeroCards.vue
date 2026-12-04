<template>
  <div class="hero">
    <!-- 04.12.2026, пользователь: на экране — как на листе расчёта в PDF: тёмно-синяя «Сумма на образование»
         с линиями прежней шапки КП (kp-wave.svg) и значком, светлая «Страховая сумма» — справа в ней крупный
         контурный щит («чтобы не было пустой»); фото справа от сумм не нужно (в PDF оно — за верхом листа) -->
    <div class="hero-card payout">
      <img class="hero-wave" :src="wave" alt="">
      <div class="body">
        <span class="label"><Icon name="cap" :size="30" :stroke="1.8" class="hero-ic" />{{ t('results.totalPayout') }} <InfoTooltip v-bind="tip('totalPayout')" /></span>
        <span class="value" v-fit-text="{ min: 20, max: 'css' }" :data-final="result ? money(result.totalPayout) : null">{{ result ? money(animated.totalPayout) : '—' }}</span>
        <span v-if="result && alt(result.totalPayout)" class="alt">{{ alt(result.totalPayout) }}</span>
        <!-- до расчёта — подсказка; после расчёта подписи нет (по просьбе заказчика) -->
        <span v-if="!result" class="sub">{{ t('results.payoutHint') }}</span>
      </div>
    </div>
    <div class="hero-card sa">
      <Icon name="shield" :size="120" :stroke="1.3" class="hero-mark screen-only" />
      <div class="body">
        <span class="label"><Icon name="shield" :size="30" :stroke="1.8" class="hero-ic" />{{ t('results.sumAssured') }} <InfoTooltip v-bind="tip('sumAssured')" /></span>
        <span class="value" v-fit-text="{ min: 20, max: 'css' }" :data-final="result ? money(result.sumAssured) : null">{{ result ? money(animated.sumAssured) : '—' }}</span>
        <span v-if="result && alt(result.sumAssured)" class="alt">{{ alt(result.sumAssured) }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, watch } from 'vue';
import InfoTooltip from './InfoTooltip.vue';
import Icon from './Icon.vue';
import wave from '../assets/kp/kp-wave.svg';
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
/* Две суммы рядом, поровну. В PDF — свои размеры (src/styles/pdf-calc.css): там справа фото во всю шапку листа. */
.hero { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: calc(12px + 4 * var(--tall)); }
.hero-card {
  position: relative; overflow: hidden;
  display: flex; align-items: center;
  min-height: calc(96px + 30 * var(--tall));
  padding: calc(11px + 5 * var(--tall)) calc(20px + 4 * var(--tall)) calc(14px + 8 * var(--tall));
  border-radius: var(--radius);
  border: 1px solid #DCE6F2;
  color: var(--ink);
  box-shadow: var(--shadow);
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
/* как «Сумма на образование» на первом листе КП (.kp-sum): тёмно-синий градиент, внизу — линии */
.payout {
  border-color: #16305E; color: #FFFFFF;
  background: linear-gradient(243deg, #16305E 0%, #142A52 52%, #101F3E 100%);
}
.sa { background: #FFFFFF; }
.hero-wave {
  position: absolute; left: -30px; bottom: calc(-16px - 4 * var(--tall)); z-index: 0;
  width: calc(100% + 60px); height: calc(68px + 22 * var(--tall)); max-width: none; display: block; pointer-events: none;
}
/* крупный контурный щит справа в «Страховой сумме» — фоном (пользователь: «чтобы не было пустой») */
.hero-mark {
  position: absolute; right: calc(18px + 8 * var(--tall)); top: 50%; z-index: 0;
  width: calc(100px + 24 * var(--tall)); height: calc(100px + 24 * var(--tall)); margin-top: calc(-50px - 12 * var(--tall));
  color: #2F6BB8; opacity: 0.13; pointer-events: none;
}
/* ⚠️ align-items: flex-start — иначе строки растягиваются на всю ширину колонки,
   scrollWidth всегда равен ширине, и v-fit-text сжимает сумму до минимума. */
.body {
  display: flex; flex-direction: column; align-items: flex-start; gap: calc(2px + 2 * var(--tall));
  min-width: 0; flex: 1; position: relative; z-index: 1;
}
.label { display: inline-flex; align-items: center; gap: calc(9px + 2 * var(--tall)); font-size: calc(14.5px + 1.5 * var(--tall)); font-weight: 700; color: var(--ink-2); }
.payout .label { color: #FFFFFF; }
.hero-ic { flex: none; width: calc(24px + 4 * var(--tall)); height: calc(24px + 4 * var(--tall)); }
.payout .hero-ic { color: #BBD034; }
.sa .hero-ic { color: #2F6BB8; }
/* «i» на тёмной карточке — светлый */
.payout :deep(.info-btn) { border-color: rgba(255, 255, 255, 0.75); color: #FFFFFF; opacity: 0.75; }
.payout :deep(.info-btn:hover), .payout :deep(.info-btn.active) { background: #FFFFFF; color: #16305E; opacity: 1; }
/* font-size — наибольший размер суммы; v-fit-text (max: 'css') уменьшает его, если сумма не влезает */
.value {
  font-size: calc(40px + 8 * var(--tall)); font-weight: 800; line-height: 1.05; letter-spacing: -0.01em;
  white-space: nowrap; max-width: 100%;
  font-variant-numeric: tabular-nums;
}
.payout .value { color: #FFFFFF; }
.sa .value { color: #1D3A63; }
.alt { font-size: calc(14px + 1 * var(--tall)); font-weight: 700; color: var(--ink-2); font-variant-numeric: tabular-nums; }
.payout .alt { color: #DCE7F3; }
.sub { font-size: calc(13.5px + 1 * var(--tall)); font-weight: 500; color: var(--muted); }
.payout .sub { color: #C8D8E8; }

@media (max-width: 980px) {
  .hero { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 480px) {
  .hero-card { min-height: 84px; padding: 10px 14px 13px; }
  .label { font-size: 14px; gap: 8px; }
  .hero-ic { width: 22px; height: 22px; }
  .hero-wave { height: 60px; bottom: -14px; }
  .hero-mark { width: 84px; height: 84px; margin-top: -42px; right: 14px; }
}
</style>
