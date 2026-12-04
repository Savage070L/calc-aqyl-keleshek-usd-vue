<template>
  <div ref="frameRef" class="app-frame" :class="{ 'with-currency-row': hasCurrencyRow }">
    <!-- Коммерческое предложение: на экране скрыто, в PDF и при печати — первые страницы -->
    <KpDocument v-if="shownResult" :result="shownResult" :appendix="kpOpen && kpEduKinds.length > 0" />
    <!-- Полоса с названием — только в PDF и при печати; на экране шапки нет (02.12.2026) -->
    <AppHeader />
    <!-- Листы расчёта в PDF и при печати (04.12.2026, макет пользователя): справа за шапкой, оговоркой и суммами —
         фото «Выпускной набор на фоне университета»; на экране скрыто (src/styles/pdf-calc.css) -->
    <img class="calc-photo pdf-only" :src="calcPhoto" alt="" width="430" height="291">
    <!-- Дисклеймер «расчёт предварительный» — обязателен (как в Senim/Invest). Шапки на экране нет,
         поэтому он — первый элемент страницы: плашка со скруглёнными углами вровень с колонками -->
    <p class="disclaimer" role="note"><Icon name="info" :size="16" :stroke="2" class="disc-ic" /><span>{{ t('preliminaryNote') }}</span></p>

    <div class="layout">
      <!-- ── LEFT: ввод данных + карточка продукта ── -->
      <aside class="left">
        <div class="panel">
          <InputForm ref="formRef" v-model="formData" @amount-committed="amountCommitted = true" />
          <div class="form-errors" v-if="errors.length > 0 && isFormComplete">
            <div v-for="err in errors" :key="err" class="error-item">⚠ {{ err }}</div>
          </div>
        </div>

        <!-- Карточка продукта: название, баннер «что входит» (сворачивается) и кнопки «О продукте» /
             «Сформировать КП» (до 04.12.2026 — «Скачать в PDF»). 02.12.2026 по просьбе заказчика кнопки перенесены сюда из плавающей
             панели справа снизу, а заголовок «Что входит в программу» заменён названием продукта.
             Кнопки видны и при свёрнутом баннере. -->
        <div class="panel program">
          <button type="button" class="program-toggle" :aria-expanded="showProgram ? 'true' : 'false'" @click="showProgram = !showProgram">
            <Icon name="cap" :size="22" />
            <span>{{ productTitle }}</span>
            <Icon name="chevron" :size="20" class="chev" :class="{ up: showProgram }" />
          </button>
          <ProgramCard v-show="showProgram" />
          <div class="program-actions">
            <button type="button" class="pa-btn light" @click="infoOpen = true">
              <Icon name="info" :size="18" :stroke="2" /><span>{{ t('header.info') }}</span>
            </button>
            <!-- до расчёта неактивна; сначала открывает страницу КП (ФИО, менеджер, QR), файл — уже оттуда -->
            <button type="button" class="pa-btn primary" :disabled="!shownResult || pdfBusy"
                    :aria-busy="pdfBusy ? 'true' : 'false'" @click="kpOpen = true">
              <Icon v-if="pdfBusy" name="refresh" :size="18" :stroke="2" class="spin" />
              <Icon v-else name="file" :size="18" :stroke="2" />
              <span>{{ pdfBusy ? t('header.pdfBusy') : t('header.pdf') }}</span>
            </button>
          </div>
        </div>

        <!-- Мобильная кнопка: явное подтверждение пересчёта (как в Senim/Invest) -->
        <button v-if="manuallyTriggered && pendingRecalc" type="button" class="recalc-btn" @click="handleRecalc">
          {{ t('placeholder.calculate') }}
        </button>
      </aside>

      <!-- ── RIGHT: итоги + вкладки ── -->
      <section class="right">
        <HeroCards :result="shownResult" />

        <template v-if="shownResult">
          <nav ref="tabsRef" class="tabs" role="tablist" :aria-label="t('tabs.label')" @scroll.passive="updateTabsBar" @wheel="onTabsWheel">
            <button v-for="tb in TABS" :key="tb.key" type="button" role="tab"
                    :aria-selected="tab === tb.key" class="tab" :class="{ on: tab === tb.key }"
                    @click="tab = tb.key">
              <Icon :name="tb.icon" :size="20" /> <span>{{ t(`tabs.${tb.key}`) }}</span>
            </button>
          </nav>
          <!-- Вкладки не помещаются (телефон, узкое окно) — под ними полоса прокрутки: видно, что дальше есть
               ещё (просьба заказчика 02.12.2026). Своя, а не системная: на iPhone и Mac системная видна только во
               время прокрутки, а эта — всегда, пока вкладки не помещаются. 04.12.2026, пользователь: «не могу
               скроллить мышкой, когда нажимаю на ползунок» — бегунок тянется мышкой или пальцем, нажатие на дорожку
               прокручивает к этому месту; колесо мыши над вкладками листает их вбок. -->
          <div v-if="tabsBar.show" ref="barRef" class="tabs-bar" :class="{ drag: barDrag }" aria-hidden="true" @pointerdown="onBarDown">
            <span class="tabs-track"><span class="tabs-thumb" :style="{ width: `${tabsBar.w}%`, left: `${tabsBar.x}%` }"></span></span>
          </div>
          <!-- v-show, а не v-if: при печати показываются ВСЕ вкладки -->
          <div :key="recalcKey" class="panels">
            <!-- data-kp — блоки листов расчёта для конструктора КП (exportPdf.js, CALC_BLOCKS; печать — kp-off-*) -->
            <div v-show="tab === 'overview'" class="tab-panel" role="tabpanel" data-kp="overview"><OverviewTab :result="shownResult" /></div>
            <div v-show="tab === 'schedule'" class="tab-panel" role="tabpanel" data-kp="cSchedule"><TableTab :result="shownResult" kind="schedule" /></div>
            <div v-show="tab === 'surrender'" class="tab-panel" role="tabpanel" data-kp="cSurrender"><TableTab :result="shownResult" kind="surrender" /></div>
            <div v-show="tab === 'payments'" class="tab-panel" role="tabpanel" data-kp="cPayments"><TableTab :result="shownResult" kind="payments" /></div>
            <!-- Вузы и колледжи — справочник, не расчёт: в PDF и при печати не идут (--noprint);
                 v-if — списки (≈ 700 строк) грузятся, только когда вкладку открыли -->
            <div v-if="tab === 'vuz'" class="tab-panel tab-panel--noprint" role="tabpanel"><EduTab kind="vuz" /></div>
            <div v-if="tab === 'college'" class="tab-panel tab-panel--noprint" role="tabpanel"><EduTab kind="college" /></div>
          </div>
        </template>

        <div v-else class="placeholder">
          <h3 class="ph-title">{{ t('placeholder.title') }}</h3>
          <p class="ph-subtitle">{{ t('placeholder.subtitle') }}</p>
          <ol class="ph-steps">
            <li v-for="(s, i) in steps" :key="i" :class="{ done: s.done }">
              <span class="num"><Icon v-if="s.done" name="check" :size="15" :stroke="2.6" /><template v-else>{{ i + 1 }}</template></span>
              <span>{{ t(`placeholder.step${i + 1}`) }}</span>
            </li>
          </ol>
          <button type="button" class="calc-btn" :class="{ ready: allStepsDone }" :disabled="!allStepsDone" @click="handleCalculate">
            {{ t('placeholder.calculate') }}
          </button>
          <!-- «Быстрый расчёт»: форма заполняется примером и сразу считается (просьба заказчика 01.12.2026) -->
          <button type="button" class="quick-btn" @click="fillExample">
            <Icon name="bolt" :size="18" :stroke="2" />{{ t('placeholder.quick') }}
          </button>
          <p class="quick-hint">{{ quickHint }}</p>
        </div>
      </section>
    </div>

    <!-- Приложение к КП — перечни вузов и колледжей: в PDF и печати после расчёта (на экране скрыто).
         Только пока открыта страница КП, и только отмеченные там галочками «Вузы» / «Колледжи». -->
    <KpEduAppendix v-if="kpOpen && shownResult && kpEduKinds.length" :kinds="kpEduKinds" />

    <InfoModal :open="infoOpen" @close="infoOpen = false" />

    <!-- Страница «Коммерческое предложение» — вне рамки калькулятора (в копию для PDF не попадает).
         Открывается кнопкой «Сформировать КП» в карточке продукта; файл — уже оттуда. -->
    <Teleport to="body">
      <KpBuilder v-if="kpOpen && shownResult" :result="shownResult" :busy="pdfBusy" :frame="frameRef"
                 @close="kpOpen = false" @pdf="doPdf" @print="doPrint" />
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue';
import { useInsuranceCalc } from '../composables/useInsuranceCalc.js';
import { useCurrencyRate } from '../composables/useCurrencyRate.js';
import { downloadPdf } from '../composables/exportPdf.js';
import AppHeader from './AppHeader.vue';
import calcPhoto from '../assets/kp/pdf-calc-hero.jpg';   // за верхом листов расчёта в PDF
import InputForm from './InputForm.vue';
import ProgramCard from './ProgramCard.vue';
import HeroCards from './HeroCards.vue';
import OverviewTab from './OverviewTab.vue';
import TableTab from './TableTab.vue';
import EduTab from './EduTab.vue';
import InfoModal from './InfoModal.vue';
import KpDocument from './KpDocument.vue';
import KpEduAppendix from './KpEduAppendix.vue';
import { kpEduKinds, kpCalcOff } from '../composables/kpInfo.js';
import { loadEduLists } from '../composables/eduLists.js';
import KpBuilder from './KpBuilder.vue';
import Icon from './Icon.vue';
import { useI18n } from '../i18n/index.js';
import { useMoney } from '../composables/useMoney.js';
import { getProductConfig } from '../core/api.js';
import { termFromPayout, minPremium } from '../core/schedule.js';
import { serialFromISO } from '../core/excel.js';

const { t, pluralAge } = useI18n();
const { money } = useMoney();
const { result, errors, calculate, reset } = useInsuranceCalc();
// USD: в форме есть строка «Валюта / Курс» — от неё зависит, как калькулятор растёт по высоте
const hasCurrencyRow = getProductConfig().currency === 'USD';
const productTitle = getProductConfig().productTitle;   // заголовок карточки продукта слева
const { usdRate } = useCurrencyRate();

// ⚠️ Вкладок ЧЕТЫРЕ (просьба пользователя, 2026-11-26: «не нужно создавать
//    столько вкладок»): «Состав суммы» и «Условия договора» из концепта и так
//    стоят на «Обзоре».
const TABS = [
  { key: 'overview', icon: 'grid' },
  { key: 'schedule', icon: 'bars' },
  { key: 'surrender', icon: 'coins' },
  { key: 'payments', icon: 'calendar' },
  // перечни организаций, где можно потратить накопления (02.12.2026, PDF «Финансового центра»)
  { key: 'vuz', icon: 'cap' },
  { key: 'college', icon: 'briefcase' },
];
const tab = ref('overview');

// Полоса прокрутки вкладок (телефон): ширина «бегунка» — видимая доля, сдвиг — от прокрутки.
// Пересчёт — при прокрутке и при смене размеров (поворот экрана, другой язык подписей).
const tabsRef = ref(null);
const tabsBar = ref({ show: false, w: 100, x: 0 });
function updateTabsBar() {
  const el = tabsRef.value;
  const sw = el ? el.scrollWidth : 0, cw = el ? el.clientWidth : 0;
  if (!el || sw <= cw + 1) { tabsBar.value = { show: false, w: 100, x: 0 }; return; }
  const w = (cw / sw) * 100;
  const k = Math.min(Math.max(el.scrollLeft / (sw - cw), 0), 1);
  tabsBar.value = { show: true, w, x: k * (100 - w) };
}
// Полоса прокрутки вкладок — тянется мышкой или пальцем (pointer events), нажатие на дорожку — бегунок
// встаёт серединой под указатель, дальше его можно тянуть, не отпуская
const barRef = ref(null);
const barDrag = ref(false);
let drag = null;
function onBarDown(e) {
  const el = tabsRef.value, bar = barRef.value;
  if (!el || !bar || e.button > 0) return;
  const max = el.scrollWidth - el.clientWidth;
  const r = bar.getBoundingClientRect();
  const thumbW = r.width * el.clientWidth / el.scrollWidth;
  if (max <= 0 || r.width - thumbW <= 0) return;
  const thumbX = r.left + (r.width - thumbW) * (el.scrollLeft / max);
  if (e.clientX < thumbX || e.clientX > thumbX + thumbW) {
    const k = (e.clientX - r.left - thumbW / 2) / (r.width - thumbW);
    el.scrollLeft = Math.min(Math.max(k, 0), 1) * max;
  }
  drag = { id: e.pointerId, x: e.clientX, left: el.scrollLeft, k: max / (r.width - thumbW) };
  barDrag.value = true;
  try { bar.setPointerCapture(e.pointerId); } catch { /* указатель уже отпущен */ }
  bar.addEventListener('pointermove', onBarMove);
  bar.addEventListener('pointerup', onBarUp);
  bar.addEventListener('pointercancel', onBarUp);
  e.preventDefault();
}
function onBarMove(e) {
  if (!drag || e.pointerId !== drag.id || !tabsRef.value) return;
  tabsRef.value.scrollLeft = drag.left + (e.clientX - drag.x) * drag.k;
}
function onBarUp() {
  const bar = barRef.value;
  if (bar) {
    bar.removeEventListener('pointermove', onBarMove);
    bar.removeEventListener('pointerup', onBarUp);
    bar.removeEventListener('pointercancel', onBarUp);
    if (drag) { try { bar.releasePointerCapture(drag.id); } catch { /* уже отпущен */ } }
  }
  drag = null;
  barDrag.value = false;
}
// Колесо мыши над вкладками (когда они не помещаются) листает их вбок; у края — прокручивается страница.
// Горизонтальную прокрутку тачпада браузер делает сам.
function onTabsWheel(e) {
  const el = tabsRef.value;
  if (!el || !tabsBar.value.show || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
  const max = el.scrollWidth - el.clientWidth;
  const next = Math.min(Math.max(el.scrollLeft + e.deltaY, 0), max);
  if (Math.abs(next - el.scrollLeft) < 1) return;
  el.scrollLeft = next;
  e.preventDefault();
}
let tabsRo = null;
watch(tabsRef, (el) => {
  if (tabsRo) { tabsRo.disconnect(); tabsRo = null; }
  if (el && typeof ResizeObserver !== 'undefined') {
    tabsRo = new ResizeObserver(() => updateTabsBar());
    tabsRo.observe(el);
    el.querySelectorAll('.tab').forEach((b) => tabsRo.observe(b));
  }
  nextTick(updateTabsBar);
});
onBeforeUnmount(() => { if (tabsRo) tabsRo.disconnect(); });
const infoOpen = ref(false);
const showProgram = ref(true);

// ⚠️ СОК по умолчанию ВКЛЮЧЁН и категория «Нет» — как в книге
//    ('Данные страхователя'!C13 = «Да», D27 = «Нет»).
const formData = ref({
  dob: '',
  gender: '',
  childDob: '',
  benefitCategory: 'none',
  sok: true,
  payoutYear: null,
  payoutMonth: null,
  frequency: '',
  premium: 0,
});

const validIso = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '') && Number(v.slice(0, 4)) >= 1900;

const isFormComplete = computed(() => {
  const f = formData.value;
  return validIso(f.dob) && !!f.gender && validIso(f.childDob)
    && !!f.payoutYear && !!f.payoutMonth && !!f.frequency && f.premium > 0;
});

const amountCommitted = ref(false);
const steps = computed(() => {
  const f = formData.value;
  return [
    { done: validIso(f.dob) },
    { done: !!f.gender },
    { done: validIso(f.childDob) },
    { done: !!f.payoutYear && !!f.payoutMonth },
    { done: !!f.frequency },
    { done: amountCommitted.value && f.premium > 0 },
  ];
});
const allStepsDone = computed(() => steps.value.every((s) => s.done));

// Результат показывается только после явного «Рассчитать» (как в Senim/Invest).
const manuallyTriggered = ref(false);
const shownResult = computed(() => (manuallyTriggered.value ? result.value : null));
function handleCalculate() {
  if (allStepsDone.value) manuallyTriggered.value = true;
}

// ── «Быстрый расчёт» — пример, который всегда проходит проверки ──
// Родителю 35 лет, ребёнку 4 года (стартовый капитал положен), выплата — сентябрь года,
// когда ребёнку 18 (начало учебного года), ежемесячно 20 000 ₸ (в USD — $ 50).
// Даты — от сегодняшнего дня; взнос не ниже минимального для выбранного срока.
const EXAMPLE = { parentAge: 35, childAge: 4, payoutMonth: 9, frequency: 'monthly', kzt: 20_000, usd: 50 };
const { currencyMode } = useCurrencyRate();
const pad2 = (v) => String(v).padStart(2, '0');
function exampleData() {
  const now = new Date();
  const Y = now.getFullYear(), M = now.getMonth() + 1, D = Math.min(now.getDate(), 28);
  const cfg = getProductConfig();
  const childYear = Y - EXAMPLE.childAge;
  const payoutYear = Math.min(childYear + 18, cfg.payoutYearMax ?? childYear + 18);
  const term = termFromPayout(serialFromISO(`${Y}-${pad2(M)}-${pad2(now.getDate())}`), payoutYear, EXAMPLE.payoutMonth);
  const min = minPremium(cfg, { sok: true, category: 'none', frequency: EXAMPLE.frequency, n: term.n });
  const rate = usdRate.value;
  let premium;
  if (cfg.currency === 'USD' && currencyMode.value === 'USD' && rate > 0) {
    const usd = Math.max(EXAMPLE.usd, Math.ceil(Math.ceil(min / rate) / 10) * 10);
    premium = Math.round(usd * rate);
  } else {
    premium = Math.max(EXAMPLE.kzt, Math.ceil(min / 1000) * 1000);
  }
  return {
    dob: `${Y - EXAMPLE.parentAge}-${pad2(M)}-${pad2(D)}`,
    gender: 'female',
    childDob: `${childYear}-06-10`,
    benefitCategory: 'none',
    sok: true,
    payoutYear,
    payoutMonth: EXAMPLE.payoutMonth,
    frequency: EXAMPLE.frequency,
    premium,
  };
}
const quickHint = computed(() => {
  const ex = exampleData();
  return t('placeholder.quickHint', {
    parent: pluralAge(EXAMPLE.parentAge),
    child: pluralAge(EXAMPLE.childAge),
    premium: money(ex.premium),
    freq: t(`frequency.${EXAMPLE.frequency}`),
  });
});
const formRef = ref(null);
function fillExample() {
  formData.value = exampleData();
  amountCommitted.value = true;
  // «Рассчитать» — после того как форма приняла пример (иначе мобильная кнопка
  // «пересчитать» решила бы, что данные поменялись уже после расчёта)
  nextTick(() => {
    formRef.value?.markFilled();
    manuallyTriggered.value = true;
    pendingRecalc.value = false;
  });
}

const pendingRecalc = ref(false);
const recalcKey = ref(0);
watch(formData, () => { if (manuallyTriggered.value) pendingRecalc.value = true; }, { deep: true });
function handleRecalc() {
  pendingRecalc.value = false;
  recalcKey.value++;
  nextTick(() => document.querySelector('.hero')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
}

// Автопересчёт при изменении данных (debounce 350 мс).
// Курс — только для долларовых эквивалентов (minPremiumUsd, result.usd).
let calcTimer = null;
watch(formData, () => {
  clearTimeout(calcTimer);
  calcTimer = setTimeout(() => {
    if (isFormComplete.value) calculate({ ...formData.value, usdRate: usdRate.value });
    else reset();
  }, 350);
}, { deep: true });

// На узком экране — прокрутить к итогам при первом появлении.
let scrolled = false;
watch(shownResult, (r) => {
  if (!r || scrolled || typeof window === 'undefined' || window.innerWidth > 1180) return;
  scrolled = true;
  nextTick(() => {
    const el = document.querySelector('.hero');
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 8, behavior: 'smooth' });
  });
});

// «Скачать PDF» на странице КП: копия калькулятора «как при печати» → файл (composables/exportPdf.js).
// Печать через браузер (Ctrl+P) по-прежнему работает — стили @media print на месте.
const frameRef = ref(null);
const pdfBusy = ref(false);
const kpOpen = ref(false);   // страница «Коммерческое предложение»
// «Печать» со страницы КП — печать браузера: КП и расчёт (стили @media print),
// сама страница КП при печати скрыта.
// Перечни вузов и колледжей (приложение) грузятся при открытии страницы КП — дождаться их на странице,
// а для печати — и логотипов организаций в приложении
async function appendixReady() {
  if (!kpEduKinds.value.length) return;
  await loadEduLists().catch(() => {});
  await nextTick();
  await Promise.all(Array.from(document.querySelectorAll('.kp-appx img'))
    .map((img) => (img.complete ? null : img.decode().catch(() => {}))));
}
async function doPrint() {
  await appendixReady();
  // листы расчёта — в оформлении PDF (src/styles/pdf-calc.css), как в файле; после печати — снова экранное.
  // Конструктор КП: выключенные блоки расчёта — классы kp-off-* (там же, @media print)
  const off = kpCalcOff.value;
  const classes = ['pdf-calc', ...off.map((k) => `kp-off-${k}`)];
  if (['cStructure', 'cChart', 'cCoverage'].every((k) => off.includes(k))) classes.push('kp-off-overview');
  if (off.length === 7) classes.push('kp-off-calc');
  const frame = frameRef.value;
  frame?.classList.add(...classes);
  try { window.print(); } finally { frame?.classList.remove(...classes); }
}
async function doPdf() {
  if (!shownResult.value || pdfBusy.value) return;
  pdfBusy.value = true;
  try {
    await appendixReady();
    await downloadPdf(frameRef.value, {
      filename: `${getProductConfig().productCode}-${shownResult.value.calcDate}.pdf`,
      eduKinds: kpEduKinds.value,   // перечни вузов / колледжей — галочки на странице КП
      calcOff: kpCalcOff.value,     // выключенные блоки листов расчёта — конструктор КП
    });
  } catch (e) {
    console.error('PDF:', e);
  } finally {
    pdfBusy.value = false;
  }
}

// Кнопку «Скачать расчёт» (CSV) заказчик убрал 02.12.2026; выгрузка — composables/exportCsv.js (не подключена).
</script>

<style scoped>
.app-frame {
  max-width: 1880px; margin: 0 auto;
  border-radius: var(--radius);
  background: var(--page);
}
/* USD: в форме ещё строка «Валюта / Курс» (≈ +95 px), и калькулятор уже в компактном
   виде выше (≈ 860 px). Поэтому крупнее он становится позже — с окна 880 px (полностью
   с 1020 px), а левая колонка растёт меньше (×0,45): иначе на 1020 px она не помещается.
   К 1020 px обе колонки выходят одной высоты — как в тенге. */
@media (min-width: 1181px) {
  :root:not(.embedded) .app-frame.with-currency-row { --tall: clamp(0px, (100vh - 880px) / 140, 1px); }
  :root:not(.embedded) .app-frame.with-currency-row .left { --tall: calc(clamp(0px, (100vh - 880px) / 140, 1px) * 0.45); }
}
/* Дисклеймер — первый элемент страницы (шапки нет, 02.12.2026): отдельная плашка со скруглёнными
   углами, как карточки; по краям — вровень с колонками ниже (отступ = padding у .layout) */
.disclaimer {
  display: flex; align-items: center; justify-content: center; gap: 6px;
  margin: calc(8px + 4 * var(--tall)) calc(8px + 4 * var(--tall)) 0;
  padding: calc(6px + 2 * var(--tall)) calc(8px + 6 * var(--tall));   /* при 1440 px текст — в одну строку */
  border: 1px solid #F6D5D5; border-radius: var(--radius);
  background: #FDF1F1;
  color: #B71C1C;
  /* мельче (просьба заказчика 02.12.2026, третья): было 11,5 px — теперь при 1440 px всегда в одну строку */
  font-size: calc(10.5px + 0.5 * var(--tall)); font-weight: 600; text-align: center; line-height: 1.35;
}
.disc-ic { flex: none; color: #D04545; }
/* если текст не влез в строку (окно ~1440 px и выше 800) — две строки поровну, без одинокого «полисе.» */
.disclaimer span { text-wrap: balance; }
.layout {
  display: grid;
  grid-template-columns: minmax(400px, 480px) minmax(0, 1fr);
  gap: calc(12px + 4 * var(--tall));
  padding: calc(8px + 4 * var(--tall));
  align-items: start;
}
.left, .right { display: flex; flex-direction: column; gap: calc(12px + 4 * var(--tall)); min-width: 0; }

.panel {
  background: var(--card-soft);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: calc(12px + 4 * var(--tall));
}
/* container-type — баннеру «что входит» нужна ширина панели (cqw) для своей высоты */
.program {
  padding: calc(2px + 2 * var(--tall)) calc(12px + 4 * var(--tall)) calc(10px + 4 * var(--tall));
  background: var(--card);
  container-type: inline-size;
}
.program-toggle {
  display: flex; align-items: center; gap: 12px; width: 100%;
  padding: calc(5px + 3 * var(--tall)) 0 calc(6px + 3 * var(--tall)); border: none; background: transparent; cursor: pointer;
  font-size: calc(15px + 1 * var(--tall)); font-weight: 800; color: var(--ink); font-family: inherit; text-align: left;
}
.program-toggle .ico:first-child { color: var(--ink-2); }
.program-toggle:focus-visible { outline: 2px solid var(--blue-2); outline-offset: 3px; border-radius: 10px; }
.program-toggle span { flex: 1; }
.chev { color: var(--ink-2); transition: transform 0.2s ease; }
.chev.up { transform: rotate(180deg); }
/* «О продукте» и «Сформировать КП» — под баннером, две кнопки на всю ширину карточки */
.program-actions {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: calc(8px + 2 * var(--tall));
  margin-top: calc(10px + 2 * var(--tall));
}
.pa-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-width: 0;
  height: calc(40px + 4 * var(--tall)); padding: 0 12px;
  border-radius: 12px; border: 1px solid var(--line);
  font-family: inherit; font-size: calc(14px + 0.5 * var(--tall)); font-weight: 700;
  white-space: nowrap; cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
}
.pa-btn span { overflow: hidden; text-overflow: ellipsis; }
.pa-btn .ico { flex: none; }
.pa-btn.light { background: var(--card-soft); color: var(--ink); }
.pa-btn.light:hover { background: var(--blue-soft); border-color: #C9D6E5; }
.pa-btn.primary { background: var(--blue-2); border-color: var(--blue-2); color: #FFFFFF; }
.pa-btn.primary:hover:not(:disabled) { background: #3A7BC4; border-color: #3A7BC4; }
.pa-btn:disabled { opacity: 0.45; cursor: default; }
.pa-btn:focus-visible { outline: 2px solid var(--blue-2); outline-offset: 2px; }
.spin { animation: spin 0.9s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.form-errors { margin-top: 12px; display: flex; flex-direction: column; gap: 6px; }
.error-item {
  font-size: 13.5px; color: #B3261E; font-weight: 600;
  background: #FDECEA; border: 1px solid #F6C9C4;
  border-radius: 10px; padding: 8px 12px;
}

/* ── Вкладки ── */
/* Вкладок шесть (02.12.2026 + «Вузы», «Колледжи»): по ширине надписи, растягиваются на всю строку;
   если не помещаются (окно уже ~1300 px, планшет, телефон) — листаются вбок с полосой прокрутки */
.tabs { display: flex; gap: calc(8px + 2 * var(--tall)); overflow-x: auto; scrollbar-width: none; }
.tabs::-webkit-scrollbar { display: none; }
.tab {
  display: inline-flex; align-items: center; justify-content: center; gap: 10px;
  height: calc(42px + 8 * var(--tall)); padding: 0 12px;
  border-radius: 12px; border: 1px solid var(--line);
  background: var(--card); color: var(--ink);
  font-size: calc(14px + 1 * var(--tall)); font-weight: 700; font-family: inherit; cursor: pointer;
  box-shadow: 0 2px 8px rgba(20, 50, 90, 0.04);
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
  white-space: nowrap; flex: 1 0 auto;
}
.tab:hover:not(.on) { border-color: #C9D6E5; }
.tab.on { background: var(--navy); border-color: var(--navy); color: #FFFFFF; box-shadow: 0 6px 16px rgba(31, 59, 92, 0.25); }
/* полоса прокрутки вкладок: светлая дорожка, тёмный бегунок (как выбранная вкладка). Высота для нажатия — 16 px
   (сама полоса 6 px, под курсором — 8 px): тонкую мышкой не поймать */
.tabs-bar {
  position: relative; height: 16px; margin: calc(-10px - 4 * var(--tall)) 2px -6px; padding: 5px 0;
  cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none;
}
.tabs-track { position: relative; display: block; height: 6px; border-radius: 999px; background: #DCE4EE; transition: height 0.12s ease, margin 0.12s ease; }
.tabs-bar:hover .tabs-track, .tabs-bar.drag .tabs-track { height: 8px; margin-top: -1px; }
.tabs-thumb { position: absolute; top: 0; bottom: 0; border-radius: 999px; background: var(--navy); cursor: grab; }
.tabs-bar.drag, .tabs-bar.drag .tabs-thumb { cursor: grabbing; }
.panels { min-width: 0; }
.tab-panel { min-width: 0; }

/* ── До первого расчёта ── */
.placeholder {
  display: flex; flex-direction: column; align-items: center; gap: 10px;
  padding: calc(18px + 14 * var(--tall)) 20px calc(20px + 14 * var(--tall));
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  text-align: center;
}
.ph-title { font-size: 18px; font-weight: 800; color: var(--ink); }
.ph-subtitle { font-size: 14.5px; color: var(--muted); max-width: 460px; }
.ph-steps { list-style: none; display: flex; flex-direction: column; gap: 8px; width: 100%; max-width: 420px; margin-top: 8px; text-align: left; }
.ph-steps li {
  display: flex; align-items: center; gap: 12px;
  padding: calc(7px + 3 * var(--tall)) 12px; border-radius: 12px;
  background: var(--card-soft); border: 1px solid var(--line);
  font-size: calc(13.5px + 1 * var(--tall)); font-weight: 600; color: var(--ink);
}
.ph-steps .num {
  display: inline-flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; border-radius: 50%; flex-shrink: 0;
  background: var(--blue-soft); color: var(--blue); font-size: 13px; font-weight: 800;
}
.ph-steps li.done { color: var(--muted); text-decoration: line-through; text-decoration-color: #B9C5D3; }
.ph-steps li.done .num { background: var(--green); color: #FFFFFF; }
.calc-btn {
  margin-top: 8px; min-width: 260px; height: calc(46px + 6 * var(--tall)); padding: 0 40px;
  border-radius: 14px; border: 1px solid var(--line-strong);
  background: #EEF2F6; color: #9AA8BA;
  font-size: 17px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase;
  font-family: inherit; cursor: not-allowed;
}
/* «Быстрый расчёт» — второстепенная кнопка под «Рассчитать» */
.quick-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  margin-top: 4px; height: calc(38px + 4 * var(--tall)); padding: 0 22px; border-radius: 999px;
  border: 1px solid #CFDCEB; background: var(--blue-soft); color: var(--blue);
  font-family: inherit; font-size: calc(14.5px + 0.5 * var(--tall)); font-weight: 800; cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.quick-btn:hover { background: #DCEAFB; border-color: #B9CFE8; }
.quick-btn:focus-visible { outline: 2px solid var(--blue-2); outline-offset: 2px; }
.quick-hint { max-width: 420px; color: var(--muted); font-size: 12.5px; line-height: 1.4; }
.calc-btn.ready {
  background: linear-gradient(135deg, var(--green) 0%, var(--green-2) 100%);
  border-color: transparent; color: #FFFFFF; cursor: pointer;
  box-shadow: 0 10px 24px rgba(67, 160, 71, 0.35);
  animation: pulse 1.4s ease-in-out infinite;
}
@keyframes pulse {
  0%, 100% { box-shadow: 0 10px 24px rgba(67, 160, 71, 0.35); }
  50%      { box-shadow: 0 14px 32px rgba(67, 160, 71, 0.55); }
}
.recalc-btn {
  display: none;
  width: 100%; height: 52px; border: none; border-radius: 14px;
  background: linear-gradient(135deg, var(--green) 0%, var(--green-2) 100%);
  color: #FFFFFF; font-size: 15px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase;
  font-family: inherit; cursor: pointer;
  box-shadow: 0 8px 22px rgba(67, 160, 71, 0.4);
}

@media (max-width: 1180px) {
  .layout { grid-template-columns: minmax(0, 1fr); }
  .recalc-btn { display: block; }
  /* В одну колонку (телефон, планшет) карточка продукта (AQYL KELESHEK) — в самом конце, после расчёта
     (просьба заказчика 02.12.2026). Колонки «растворяются» в сетке .layout (отступы те же — 12 px),
     и карточка уходит вниз через order. В PDF левой колонки нет — там ничего не меняется. */
  .left, .right { display: contents; }
  .program { order: 1; }
}
@media (max-width: 720px) {
  .layout { padding: 10px; gap: 12px; }
  .panel { padding: 12px; }
  .tabs { display: flex; overflow-x: auto; gap: 8px; scrollbar-width: none; }
  .tabs::-webkit-scrollbar { display: none; }
  .tab { flex: 0 0 auto; height: 44px; font-size: 14px; padding: 0 14px; }
  .disclaimer { font-size: 8.5px; line-height: 1.3; padding: 7px 12px; margin: 10px 10px 0; }
}
@media (max-width: 480px) {
  .layout { padding: 6px; }
  /* дисклеймер мельче (просьба заказчика 02.12.2026, четыре раза): 12 → 10,5 → 9,5 → 8,5 → 7,5 px */
  .disclaimer { margin: 6px 6px 0; padding: 6px 10px; gap: 5px; font-size: 7.5px; line-height: 1.3; }
  .disc-ic { width: 13px; height: 13px; }
  /* у формы рамка уже: пары полей стоят в одну строку (InputForm.vue) */
  .left > .panel:first-child { padding: 8px; }
  .calc-btn { min-width: 0; width: 100%; }
  /* «О продукте» | «Сформировать КП» (04.12.2026): на телефоне колонки — по длине надписей, поля кнопок
     уже — на 375 px обе надписи целиком (поровну «Сформировать КП» обрезалась до «Сформиров…») */
  .program-actions { grid-template-columns: minmax(0, auto) minmax(0, auto); }
  .pa-btn { gap: 6px; padding: 0 10px; }
}
/* совсем узкий телефон (320 px): без значков и чуть мельче — «КП қалыптастыру» иначе не помещается */
@media (max-width: 359px) {
  .pa-btn { padding: 0 8px; font-size: 13px; }
  .pa-btn .ico { display: none; }
}

/* ── Печать: итоги и ВСЕ вкладки, без формы и навигации ── */
@media print {
  /* дисклеймер остаётся: распечатку отдают клиенту; при печати у .layout отступов нет — и у него тоже */
  .disclaimer { margin: 8px 0 10px; }
  .left, .tabs, .tabs-bar { display: none; }
  .layout { grid-template-columns: 1fr; padding: 0; }
  .tab-panel { display: block !important; margin-bottom: 14px; break-inside: avoid-page; }
  .tab-panel--noprint { display: none !important; }
}
</style>
