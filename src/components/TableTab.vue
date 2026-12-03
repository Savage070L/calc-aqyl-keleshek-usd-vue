<template>
  <section class="card">
    <h3 class="card-title">
      <span class="ct-ico"><Icon :name="icon" :size="18" /></span>
      {{ title }} <InfoTooltip v-bind="tip(tipKey)" />
    </h3>

    <div class="table-wrap">
      <!-- ── Накопления по годам («Информация»!A44:J, 'Данные с расч'!B..M) ──
           02.12.2026 по просьбе заказчика: без столбца «Премии гос-ва с доходом» (в CSV он остался);
           в «Премия гос-ва за год» ноль (обычно последняя строка) — прочерком, а не «0 ₸». -->
      <table v-if="kind === 'schedule'" class="dt dt--sched">
        <thead>
          <tr>
            <th>{{ t('table.date') }}</th>
            <th>{{ t('table.reserve') }}</th>
            <th>{{ t('table.sok') }}</th>
            <th>{{ t('table.total') }}</th>
            <th>{{ t('table.stateBonus') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in result.schedule" :key="row.row" :class="{ last: i === result.schedule.length - 1 }">
            <td class="c-date">{{ formatDate(row.date) }}</td>
            <td>{{ m0(row.reserve) }}</td>
            <td>{{ m0(row.sok) }}</td>
            <td class="c-total">{{ row.row === 0 ? '—' : m(row.total) }}</td>
            <td class="c-bonus">{{ row.row === 0 ? '—' : m0(row.stateBonus) }}</td>
          </tr>
        </tbody>
      </table>

      <!-- ── Выкупные суммы (Приложение 1; 'Данные с расч'!K..M) ── -->
      <table v-else-if="kind === 'surrender'" class="dt">
        <thead>
          <tr>
            <th>{{ t('table.anniversary') }}</th>
            <th>{{ t('table.surrender') }}</th>
            <th>{{ t('table.reducedSA') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in result.surrenderTable" :key="i">
            <td class="c-date">{{ formatDate(row.anniversary) }}</td>
            <td class="c-total">{{ m0(row.surrender) }}</td>
            <!-- ⚠️ На дату окончания при дробном сроке книга даёт 0 (Расчет!M за
                 пределом срока) — «0 ₸» читается как ошибка, показываем прочерк. -->
            <td>{{ row.reducedSA ? m(row.reducedSA) : '—' }}</td>
          </tr>
        </tbody>
      </table>

      <!-- ── График оплаты взносов (Приложение 2) ──
           02.12.2026 по просьбе заказчика — две половины рядом: слева взносы 1…k, справа k+1…n
           (в одну колонку между столбцами было слишком много пустого места). Это одна таблица:
           строки половин на одной высоте, шапка и «Итого» общие, PDF делит её по строкам как раньше.
           На телефоне — одной колонкой. В разметке ОБА варианта, какой виден — решает CSS (@media):
           копия для PDF раскладывается на 1000 px, и в файле всегда две половины — даже с телефона. -->
      <template v-else>
      <table v-for="v in payVariants" :key="v.cls" class="dt dt--pay" :class="v.cls">
        <thead>
          <tr>
            <template v-for="h in v.halves" :key="h">
              <th class="th-no" :class="{ sep: h > 1 }">{{ t('table.no') }}</th>
              <th>{{ t('table.payDate') }}</th>
              <th>{{ t('table.amount') }}</th>
            </template>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(line, i) in v.lines" :key="i">
            <template v-for="(p, h) in line" :key="h">
              <td class="c-no" :class="[`h${h}`, { sep: h > 0 }]">{{ p ? p.no : '' }}</td>
              <td class="c-date" :class="`h${h}`">{{ p ? formatDate(p.date) : '' }}</td>
              <td :class="`h${h}`">{{ p ? m(p.amount) : '' }}</td>
            </template>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <template v-if="v.halves > 1"><td></td><td></td><td></td></template>
            <td :class="{ sep: v.halves > 1 }"></td>
            <td class="c-date">{{ t('table.totalRow') }}</td>
            <td class="c-total">{{ m(result.paymentsTotal) }}</td>
          </tr>
        </tfoot>
      </table>
      </template>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import Icon from './Icon.vue';
import InfoTooltip from './InfoTooltip.vue';
import { formatDate } from '../composables/useInsuranceCalc.js';
import { useMoney } from '../composables/useMoney.js';
import { useI18n } from '../i18n/index.js';

const props = defineProps({
  result: { type: Object, required: true },
  kind: { type: String, required: true },   // 'schedule' | 'surrender' | 'payments'
});
const { t, tip } = useI18n();
const { money } = useMoney();
const m = (v) => (v === null || v === undefined ? '—' : money(v));
// ноль на экране («0 ₸», «$ 0») — прочерком: так он не читается как ошибка.
// 02.12.2026 заказчик: «значение 0 не нужно показывать» — везде, где бывает 0: резерв, СОК, выкупная сумма.
const m0 = (v) => { const s = m(v); return /[1-9]/.test(s) ? s : '—'; };

const META = {
  schedule: { icon: 'bars', title: 'table.scheduleTitle', tip: 'schedule' },
  surrender: { icon: 'coins', title: 'table.surrenderTitle', tip: 'surrender' },
  payments: { icon: 'calendar', title: 'table.paymentsTitle', tip: 'payments' },
};
// «График взносов»: две половины рядом (.pay-split) и одна колонка для телефона (.pay-single).
// В строке таблицы — по взносу из каждой половины: [i] и [k + i]; справа последней может не быть.
// Один взнос (единовременно) — одной колонкой и там.
function payLinesOf(n) {
  const list = props.result.payments || [];
  const k = Math.ceil(list.length / n);
  return Array.from({ length: k }, (_, i) => Array.from({ length: n }, (_, h) => list[h * k + i] || null));
}
const payVariants = computed(() => {
  if (props.kind !== 'payments') return [];
  const halves = (props.result.payments || []).length > 1 ? 2 : 1;
  return [
    { cls: 'pay-split', halves, lines: payLinesOf(halves) },
    { cls: 'pay-single', halves: 1, lines: payLinesOf(1) },
  ];
});

const icon = computed(() => META[props.kind].icon);
const title = computed(() => t(META[props.kind].title));
const tipKey = computed(() => META[props.kind].tip);
</script>

<style scoped>
.card {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: calc(13px + 5 * var(--tall)) calc(16px + 4 * var(--tall));
}
.card-title { display: flex; align-items: center; gap: 10px; font-size: calc(16px + 1 * var(--tall)); font-weight: 800; color: var(--ink); margin-bottom: calc(9px + 3 * var(--tall)); }
.ct-ico { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; background: var(--green-soft); color: var(--green); }

/* ⚠️ Таблица прокручивается ВНУТРИ карточки — страница остаётся «одним окном»:
   высота — сколько осталось на экране под шапкой, карточками и вкладками
   (на высоком экране всё над таблицей крупнее на ~110 px — см. --tall в App.vue). */
.table-wrap { max-height: max(240px, calc(100vh - 372px - 110 * var(--tall))); overflow: auto; border: 1px solid #EEF2F7; border-radius: 12px; }
.dt { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.dt th {
  position: sticky; top: 0; z-index: 1;
  background: #F3F6FA; color: var(--ink-2);
  font-size: calc(12.5px + 0.5 * var(--tall)); font-weight: 700; text-align: center;
  padding: calc(11px + 2 * var(--tall)) 10px; border-bottom: 1px solid var(--line);
}
.dt td {
  padding: calc(9px + 2 * var(--tall)) 10px; text-align: center;
  font-size: calc(14.5px + 0.5 * var(--tall)); font-weight: 600; color: var(--ink);
  border-bottom: 1px solid #EEF2F7; white-space: nowrap;
}
.dt tbody tr:nth-child(even) td { background: #FAFCFE; }
.dt tbody tr:hover td { background: var(--blue-soft); }
.dt tbody tr.last td { font-weight: 800; }
.dt tfoot td { font-weight: 800; background: #F3F6FA; position: sticky; bottom: 0; }
.c-date { color: var(--ink-2); }
.c-total { color: var(--green); font-weight: 800; }
.c-bonus { color: #C98A10; }
.c-no { color: var(--blue); font-weight: 800; }
.th-no { width: 64px; }
/* «Накопления по годам» — вертикальная сетка между столбцами (просьба заказчика 02.12.2026):
   на телефоне столбцы узкие, и без линий непонятно, какое значение к какому столбцу относится.
   Линия — тенью внутри ячейки, а не border: едет вместе с липкой шапкой, видна и в PDF. */
.dt--sched th + th { box-shadow: inset 1px 0 0 #D9E2EC; }
.dt--sched td + td { box-shadow: inset 1px 0 0 #E4EAF2; }
/* «График взносов» в две половины: между ними — линия (тенью внутри ячейки: она едет вместе
   с липкой шапкой и «Итого»); подсветка при наведении — только у половины под курсором */
.dt--pay .sep { box-shadow: inset 2px 0 0 #DCE4EE; }
.pay-single { display: none; }
@media (max-width: 720px) {
  .pay-split { display: none; }
  .pay-single { display: table; }
}
.dt--pay tbody tr:hover td { background: transparent; }
.dt--pay tbody tr:nth-child(even):hover td { background: #FAFCFE; }
.dt--pay tbody tr:has(.h0:hover) .h0,
.dt--pay tbody tr:has(.h1:hover) .h1 { background: var(--blue-soft); }

@media (max-width: 720px) {
  .card { padding: 12px; }
  .card-title { font-size: 16.5px; }
  .dt th { font-size: 10.5px; padding: 8px 5px; }
  .dt td { font-size: 12px; padding: 7px 5px; }
}
/* «Накопления по годам» на телефоне — без прокрутки вбок (просьба заказчика 02.12.2026): пять столбцов
   с суммами помещаются только мельче. Шрифт — от ширины экрана: 375 px ≈ 9,8 px, 430 px ≈ 11,5 px
   (на 1 px шрифта строка шире на ~30 px; 72 px — поля страницы, карточки и ячеек; запас — под каз. шапку). */
@media (max-width: 480px) {
  .dt--sched th { font-size: 8.5px; padding: 7px 2px; }
  .dt--sched td { padding: 6px 2px; font-size: 10px; font-size: clamp(9px, calc((100vw - 72px) / 31.5), 12px); }
}
@media print {
  .table-wrap { max-height: none; overflow: visible; }
  /* таблица делится между листами по строкам, строка — целиком; шапка повторяется */
  tr { break-inside: avoid; }
  thead { display: table-header-group; }
}
</style>
