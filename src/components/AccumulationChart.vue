<template>
  <div class="chart-block" v-if="live.bars.length">
    <h3 class="card-title">
      <span class="ct-ico"><Icon name="bars" :size="18" /></span>
      {{ t('chart.title') }}
    </h3>
    <div class="legend">
      <span><i class="lg lg-prem"></i>{{ t('chart.premiums') }}</span>
      <span><i class="lg lg-state"></i>{{ t('chart.state') }}</span>
      <span><i class="lg lg-company"></i>{{ t('chart.company') }}</span>
    </div>
    <!-- Столбцы — даты графика «Данные с расч» (31.12 и дата окончания); высота столбца —
         расчётная сумма F, а части — те же, что в «Из чего складывается сумма»:
         ваши взносы + доплата от государства + доплата от компании (просьба заказчика 30.11.2026).
         Наведение (или касание, или фокус с клавиатуры) на год — подсказка с суммами. -->
    <div ref="plot" class="plot" @mouseleave="hide">
      <!-- Два рисунка из одной разметки (layout): экранный — по размеру области (ResizeObserver), и
           для PDF — всегда 900 × 300 в компьютерном виде (03.12.2026: в файл попадал график экрана —
           с телефона с повёрнутыми годами, с большого монитора крошечный). На экране второй скрыт. -->
      <svg v-for="L in [live, print]" :key="L.kind" :viewBox="`0 0 ${L.W} ${L.H}`" class="chart-svg"
           :class="{ 'chart-svg--print': L.kind === 'print' }" :role="L.kind === 'live' ? 'img' : null"
           :aria-label="L.kind === 'live' ? t('chart.title') : null" :aria-hidden="L.kind === 'print' ? 'true' : null">
        <line v-for="my in L.minorLines" :key="`m${my}`" :x1="L.padL" :x2="L.W - L.padR" :y1="my" :y2="my" class="grid-minor" />
        <g v-for="g in L.gridLines" :key="g.y">
          <line :x1="L.padL" :x2="L.W - L.padR" :y1="g.y" :y2="g.y" class="grid" />
          <text v-if="g.label" :x="L.padL - 8" :y="g.y + 4" class="axis-y">{{ g.label }}</text>
          <text v-if="g.label && !L.phone" :x="L.W - L.padR + 8" :y="g.y + 4" class="axis-y axis-y--r">{{ g.label }}</text>
        </g>
        <!-- подсветка выбранного года -->
        <rect v-if="L.kind === 'live' && active" class="band" :x="active.slotX" :y="padT" :width="active.slotW" :height="L.H - padT - L.padB" />
        <g v-for="(b, i) in L.bars" :key="b.key" class="col" :class="{ dim: L.kind === 'live' && hover !== null && hover !== i }">
          <rect :x="b.x" :y="b.yPrem" :width="b.w" :height="b.hPrem" class="bar-prem" />
          <rect :x="b.x" :y="b.yState" :width="b.w" :height="b.hState" class="bar-state" />
          <rect :x="b.x" :y="b.yCompany" :width="b.w" :height="b.hCompany" class="bar-company" />
          <text v-if="b.showLabel && !L.phone" :x="b.x + b.w / 2" :y="L.H - L.padB + 18" class="axis-x">{{ b.label }}</text>
          <!-- телефон: год повёрнут на 90° — читается снизу вверх, верх подписи у оси -->
          <text v-else-if="b.showLabel" :x="b.x + b.w / 2" :y="L.H - L.padB + 6" dy="0.35em" class="axis-x axis-x--rot"
                :transform="`rotate(-90 ${b.x + b.w / 2} ${L.H - L.padB + 6})`">{{ b.label }}</text>
        </g>
        <!-- зоны наведения — вся высота колонки года, поверх столбцов (только на экране) -->
        <template v-if="L.kind === 'live'">
          <rect v-for="(b, i) in L.bars" :key="`hit-${b.key}`" class="hit"
                :x="b.slotX" :y="padT" :width="b.slotW" :height="L.H - padT - L.padB"
                tabindex="0" role="button" :aria-label="b.aria"
                @mouseenter="show(i)" @click="show(i)" @focus="show(i)" @blur="onBlur" />
        </template>
      </svg>

      <div v-if="active" class="tip" :class="tipSide" :style="{ left: `${tipLeft}%` }" role="tooltip">
        <div class="tip-head">
          <b>{{ active.label }}</b>
          <span>{{ active.dateText }}</span>
        </div>
        <div class="tip-row"><i class="lg lg-prem"></i><span>{{ t('chart.premiums') }}</span><b>{{ money(active.premiums) }}</b></div>
        <div class="tip-row"><i class="lg lg-state"></i><span>{{ t('chart.state') }}</span><b>{{ money(active.state) }}</b></div>
        <div class="tip-row"><i class="lg lg-company"></i><span>{{ t('chart.company') }}</span><b>{{ active.company > 0.5 ? money(active.company) : '—' }}</b></div>
        <div class="tip-total"><span>{{ t('chart.total') }}</span><b>{{ money(active.total) }}</b></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import Icon from './Icon.vue';
import { useI18n } from '../i18n/index.js';
import { formatDate } from '../composables/useInsuranceCalc.js';
import { useMoney } from '../composables/useMoney.js';

const { t, locale } = useI18n();
const { money, isUsd, usdRate } = useMoney();
const props = defineProps({ result: { type: Object, default: null } });

// Шкала — в валюте экрана: суммы ядра (тенге) делятся на курс.
const k = computed(() => (isUsd.value ? 1 / usdRate.value : 1));

// ⚠️ График рисуется в настоящих пикселях области .plot (W × H — её размер, следим
//    ResizeObserver'ом): график заполняет карточку по высоте при любой ширине окна,
//    а подписи осей всегда своего размера, без масштабирования вместе с картинкой.
const W = ref(640), H = ref(236);
// подписи шкалы — и слева, и справа (просьба заказчика 01.12.2026: правым столбцам
// не нужно «вести глазами» до левого края), поэтому поля с обеих сторон
// Телефон (≤ 480 px; просьба заказчика 02.12.2026): шкала только слева, справа подписей нет;
// годы — каждый, повёрнуты на 90° (снизу вверх). На компьютере — как было, в PDF — всегда как на компьютере.
const PHONE = '(max-width: 480px)';
const phone = ref(typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(PHONE).matches);
let mqPhone = null;
const onPhone = (e) => { phone.value = e.matches; };
onMounted(() => {
  if (!window.matchMedia) return;
  mqPhone = window.matchMedia(PHONE);
  phone.value = mqPhone.matches;
  mqPhone.addEventListener('change', onPhone);
});
const padT = 10;

// ── Части суммы по годам — как в «Из чего складывается сумма» (G22 / G23 / G24 книги) ──
//   • ваши взносы — уплачено к дате (график взносов);
//   • доплата от государства — премии государства, уже зачисленные к дате (без дохода:
//     премия за год входит в сумму со следующей даты), и СОК после зачисления;
//   • доплата от компании — остальное: расчётная сумма − взносы − доплата государства.
// На дату окончания — ровно значения карточки «Из чего складывается сумма».
// ⚠️ При взносах чаще раза в год в первые 1–2 года расчётная сумма (резерв книги) меньше
//    «взносы + государство» — на стоимость страховой защиты. Тогда доплаты компании ещё нет
//    («—»), а столбец — расчётная сумма: часть взносов в нём ниже уплаченной.
const rows = computed(() => {
  const r = props.result;
  if (!r) return [];
  const pays = r.payments ?? [];
  const sok = r.sok && r.sok.participates && r.sok.date ? r.sok : null;
  const out = [];
  let stateCum = 0;   // премии государства, зачисленные до текущей даты
  (r.schedule ?? []).forEach((row, i, all) => {
    if (row.row >= 1 && typeof row.total === 'number') {
      const isEnd = i === all.length - 1;
      const premiums = isEnd ? r.totalPremiums
        : pays.reduce((s, p) => (p.date <= row.date ? s + p.amount : s), 0);
      const state = isEnd ? r.stateContribution
        : stateCum + (sok && sok.date <= row.date ? sok.amount : 0);
      const company = isEnd ? r.companyContribution : row.total - premiums - state;
      out.push({ ...row, premiums, state, company });
    }
    stateCum += Number(row.stateBonus) || 0;
  });
  return out;
});
const maxVal = computed(() => Math.max(1, ...rows.value.map((r) => r.total * k.value)));

// Шкала: подписей столько, сколько помещается по высоте (не теснее 16 px друг от друга),
// с «круглым» шагом 1 / 2 / 2,5 / 5. На шкале около 10 млн это шаг 1 млн — видно, где «7 млн»
// (просьба заказчика 01.12.2026: «по осям нужно больше подписей»).
const MIN_TICK_GAP = 16;
function niceStep(max, n) {
  const raw = max / n;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}
function short(v) {
  const kk = locale.value === 'kk';
  const pre = isUsd.value ? '$' : '';
  if (v >= 1e9) return `${pre}${(v / 1e9).toFixed(1).replace('.0', '')} млрд`;
  if (v >= 1e6) return `${pre}${(v / 1e6).toFixed(1).replace('.0', '').replace('.', ',')} млн`;
  if (v >= 1e3) return `${pre}${Math.round(v / 1e3)} ${kk ? 'мың' : 'тыс'}`;
  return `${pre}${v}`;
}

// ── Подписи лет (просьба заказчика 01.12.2026) ──
// Каждый год, если помещается в один ряд; не помещается — через один (через два…).
// Последний год (окончание договора) подписан всегда. Два ряда подписей заказчику не
// понравились («годы не умещаются»).
const LABEL_W = 32;                             // «2040» при шрифте 12 px + зазор
const LABEL_W_ROT = 13;                         // повёрнутый «2040» (телефон) — высота строки 11 px + зазор

// Разметка графика для области W × H (px). Экран — live (размер области, телефон — по matchMedia),
// PDF — print: всегда 900 × 300 в компьютерном виде (шкала с обеих сторон, годы горизонтально).
const PRINT_W = 900, PRINT_H = 300;
function layout(kind, Wv, Hv, ph) {
  const padL = ph ? 48 : 62;
  const padR = ph ? 8 : 62;
  const padB = ph ? 38 : 28;   // повёрнутый год «2040» — ~26 px
  // не больше 11 подписей: на высоком графике иначе шаг 0,5 млн — подписи сливаются в столбик
  const ticks = Math.min(11, Math.max(3, Math.floor((Hv - padT - padB) / MIN_TICK_GAP)));
  const step = niceStep(maxVal.value, ticks);
  const top = Math.ceil(maxVal.value / step) * step;
  const y = (v) => padT + (Hv - padT - padB) * (1 - v / top);

  const gridLines = [];
  // «0» не подписываем (просьба заказчика 02.12.2026: «значение 0 не нужно показывать») — линия остаётся
  for (let v = 0; v <= top + 1e-9; v += step) gridLines.push({ y: y(v), label: v > 0 ? short(v) : '' });

  // Низкий график: подписи через 2 (или 5) — между ними тонкие линии без подписи на каждой
  // единице (1 млн, 2 млн…), чтобы «7 млн» было видно и тут.
  const minorLines = [];
  const p = Math.pow(10, Math.floor(Math.log10(step)));
  const m = Math.round(step / p * 10) / 10;
  if ((m === 2 || m === 5) && (Hv - padT - padB) / top * p >= 6) {
    for (let v = p; v < top - 1e-9; v += p) {
      if (Math.abs(v / step - Math.round(v / step)) > 1e-6) minorLines.push(y(v));
    }
  }

  const n = rows.value.length;
  const slot = (Wv - padL - padR) / Math.max(1, n);
  const labelW = ph ? LABEL_W_ROT : LABEL_W;
  const every = Math.max(1, Math.ceil(labelW / slot));
  const w = Math.min(64, Math.max(5, slot * 0.62));
  const bars = rows.value.map((r, i) => {
    // суммы для подсказки — в тенге, как в ядре (money() сам переводит в валюту экрана).
    // Столбец = расчётная сумма: снизу ваши взносы, над ними доплата государства, сверху
    // доплата компании — в том же порядке, что полоса «Из чего складывается сумма»
    // (пока доплаты компании нет, взносы — остаток столбца, см. комментарий к rows).
    const total = Math.max(0, r.total);
    const state = Math.min(Math.max(0, r.state), total);
    const company = Math.max(0, r.company);
    const prem = Math.max(0, total - state - company);
    const yPrem = y(prem * k.value);
    const yState = y((prem + state) * k.value);
    const yCompany = y((prem + state + company) * k.value);
    const label = r.date ? r.date.slice(0, 4) : '';
    const isEnd = i === n - 1;
    return {
      key: r.row,
      x: padL + slot * i + (slot - w) / 2,
      w,
      slotX: padL + slot * i,
      slotW: slot,
      yPrem, hPrem: Hv - padB - yPrem,
      yState, hState: yPrem - yState,
      yCompany, hCompany: yState - yCompany,
      label,
      // соседняя с последней подпись — только если не наезжает на неё
      showLabel: isEnd || (i % every === 0 && (n - 1 - i) * slot >= labelW),
      premiums: r.premiums, state: r.state, company: r.company, total: r.total,
      dateText: t(isEnd ? 'chart.endDate' : 'chart.onDate', { date: formatDate(r.date) }),
      aria: `${label}: ${t('chart.total')} ${money(r.total)}`,
    };
  });
  return { kind, W: Wv, H: Hv, phone: ph, padL, padR, padB, gridLines, minorLines, bars };
}
const live = computed(() => layout('live', W.value, H.value, phone.value));
const print = computed(() => layout('print', PRINT_W, PRINT_H, false));

// ── Подсказка ──
const plot = ref(null);
const hover = ref(null);
const active = computed(() => (hover.value === null ? null : live.value.bars[hover.value] ?? null));
// Подсказка — сбоку от колонки (справа, если колонка в левой половине; иначе слева),
// у края колонки, чтобы не закрывать сам столбец.
const tipSide = computed(() => {
  const b = active.value;
  return b && (b.slotX + b.slotW / 2) / live.value.W > 0.55 ? 'to-left' : 'to-right';
});
const tipLeft = computed(() => {
  const b = active.value;
  if (!b) return 0;
  return ((tipSide.value === 'to-left' ? b.slotX : b.slotX + b.slotW) / live.value.W) * 100;
});

function show(i) { hover.value = i; }
function hide() { hover.value = null; }
function onBlur(e) { if (!plot.value?.contains(e.relatedTarget)) hide(); }
// На сенсорном экране «увести мышь» нельзя — закрываем касанием вне графика.
function onOutside(e) { if (plot.value && !plot.value.contains(e.target)) hide(); }
watch(active, (v) => {
  if (v) document.addEventListener('pointerdown', onOutside);
  else document.removeEventListener('pointerdown', onOutside);
});
// Размер области графика → W, H (в px)
const ro = typeof ResizeObserver !== 'undefined'
  ? new ResizeObserver(([e]) => {
    const w = Math.round(e.contentRect.width), h = Math.round(e.contentRect.height);
    if (w > 0 && h > 0) { W.value = w; H.value = h; }
  })
  : null;
watch(plot, (el, old) => {
  if (old) ro?.unobserve(old);
  if (el) ro?.observe(el);
}, { flush: 'post' });
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onOutside);
  ro?.disconnect();
  mqPhone?.removeEventListener('change', onPhone);
});
// Новый расчёт — старая подсказка не нужна.
watch(() => props.result, hide);
</script>

<style scoped>
/* Блок заполняет карточку (она — flex-колонка той же высоты, что «Структура»),
   а область графика — всё, что осталось под заголовком и легендой. */
.chart-block { flex: 1 1 auto; display: flex; flex-direction: column; min-height: 0; }
.card-title { display: flex; align-items: center; gap: 10px; font-size: calc(16px + 1 * var(--tall)); font-weight: 800; color: var(--ink); margin-bottom: calc(6px + 3 * var(--tall)); }
.ct-ico { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; background: var(--green-soft); color: var(--green); }
.legend { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: calc(12.5px + 0.5 * var(--tall)); color: var(--ink-2); margin-bottom: calc(4px + 2 * var(--tall)); }
.legend span { display: inline-flex; align-items: center; gap: 7px; }
.lg { width: 12px; height: 12px; display: inline-block; flex-shrink: 0; }   /* квадрат — как сегменты столбцов */
/* цвета — как у полосы «Из чего складывается сумма» */
.lg-prem { background: var(--seg-premium); }    .bar-prem { fill: var(--seg-premium); }
.lg-state { background: var(--seg-state); }     .bar-state { fill: var(--seg-state); }
.lg-company { background: var(--seg-company); } .bar-company { fill: var(--seg-company); }

/* svg — поверх области целиком и в её размер не входит (иначе высота раскачивалась бы
   по кругу: svg → область → ResizeObserver → svg) */
/* Минимум невелик: высоту ряда задаёт карточка «Из чего складывается сумма» — со свёрнутым
   расчётом ряд низкий, с раскрытым график вытягивается вместе с ней (просьба заказчика 01.12.2026) */
.plot { position: relative; flex: 1 1 auto; min-height: calc(130px + 30 * var(--tall)); }
.chart-svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.chart-svg--print { display: none; }   /* рисунок для PDF: на экране скрыт, в файле — вместо экранного */
.grid { stroke: #E8EEF5; stroke-width: 1; }
.grid-minor { stroke: #F1F5FA; stroke-width: 1; stroke-dasharray: 3 3; }
.axis-y { fill: var(--muted); font-size: 11px; text-anchor: end; }
.axis-y--r { text-anchor: start; }              /* та же шкала справа */
.axis-x { fill: var(--ink-2); font-size: 12px; text-anchor: middle; }
.axis-x--rot { font-size: 11px; text-anchor: end; }   /* телефон: годы повёрнуты на 90° */
.band { fill: #EAF2FC; }
.col { transition: opacity 0.15s ease; }
.col.dim { opacity: 0.4; }
.hit { fill: transparent; cursor: pointer; outline: none; }
.hit:focus-visible { stroke: var(--green-2); stroke-width: 2; }

/* ── Подсказка ── */
.tip {
  position: absolute; top: 4px; z-index: 5;
  width: max-content; max-width: min(380px, 72%);
  padding: 12px 14px;
  border: 1px solid var(--line); border-radius: 14px;
  background: #FFFFFF;
  box-shadow: 0 14px 34px rgba(20, 50, 90, 0.16);
  pointer-events: none;
  font-size: 13.5px; color: var(--ink);
}
.tip.to-right { transform: translateX(6px); }
.tip.to-left { transform: translateX(calc(-100% - 6px)); }
.tip-head { display: flex; align-items: baseline; gap: 8px; margin-bottom: 8px; }
.tip-head b { font-size: 17px; font-weight: 800; color: var(--ink); }
.tip-head span { font-size: 12.5px; color: var(--muted); }
.tip-row {
  display: grid; grid-template-columns: 12px minmax(0, 1fr) auto;
  align-items: center; gap: 8px; padding: 3px 0;
}
.tip-row span { color: var(--ink-2); line-height: 1.25; }
.tip-row b, .tip-total b { font-weight: 800; white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; }
.tip-total {
  display: flex; align-items: center; justify-content: space-between; gap: 14px;
  margin-top: 8px; padding-top: 8px; border-top: 1px solid #EEF2F7;
  font-weight: 700;
}
.tip-total b { color: var(--green); font-size: 15px; }

/* Одна колонка (карточка на всю ширину) — высота графика от ширины, как у картинки */
@media (max-width: 980px) {
  .plot { min-height: 180px; aspect-ratio: 640 / 260; }
}
@media (max-width: 480px) {
  .card-title { font-size: 16.5px; }
  /* легенда мельче (просьба заказчика 02.12.2026) — от 375 px в одну строку: шрифт от ширины экрана
     (375 px — 9 px, 430 px — 10,5 px); 106 px — поля страницы и карточки, квадраты и зазоры */
  .legend { font-size: 9.5px; font-size: clamp(9px, calc((100vw - 106px) / 30), 10.5px); gap: 3px 7px; }
  .legend span { gap: 4px; }
  .legend .lg { width: 8px; height: 8px; }
  .tip { font-size: 12px; padding: 10px 11px; max-width: 68%; }
  .tip-head b { font-size: 15px; }
}
</style>
