<template>
  <div class="overview">
    <!-- ── Из чего складывается сумма ──
         По макету заказчика (01.12.2026): полоса с долями, три карточки (взносы, государство,
         компания) — сумма, доля и КАК она получилась, внизу «Итого». -->
    <section class="card structure">
      <!-- заголовок — как на листе расчёта в PDF (04.12.2026, макет; на экране — с того же дня): значок в кружке,
           под названием — пояснение -->
      <h3 class="card-title">
        <span class="ct-ico"><Icon name="layers" :size="26" :stroke="1.8" /></span>
        <!-- пояснение — только в PDF (04.12.2026, пользователь: на экране «убери текст «Формирование средств…»») -->
        <span class="ct-text">{{ t('results.structureTitle') }}<small class="pdf-only">{{ t('results.structureSub') }}</small></span>
        <InfoTooltip v-bind="structureTip" />
      </h3>
      <!-- Проценты — внутри полосы; у узкого сегмента подпись не помещается и остаётся в подсказке. -->
      <div class="bar" role="img" :aria-label="barLabel">
        <span v-for="s in segments" :key="s.key" class="seg" :class="s.cls"
              :style="{ width: s.width + '%' }" :title="`${s.label} — ${s.pct}%`">
          <span v-if="s.width >= LABEL_MIN_WIDTH" class="seg-pct">{{ s.pct }}%</span>
        </span>
      </div>

      <!-- Расчёт каждой части — «столбиком»: число, на отдельной строке знак действия (× − + =),
           следующее число… Сумма части показана ОДИН раз (02.12.2026): свёрнуто — под названием,
           раскрыто — после «=», в цветной плашке (доля слева, сумма справа, под столбиком чисел). -->
      <!-- распорка: блок «части + скобка + сумма» прижат к низу карточки, на одной линии с низом графика -->
      <div class="grow" aria-hidden="true"></div>
      <div class="parts">
        <!-- Ваши взносы: взнос × число платежей (+ последний неполный) — по графику взносов -->
        <article class="part part--prem" :class="{ open: showHow }">
          <button type="button" class="part-head" :aria-expanded="showHow ? 'true' : 'false'"
                  :title="showHow ? t('results.hideBreakdown') : t('results.showBreakdown')" @click="showHow = !showHow">
            <span class="part-ic"><Icon name="coins" :size="22" :stroke="2" /></span>
            <span class="part-name">{{ t('results.yourPremiums') }} <span class="part-pct">{{ pctOf('prem') }}%</span></span>
            <!-- телефон: сумма части — здесь, в строке названия (тогда строки суммы внизу нет) -->
            <b class="part-sum part-sum--head">{{ money(result.totalPremiums) }}</b>
            <Icon name="chevron" :size="18" :stroke="2" class="part-chev" :class="{ open: showHow }" />
          </button>
          <div v-show="showHow" class="part-how">
            <div class="how-body">
            <template v-if="premHow.single">
              <div class="how-row"><span>{{ t('results.howSingle') }}</span><b>{{ money(result.premium) }}</b></div>
            </template>
            <template v-else-if="premHow.fallback">
              <div class="how-row"><span>{{ t('results.howPerYear') }}</span><b>{{ money(result.annualPremium) }}</b></div>
              <div class="how-op"><i><Icon name="op-times" :stroke="3" /></i></div>
              <div class="how-row"><span>{{ t('results.howTerm') }}</span><b>{{ termShort }}</b></div>
            </template>
            <template v-else>
              <div class="how-row"><span>{{ t('results.howPremium', { freq: t(`frequency.${result.frequency}`) }) }}</span><b>{{ money(result.premium) }}</b></div>
              <div class="how-op"><i><Icon name="op-times" :stroke="3" /></i></div>
              <div class="how-row"><span>{{ t('results.howCount', { term: termShort }) }}</span><b>{{ premHow.count }}</b></div>
              <template v-if="premHow.last">
                <div class="how-op"><i><Icon name="op-plus" :stroke="3" /></i></div>
                <div class="how-row"><span>{{ t('results.howLast', { m: premHow.lastMonths }) }}</span><b>{{ money(premHow.last) }}</b></div>
              </template>
            </template>
            </div>
            <div class="how-op how-op--eq"><i><Icon name="op-equals" :stroke="3" /></i></div>
          </div>
          <!-- сумма части — одна: свёрнуто — под названием, раскрыто — итог расчёта после «=» -->
          <div class="part-line" @click="showHow = !showHow"><b class="part-sum">{{ money(result.totalPremiums) }}</b></div>
        </article>
        <div class="parts-op" aria-hidden="true"><Icon name="op-plus" :stroke="3" /></div>

        <!-- Доплата от государства: премии государства + стартовый капитал (G23) -->
        <article class="part part--state" :class="{ open: showHow }">
          <button type="button" class="part-head" :aria-expanded="showHow ? 'true' : 'false'"
                  :title="showHow ? t('results.hideBreakdown') : t('results.showBreakdown')" @click="showHow = !showHow">
            <span class="part-ic"><Icon name="bank" :size="22" :stroke="2" /></span>
            <span class="part-name">{{ t('results.stateContribution') }} <span class="part-pct">{{ pctOf('state') }}%</span></span>
            <b class="part-sum part-sum--head">{{ money(result.stateContribution) }}</b>
            <Icon name="chevron" :size="18" :stroke="2" class="part-chev" :class="{ open: showHow }" />
          </button>
          <div v-show="showHow" class="part-how">
            <div class="how-body">
            <div class="how-row"><span>{{ t('results.howBonus', { rate: pct(result.stateBonusRate) }) }}</span><b>{{ fmt(stateHow.bonus) }}</b></div>
            <template v-if="stateHow.sok">
              <div class="how-op"><i><Icon name="op-plus" :stroke="3" /></i></div>
              <div class="how-row"><span>{{ t('results.howSok', { date: formatDate(result.sok.date) }) }}</span><b>{{ fmt(stateHow.sok) }}</b></div>
            </template>
            </div>
            <div class="how-op how-op--eq"><i><Icon name="op-equals" :stroke="3" /></i></div>
          </div>
          <!-- сумма части — одна: свёрнуто — под названием, раскрыто — итог расчёта после «=» -->
          <div class="part-line" @click="showHow = !showHow"><b class="part-sum">{{ money(result.stateContribution) }}</b></div>
        </article>
        <div class="parts-op" aria-hidden="true"><Icon name="op-plus" :stroke="3" /></div>

        <!-- Доплата от компании (G24 = G20 − G22 − G23), 02.12.2026 по словам заказчика:
             начисленные проценты на ваши взносы (= страховая сумма − ваши взносы)
             + начисленные проценты на гос. премию и СОК (СОК — если он есть в договоре) -->
        <article class="part part--comp" :class="{ open: showHow }">
          <button type="button" class="part-head" :aria-expanded="showHow ? 'true' : 'false'"
                  :title="showHow ? t('results.hideBreakdown') : t('results.showBreakdown')" @click="showHow = !showHow">
            <span class="part-ic"><Icon name="briefcase" :size="22" :stroke="2" /></span>
            <span class="part-name">{{ t('results.companyContribution') }} <span class="part-pct">{{ pctOf('comp') }}%</span></span>
            <b class="part-sum part-sum--head">{{ money(result.companyContribution) }}</b>
            <Icon name="chevron" :size="18" :stroke="2" class="part-chev" :class="{ open: showHow }" />
          </button>
          <div v-show="showHow" class="part-how">
            <div class="how-body">
            <div class="how-row"><span>{{ t('results.howIncomePrem') }}</span><b>{{ fmt(compHow.onPremiums) }}</b></div>
            <div class="how-op"><i><Icon name="op-plus" :stroke="3" /></i></div>
            <div class="how-row"><span>{{ stateHow.sok ? t('results.howIncomeStateSok') : t('results.howIncomeStateOnly') }}</span><b>{{ fmt(compHow.onState) }}</b></div>
            </div>
            <div class="how-op how-op--eq"><i><Icon name="op-equals" :stroke="3" /></i></div>
          </div>
          <!-- сумма части — одна: свёрнуто — под названием, раскрыто — итог расчёта после «=» -->
          <div class="part-line" @click="showHow = !showHow"><b class="part-sum">{{ money(result.companyContribution) }}</b></div>
        </article>
      </div>

      <!-- фигурная скобка: три части вместе дают «Сумму на образование» -->
      <div class="brace" aria-hidden="true">
        <svg class="brace-end" viewBox="0 0 14 16"><path d="M1 1 C1 5 3 7 8 7 H14" /></svg>
        <span class="brace-line"></span>
        <svg class="brace-tip" viewBox="0 0 28 16"><path d="M0 7 H6 C11 7 13 8 14 15 C15 8 17 7 22 7 H28" /></svg>
        <span class="brace-line"></span>
        <svg class="brace-end" viewBox="0 0 14 16"><path d="M13 1 C13 5 11 7 6 7 H0" /></svg>
      </div>
      <!-- телефон (части столбиком): вместо скобки — стрелка «⇓» к «Сумме на образование»
           (просьба заказчика 02.12.2026: горизонтальная скобка под столбиком читалась как «только последняя часть») -->
      <div class="sum-arrow" aria-hidden="true"><Icon name="op-down" :stroke="3" /></div>
      <div class="total-row">
        <Icon name="cap" :size="22" :stroke="1.9" class="total-ic" />
        <span>{{ t('results.total') }}</span>
        <span class="total-val">{{ money(result.totalPayout) }}</span>
      </div>
    </section>

    <!-- ── Как растут накопления ── -->
    <section class="card chart">
      <AccumulationChart :result="result" />
    </section>

    <!-- ── Страховая защита: разбивка взноса ('Данные страхователя'!F41/F43) ──
         04.12.2026: две карточки, как на листе расчёта в PDF (макет пользователя), — и на экране вместо таблицы -->
    <section class="card coverage">
      <h3 class="card-title">
        <span class="ct-ico ct-ico--sq"><Icon name="shield" :size="26" :stroke="1.9" /></span>
        <!-- пояснение — только в PDF (04.12.2026, пользователь: на экране «убери текст «Финансовая защита накоплений…»») -->
        <span class="ct-text">{{ t('results.coverageTitle') }}<small class="pdf-only">{{ t('results.coverageSub') }}</small></span>
      </h3>
      <div class="cov-cards">
        <div class="cov-card cov-card--green">
          <div class="cov-card__head"><span class="cov-card__ic"><Icon name="heart" :size="28" :stroke="1.8" /></span><b>{{ t('results.covMain') }}</b></div>
          <div class="cov-card__nums">
            <div><span>{{ t('results.sumAssured') }}</span><strong>{{ money(result.sumAssured) }}</strong></div>
            <div><span>{{ t('results.colPremium') }}</span><strong>{{ money(result.deathPremium) }}</strong></div>
          </div>
        </div>
        <div class="cov-card cov-card--blue">
          <div class="cov-card__head"><span class="cov-card__ic"><Icon name="wheelchair" :size="28" :stroke="1.8" /></span><b>{{ t('results.covDisability') }}</b></div>
          <div class="cov-card__nums">
            <div><span>{{ t('results.sumAssured') }}</span><strong>—</strong></div>
            <div><span>{{ t('results.colPremium') }}</span><strong>{{ money(result.disabilityPremium) }}</strong></div>
          </div>
        </div>
      </div>
    </section>

  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import Icon from './Icon.vue';
import InfoTooltip from './InfoTooltip.vue';
import AccumulationChart from './AccumulationChart.vue';
import { formatDate, formatMoney } from '../composables/useInsuranceCalc.js';
import { useMoney } from '../composables/useMoney.js';
import { useI18n } from '../i18n/index.js';

const props = defineProps({ result: { type: Object, required: true } });

// Расчёт трёх частей раскрыт (04.12.2026, пользователь: «по умолчанию пусть будет раскрытым»; с 01.12.2026 был
// свёрнут); нажатие на любую часть сворачивает (и раскрывает) все три. В PDF — всегда раскрыт (exportPdf.js).
const showHow = ref(true);
const { t, tip, pluralYears } = useI18n();
const { money, isUsd, usd, fmtUsdValue } = useMoney();

// «5 %», «13 лет», «9 мес.» — неразрывным пробелом: при переносе подписи число не отрывается
const NBSP = '\u00A0';
const pct = (v) => `${String(Math.round(v * 10000) / 100).replace('.', ',')}${NBSP}%`;
// срок коротко: «13 лет 6 мес.»
const termShort = computed(() => {
  const { termYears: y, termMonths: m } = props.result;
  const s = m ? `${pluralYears(y)} ${t('results.monthsShort', { m })}` : pluralYears(y);
  return s.replace(/(\d) /g, `$1${NBSP}`);
});
// подсказка к заголовку: как считается доплата компании — со ставкой этого договора
const structureTip = computed(() => {
  const tp = tip('structure');
  return { ...tp, text: String(tp.text).split('{rate}').join(pct(props.result.interestRate)) };
});

// Слагаемые расчёта — в валюте экрана, округлены ДО сложения, чтобы на экране «A + B»
// сходилось с суммой карточки до единицы (ядро считает в тенге с дробной частью).
const num = (kzt) => Math.round(isUsd.value ? usd(kzt) : kzt);
const fmt = (n) => (isUsd.value ? fmtUsdValue(n) : formatMoney(n, '₸'));

const share = computed(() => {
  const r = props.result;
  const total = r.totalPayout || 0;
  if (!total) return { premiums: 0, state: 0, company: 0 };
  const p = Math.max(0, r.totalPremiums) / total * 100;
  const s = Math.max(0, r.stateContribution) / total * 100;
  return { premiums: p, state: s, company: Math.max(0, 100 - p - s) };
});

// Целые проценты методом наибольшего остатка — в сумме всегда ровно 100 %.
function roundTo100(values) {
  const floors = values.map((v) => Math.floor(v));
  let rest = Math.round(values.reduce((a, b) => a + b, 0)) - floors.reduce((a, b) => a + b, 0);
  const order = values.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; k < order.length && rest > 0; k++, rest--) floors[order[k][1]]++;
  return floors;
}
// Уже этого (в % ширины полосы) подпись внутри сегмента не помещается.
const LABEL_MIN_WIDTH = 7;
const rounded = computed(() => {
  const sh = share.value;
  const [prem, state, comp] = roundTo100([sh.premiums, sh.state, sh.company]);
  return { prem, state, comp };
});
const pctOf = (key) => rounded.value[key];
const segments = computed(() => {
  const sh = share.value;
  const p = rounded.value;
  return [
    { key: 'prem', cls: 's-prem', width: sh.premiums, pct: p.prem, label: t('results.yourPremiums') },
    { key: 'state', cls: 's-state', width: sh.state, pct: p.state, label: t('results.stateContribution') },
    { key: 'comp', cls: 's-comp', width: sh.company, pct: p.comp, label: t('results.companyContribution') },
  ].filter((x) => x.width > 0);
});
const barLabel = computed(() => `${t('results.structureTitle')}: ${segments.value.map((x) => `${x.label} — ${x.pct}%`).join(', ')}`);

// ── Как сложились части ──
// Взносы: по графику взносов — N одинаковых платежей (+ последний неполный, если срок
// не кратен периоду). Не похоже на это — запасная формула «годовой взнос × срок».
const premHow = computed(() => {
  const r = props.result;
  if (r.frequency === 'single') return { single: true };
  const pays = r.payments || [];
  const odd = pays.filter((p) => Math.abs(p.amount - r.premium) >= 0.5);
  const lastPay = pays[pays.length - 1];
  if (!pays.length || odd.length > 1 || (odd.length === 1 && odd[0] !== lastPay)) return { fallback: true };
  const last = odd.length ? lastPay.amount : 0;
  return {
    count: pays.length - odd.length,
    last,
    lastMonths: last ? Math.round((last / r.premium) * (12 / (r.paymentsPerYear || 12))) : 0,
  };
});
// Государство: премии государства + СОК = G23
const stateHow = computed(() => {
  const r = props.result;
  const sok = r.sok && r.sok.participates && r.sok.amount > 0 ? num(r.sok.amount) : 0;
  return { sok, bonus: num(r.stateContribution) - sok };
});
// Компания (G24 = G20 − G22 − G23) = (страховая сумма − взносы) + (G20 − страховая сумма − G23):
// начисленные проценты на ваши взносы и на доплату государства (гос. премию и СОК) — по ставке договора.
// Второе слагаемое — разность с итогом, чтобы на экране A + B сходилось с суммой части до единицы.
const compHow = computed(() => {
  const r = props.result;
  const sa = num(r.sumAssured), prem = num(r.totalPremiums);
  const onPremiums = sa - prem;
  return { sa, prem, onPremiums, onState: num(r.companyContribution) - onPremiums };
});
</script>

<style scoped>
/* «Из чего складывается сумма» шире графика: в ней три карточки с расчётом и «+» между ними; график — той же
   высоты рядом. «Страховая защита» (две карточки, как в PDF) — на всю ширину под ними. */
.overview {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  gap: calc(12px + 4 * var(--tall));
}
.coverage { grid-column: 1 / -1; }
.card {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: calc(13px + 5 * var(--tall)) calc(16px + 4 * var(--tall));
  min-width: 0;
}
/* Структура и график — одной высоты (строка сетки): график заполняет свою карточку целиком */
.structure, .chart { display: flex; flex-direction: column; }
.structure { container: st / inline-size; }
.grow { flex: 1 0 0; }
/* Заголовок карточки — как на листе расчёта в PDF: значок в зелёном кружке (у «Страховой защиты» — в
   зелёном квадрате), под названием — пояснение мельче. Те же правила — в TableTab и AccumulationChart. */
.card-title {
  display: flex; align-items: center; gap: calc(10px + 2 * var(--tall));
  font-size: calc(16px + 1 * var(--tall)); font-weight: 800; color: var(--ink); line-height: 1.2;
  margin-bottom: calc(9px + 3 * var(--tall));
}
/* flex, не inline-flex: html2canvas (PDF) теряет содержимое inline-flex */
.ct-ico {
  display: flex; align-items: center; justify-content: center; flex: none;
  width: calc(36px + 6 * var(--tall)); height: calc(36px + 6 * var(--tall)); border-radius: 50%;
  background: #E8F3E2; color: #47903C;
}
.ct-ico .ico { width: calc(20px + 2 * var(--tall)); height: calc(20px + 2 * var(--tall)); }
.ct-ico--sq { border-radius: 11px; background: linear-gradient(135deg, #7CC04B, #4E9E36); color: #FFFFFF; }
.ct-text { min-width: 0; }
.ct-text small { display: block; margin-top: 2px; color: var(--muted); font-size: calc(12px + 0.5 * var(--tall)); font-weight: 500; line-height: 1.3; }
.ct-text small.pdf-only { display: none; }   /* в PDF включает pdf-calc.css */

/* ── Полоса долей ── */
.bar {
  display: flex; height: calc(26px + 6 * var(--tall)); border-radius: 999px; overflow: hidden;
  background: #EEF2F7; margin-bottom: calc(8px + 3 * var(--tall));
}
.seg {
  height: 100%; min-width: 0; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
  transition: width 0.6s ease;
}
.seg + .seg { box-shadow: inset 2px 0 0 rgba(255, 255, 255, 0.65); }   /* тонкий разделитель */
/* Тёмный текст читается на всех трёх цветах (контраст ≥ 4,8 : 1), белый на зелёном и жёлтом — нет. */
.seg-pct {
  font-size: calc(15px + 1 * var(--tall)); font-weight: 800; color: var(--ink);
  white-space: nowrap; font-variant-numeric: tabular-nums;
}
.s-prem { background: var(--seg-premium); }
.s-state { background: var(--seg-state); }
.s-comp { background: var(--seg-company); }

/* ── Три части ── цвета задаются переменными части: --c (знаки, иконка), --c-soft (плашки),
   --c-bg (фон), --c-line (рамка), --c-ink (текст доли) */
/* Колонки: [часть] [+] [часть] [+] [часть] — «+» в своём зазоре, на карточки не заходит.
   Строки (subgrid): [название] [расчёт] [сумма] — у всех частей одной высоты: названия, знаки «=»
   и суммы стоят на одной линии. Свёрнуто — строки расчёта нет (сумма сразу под названием). */
.parts {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr);
  grid-template-rows: auto auto auto;
  column-gap: 5px; row-gap: 0;
}
.part {
  grid-row: 1 / span 3; display: grid; grid-template-rows: subgrid; min-width: 0;
  grid-template-columns: minmax(0, 1fr);   /* колонка не шире карточки (auto растянул бы её по содержимому) */
  border-radius: 18px; overflow: hidden; border: 1px solid var(--c-line);
  background: linear-gradient(180deg, var(--c-bg) 0%, #FFFFFF 140%);
}
.part--prem  { --c: #2E8FE6; --c-soft: #DCEBFC; --c-bg: #EEF6FE; --c-line: #D3E7FB; --c-ink: #1E6FD9; }
.part--state { --c: #4E9F34; --c-soft: #DDF0D0; --c-bg: #F1F8EC; --c-line: #D8EDCB; --c-ink: #3E8E2F; }
.part--comp  { --c: #E0A21A; --c-soft: #FCEBC0; --c-bg: #FFF8E6; --c-line: #F6E3B0; --c-ink: #A87A08; }

/* название части — кнопка: нажатие раскрывает / сворачивает расчёт всех трёх частей */
.part-head {
  width: 100%; border: 0; background: transparent; font: inherit; color: inherit; cursor: pointer; text-align: left;
  display: flex; align-items: center; gap: 8px;
  padding: calc(10px + 3 * var(--tall)) calc(9px + 1 * var(--tall)) calc(3px + 1 * var(--tall));
}
.part-head:focus-visible { outline: 2px solid var(--blue-2); outline-offset: -2px; border-radius: 18px; }
.part-ic {   /* flex, не inline-flex: html2canvas (PDF) теряет содержимое inline-flex */
  display: flex; align-items: center; justify-content: center; flex: none;
  width: calc(35px + 3 * var(--tall)); height: calc(35px + 3 * var(--tall)); border-radius: 11px;
  background: var(--c); color: #FFFFFF; box-shadow: 0 4px 10px rgba(20, 50, 90, 0.12);
}
/* название + доля в 2 строки: «Доплата от / государства 27%» при 2000 px — впритык, поэтому 14,5 px */
.part-name { min-width: 0; font-size: calc(14px + 0.5 * var(--tall)); font-weight: 800; color: var(--ink); line-height: 1.2; }
/* та же стрелка, что у выпадающих полей формы: «›» свёрнуто, «⌄» раскрыто */
.part-chev { margin-left: auto; flex: none; width: 16px; height: 16px; color: var(--ink-2); transform: rotate(-90deg); transition: transform 0.2s ease, color 0.15s ease; }
.part-chev.open { transform: rotate(0deg); }
.part-head:hover .part-chev { color: var(--ink); }
/* Сумма части — одна на карточку (02.12.2026: «720 000 показывается сверху и снизу») и выглядит
   ОДИНАКОВО свёрнутой и раскрытой: раскрытие только вставляет расчёт между названием и суммой
   («просто появляется метод расчёта и всё»). Доля — не здесь, а справа от названия (.part-pct).
   Сумма — по правому краю (02.12.2026), ровно под столбиком чисел расчёта (отступ справа = отступу строк). */
.part-line {
  display: flex; align-items: center; justify-content: flex-end; cursor: pointer;
  padding: calc(3px + 1 * var(--tall)) calc(8px + 1 * var(--tall)) calc(10px + 3 * var(--tall)) calc(9px + 1 * var(--tall));
}
.part-sum {
  font-size: calc(20px + 4 * var(--tall)); font-weight: 800; color: var(--ink); line-height: 1.1;
  letter-spacing: -0.01em; white-space: nowrap; font-variant-numeric: tabular-nums;
}
/* доля части — справа от названия, сразу после последнего слова (02.12.2026: раньше стояла то рядом
   с суммой, то над ней — у длинных сумм) */
.part-sum--head { display: none; }   /* только телефон — см. @container st (max-width: 430px) */
.part-pct {
  display: inline-block; margin-left: 2px; padding: 1px 5px; border-radius: 999px; vertical-align: 1px;
  background: var(--c-soft); color: var(--c-ink); font-size: calc(11.5px + 0.5 * var(--tall)); font-weight: 800; line-height: 1.35;
  white-space: nowrap;
}

/* Расчёт: строка «что — сколько», между строками — знак действия отдельной строкой */
.part-how {
  display: flex; flex-direction: column;
  margin: calc(6px + 2 * var(--tall)) calc(7px + 1 * var(--tall)) 0;
  padding-top: calc(5px + 2 * var(--tall));
  border-top: 1px solid var(--c-line);
  font-size: calc(12px + 0.5 * var(--tall)); line-height: 1.3;   /* 02.12: на 1 px мельче — просьба заказчика */
}
.how-body { flex: 1 0 auto; }
.how-row {
  display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 10px; align-items: center;
  padding: calc(2px + 1 * var(--tall)) 1px;
}
/* слова не разрываются: не поместилось — переносится целиком на новую строку */
.how-row > span { min-width: 0; color: var(--ink-2); }
.how-row > b { color: var(--ink); font-weight: 800; white-space: nowrap; font-variant-numeric: tabular-nums; }
.how-op { display: flex; align-items: center; gap: 8px; padding: 1px 0; }
.how-op::after { content: ''; flex: 1; height: 1px; background: var(--c-line); }
/* знак — значок Icon (op-*): рисунок симметричен, поэтому стоит ровно по центру плашки */
.how-op i {
  display: flex; align-items: center; justify-content: center; flex: none;
  width: calc(20px + 2 * var(--tall)); height: calc(20px + 2 * var(--tall)); border-radius: 6px;
}
.how-op i .ico { display: block; width: calc(14px + 1 * var(--tall)); height: calc(14px + 1 * var(--tall)); }
.how-op i { background: var(--c-soft); color: var(--c); }
.how-op--eq i { background: var(--c); color: #FFFFFF; }   /* «=» — залитый: дальше сумма части */

/* «+» между частями — просто тёмный знак (без круга), в зазоре между карточками,
   по центру их высоты (свёрнутых и раскрытых). Тот же значок op-plus, что и в расчёте. */
.parts-op { grid-row: 1 / span 3; align-self: center; display: flex; align-items: center; justify-content: center; }
.parts-op .ico { flex: none; display: block; width: calc(22px + 2 * var(--tall)); height: calc(22px + 2 * var(--tall)); color: #16385F; }

/* Фигурная скобка под частями: концы смотрят на части, острие — на «Сумму на образование» */
.brace {
  display: flex; align-items: flex-start; height: 16px;
  margin: calc(4px + 1 * var(--tall)) 10px 2px; color: #1E4A73;
}
.brace svg {
  flex: none; height: 16px; fill: none; stroke: currentColor;
  stroke-width: 2; stroke-linecap: round; stroke-linejoin: round;
}
.brace-end { width: 14px; }
.brace-tip { width: 28px; }
.brace-line { flex: 1; height: 0; margin-top: 6px; border-top: 2px solid currentColor; }
/* стрелка вниз — только когда части столбиком (см. @container ниже); тёмная, без круга — как «+» */
.sum-arrow { display: none; justify-content: center; margin: 2px 0 4px; color: #16385F; }
.sum-arrow .ico { flex: none; display: block; width: 28px; height: 28px; }

/* ── Сумма на образование — тёмная плашка ── */
.total-row {
  display: flex; align-items: center; gap: 12px;
  padding: calc(8px + 2 * var(--tall)) calc(16px + 4 * var(--tall));
  border-radius: 14px; background: linear-gradient(100deg, #10294A 0%, #16385F 55%, #1E4A73 100%);
  font-size: calc(15px + 1 * var(--tall)); font-weight: 800; color: #FFFFFF;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.total-ic { color: #8ED15A; }
.total-val { margin-left: auto; font-size: calc(21px + 4 * var(--tall)); white-space: nowrap; font-variant-numeric: tabular-nums; }

/* Узкая карточка (окно ~1600 px и меньше): название под значком во всю ширину, суммы мельче.
   Порог 700 px: при 600 в окне 1500–1700 px названия частей шли в 3–4 строки. */
@container st (max-width: 700px) {
  .part-sum { font-size: 18px; }
  .part-name { font-size: 12.5px; }
  .part-ic { width: 30px; height: 30px; border-radius: 9px; }
  .part-pct { font-size: 11px; padding: 0 6px; }
  .part-head, .part-line { padding-left: 9px; padding-right: 9px; }
  /* название — отдельной строкой под иконкой, во всю ширину: длинные слова (каз.) помещаются */
  .part-head { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: 'ic . chev' 'name name name'; gap: 6px 8px; }
  .part-ic { grid-area: ic; }
  .part-name { grid-area: name; }
  .part-chev { grid-area: chev; margin-left: 0; }
  .parts { column-gap: 4px; }
  .parts-op .ico { width: 18px; height: 18px; }
  .part-how { margin-left: 8px; margin-right: 8px; font-size: 11.5px; }
  /* подписи длинные, места мало: сумма — под подписью, справа (как при сложении столбиком) */
  .how-row { grid-template-columns: minmax(0, 1fr); row-gap: 1px; padding: 3px 1px; }
  .how-row > b { justify-self: end; }
}
/* Совсем узко (телефон) — части друг под другом */
@container st (max-width: 430px) {
  /* части столбиком, «+» — между ними */
  .parts { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; row-gap: 3px; }
  .part { grid-row: auto; display: flex; flex-direction: column; }
  .parts-op { grid-row: auto; align-self: auto; }
  .parts-op .ico { width: 16px; height: 16px; }
  /* Карточка ниже (02.12.2026: «занимает слишком большую высоту»): сумма части — в строке
     названия, справа, рядом с долей; отдельной строки суммы внизу нет. Раскрытие по-прежнему
     только вставляет расчёт под названием; «=» не нужен — итог уже в строке названия.
     Названия мельче (просьба того же дня). */
  .part-head { display: flex; gap: 8px; padding: 8px 8px 8px 9px; }
  .part-ic { width: 28px; height: 28px; border-radius: 9px; }
  .part-ic .ico { width: 18px; height: 18px; }
  .part-name { flex: 1 1 auto; font-size: 11.5px; line-height: 1.25; }
  .part-pct { font-size: 10px; padding: 0 5px; }
  .part-sum--head { display: block; flex: none; font-size: 16px; }
  .part-chev { margin-left: 0; width: 14px; height: 14px; }
  .part-line, .how-op--eq { display: none; }
  .part-how { margin: 0 8px 8px; padding-top: 6px; }
  .how-row { grid-template-columns: minmax(0, 1fr) auto; }
  .how-row > b { justify-self: auto; }
  /* полоса долей, стрелка и «Сумма на образование» — тоже ниже */
  .bar { height: 22px; margin-bottom: 6px; }
  .seg-pct { font-size: 13px; }
  /* под столбиком — стрелка вниз, а не скобка */
  .brace { display: none; }
  .sum-arrow { display: flex; margin: 1px 0 3px; }
  .sum-arrow .ico { width: 20px; height: 20px; }
  /* в одну строку: подпись — как названия частей, сумма — как суммы частей */
  .total-row { gap: 8px; padding: 9px 12px; font-size: 11.5px; }
  .total-ic { width: 18px; height: 18px; }
  .total-val { font-size: 16px; }
}
/* совсем узко (телефон 360 px): без значка-шапочки — иначе «Сумма на образование» переносится */
@container st (max-width: 318px) {
  .total-ic { display: none; }
}

/* ── Страховая защита: две карточки (как на листе расчёта в PDF) ──
   Карточки одной высоты, суммы — по низу: у одной название длиннее. Узкая карточка (< 330 px) — суммы
   друг под другом, подпись слева, сумма справа. */
.cov-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: calc(10px + 4 * var(--tall)); }
.cov-card {
  container: cov / inline-size;
  display: flex; flex-direction: column; padding: calc(11px + 4 * var(--tall)) calc(14px + 4 * var(--tall)) calc(12px + 4 * var(--tall));
  border: 1px solid; border-radius: calc(16px + 2 * var(--tall));
}
.cov-card--green { border-color: #D3E8C9; background: linear-gradient(135deg, #EEF7E9, #F9FCF7); }
.cov-card--blue { border-color: #D3E1F1; background: linear-gradient(135deg, #EAF2FC, #F8FBFE); }
.cov-card__head { display: flex; align-items: center; gap: calc(10px + 2 * var(--tall)); }
.cov-card__ic {
  display: flex; align-items: center; justify-content: center; flex: none;
  width: calc(38px + 6 * var(--tall)); height: calc(38px + 6 * var(--tall)); border-radius: 50%;
}
.cov-card__ic .ico { width: calc(21px + 3 * var(--tall)); height: calc(21px + 3 * var(--tall)); }
.cov-card--green .cov-card__ic { background: #DDEFD4; color: #47903C; }
.cov-card--blue .cov-card__ic { background: #DCE8F7; color: #2F6BB8; }
.cov-card__head b { color: var(--ink); font-size: calc(13px + 0.5 * var(--tall)); font-weight: 600; line-height: 1.35; }
.cov-card__nums { display: grid; grid-template-columns: 1fr 1fr; margin-top: auto; padding-top: calc(9px + 3 * var(--tall)); }
.cov-card__nums > div { min-width: 0; }
.cov-card__nums > div + div { padding-left: calc(12px + 4 * var(--tall)); border-left: 1px solid #D5DFEA; }
.cov-card__nums span { display: block; color: var(--ink-2); font-size: calc(12px + 0.5 * var(--tall)); line-height: 1.3; }
.cov-card__nums strong {
  display: block; margin-top: 2px; color: var(--ink); font-size: calc(19px + 3 * var(--tall)); font-weight: 800;
  line-height: 1.15; letter-spacing: -0.01em; white-space: nowrap; font-variant-numeric: tabular-nums;
}
.cov-card--green .cov-card__nums div:first-child strong { color: #3E8A2F; }
@container cov (max-width: 330px) {
  .cov-card__nums { grid-template-columns: minmax(0, 1fr); row-gap: 3px; }
  .cov-card__nums > div { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  .cov-card__nums > div + div { padding-left: 0; border-left: 0; }
  .cov-card__nums span { font-size: 12px; }
  .cov-card__nums strong { margin-top: 0; font-size: 16px; }
}


/* Одна колонка (планшет, телефон): структура, график, «Страховая защита» — друг под другом, как в PDF */
@media (max-width: 980px) {
  .overview { grid-template-columns: minmax(0, 1fr); }
}
/* узко — карточки «Страховой защиты» друг под другом */
@media (max-width: 640px) {
  .cov-cards { grid-template-columns: minmax(0, 1fr); gap: 8px; }
}
@media (max-width: 480px) {
  .card { padding: 14px; }
  .card-title { font-size: 16px; gap: 10px; }
  .ct-ico { width: 34px; height: 34px; }
  .ct-ico .ico { width: 19px; height: 19px; }
  .ct-text small { font-size: 11px; }
  /* полоса долей и «Сумма на образование» на телефоне — в @container st (max-width: 430px) */
  /* «Страховая защита» на телефоне: значок и текст мельче, суммы — в строку под названием */
  .cov-card { padding: 10px 12px 11px; border-radius: 14px; }
  .cov-card__ic { width: 34px; height: 34px; }
  .cov-card__ic .ico { width: 19px; height: 19px; }
  .cov-card__head b { font-size: 12px; }
  .cov-card__nums { padding-top: 8px; }
  .cov-card__nums span { font-size: 11px; }
  .cov-card__nums strong { font-size: 16px; }
}
</style>
