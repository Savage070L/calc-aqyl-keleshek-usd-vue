<template>
  <div class="input-form">
    <!-- ── Застрахованный (родитель) ─────────────────────────── -->
    <section class="block">
      <h3 class="block-title">{{ t('form.parentHeader') }} <InfoTooltip v-bind="tip('parent')" /></h3>
      <div class="grid-2 grid-2--dates">
        <div class="form-group" :class="{ 'attention-next': needs.dob }">
          <label for="dob">{{ t('form.dob') }}</label>
          <DateField id="dob" v-model="local.dob" :max="todayIso" autocomplete="bday" :aria-label="t('form.dob')" />
          <span v-if="needs.dob" class="next-pill">{{ t('form.nextStepDob') }}</span>
        </div>
        <div class="form-group" :class="{ 'attention-next': needs.gender }">
          <label>{{ t('form.gender') }}</label>
          <div class="seg" role="radiogroup" :aria-label="t('form.gender')">
            <button type="button" role="radio" :aria-checked="local.gender === 'male'"
                    class="seg-btn" :class="{ on: local.gender === 'male' }" @click="local.gender = 'male'">
              <Icon name="male" :size="16" /> {{ t('form.male') }}
            </button>
            <button type="button" role="radio" :aria-checked="local.gender === 'female'"
                    class="seg-btn" :class="{ on: local.gender === 'female' }" @click="local.gender = 'female'">
              <Icon name="female" :size="16" /> {{ t('form.female') }}
            </button>
          </div>
          <span v-if="needs.gender" class="next-pill">{{ t('form.nextStepGender') }}</span>
        </div>
      </div>
    </section>

    <!-- ── Ребёнок ───────────────────────────────────────────── -->
    <section class="block">
      <h3 class="block-title">{{ t('form.childHeader') }} <InfoTooltip v-bind="childTip" /></h3>
      <div class="grid-2 grid-2--dates">
        <div class="form-group" :class="{ 'attention-next': needs.childDob }">
          <label for="childDob">
            {{ t('form.childDob') }}
          </label>
          <DateField id="childDob" v-model="local.childDob" :max="todayIso" :aria-label="t('form.childDob')" />
          <span v-if="needs.childDob" class="next-pill">{{ t('form.nextStepChildDob') }}</span>
        </div>
        <div class="form-group">
          <label for="category">{{ t('form.category') }} <InfoTooltip v-bind="tip('category')" /></label>
          <div class="select-wrap">
            <select id="category" v-model="local.benefitCategory" class="field select">
              <option v-for="key in CATEGORY_KEYS" :key="key" :value="key">{{ t(`form.categories.${key}`) }}</option>
            </select>
            <Icon name="chevron" :size="18" class="chev" />
          </div>
        </div>
      </div>
      <!-- Правило заказчика: СОК предлагается только детям не старше N лет по году
           рождения (YEAR(сегодня) − YEAR(рождения) ≤ N). Пока даты ребёнка нет — скрыт. -->
      <label v-if="sokAvailable" class="sok-row">
        <span class="switch">
          <input type="checkbox" v-model="local.sok" />
          <span class="track"></span>
        </span>
        <span class="sok-text">{{ t('form.sok') }}</span>
        <InfoTooltip v-bind="sokTip" />
      </label>
    </section>

    <!-- ── Программа накопления ──────────────────────────────── -->
    <section class="block">
      <h3 class="block-title">{{ t('form.programHeader') }}</h3>

      <div class="form-group payout" :class="{ 'attention-next': needs.payout }">
        <label for="payout">{{ t('form.payout') }} <InfoTooltip v-bind="tip('payout')" /></label>
        <!-- Месяц и год — одним полем: сетка месяцев с переключением года.
             Недопустимые месяцы (срок вне 3..20 лет, возраст на выходе ≥ 70) неактивны. -->
        <MonthYearPicker
          id="payout"
          v-model:year="local.payoutYear"
          v-model:month="local.payoutMonth"
          :min-year="yearOptions[0]"
          :max-year="yearOptions[yearOptions.length - 1]"
          :is-valid="payoutValid"
          :default-year="defaultPayoutYear"
          :months-full="dict.form.months"
          :months-short="dict.form.monthsShort"
          :year-note="childTurnsNote"
          :placeholder="t('form.payoutPlaceholder')"
          :aria-label="t('form.payout')"
          :dialog-label="t('form.payoutDialog')"
          :prev-label="t('form.prevYear')"
          :next-label="t('form.nextYear')"
        />
        <span v-if="needs.payout" class="next-pill">{{ t('form.nextStepPayout') }}</span>
      </div>

      <!-- Валюта и курс — только у долларового продукта (как в Saqtau Invest).
           ⚠️ Ядро считает в тенге — как книга; доллары пересчитываются по курсу. -->
      <div v-if="isUsdProduct" class="grid-2 currency-row">
        <div class="form-group">
          <label for="currencyMode">{{ t('form.currencyToggleLabel') }} <InfoTooltip v-bind="tip('currency')" /></label>
          <div class="select-wrap">
            <select id="currencyMode" v-model="currencyMode" class="field select">
              <option value="USD" :disabled="!usdRate">{{ t('form.currencyUsd') }}</option>
              <option value="KZT">{{ t('form.currencyKzt') }}</option>
            </select>
            <Icon name="chevron" :size="18" class="chev" />
          </div>
        </div>
        <div class="form-group">
          <label>
            {{ t('form.usdRate') }}
            <button class="rate-refresh" type="button" :disabled="cwRef?.isLoading"
                    :title="cwRef?.isManual ? t('form.resetRate') : t('form.refreshRate')" @click="cwRef?.fetchRate()">
              <Icon name="refresh" :size="14" :class="{ spin: cwRef?.isLoading }" />
            </button>
          </label>
          <CurrencyWidget ref="cwRef" />
        </div>
      </div>

      <div class="grid-2 grid-2--prog">
        <div class="form-group" :class="{ 'attention-next': needs.frequency }">
          <label for="frequency">{{ t('form.frequency') }} <InfoTooltip v-bind="tip('frequency')" /></label>
          <div class="select-wrap">
            <select id="frequency" v-model="local.frequency" class="field select" :class="{ ph: !local.frequency }">
              <option value="" disabled>{{ t('form.freqPlaceholder') }}</option>
              <option v-for="f in FREQ_KEYS" :key="f" :value="f">{{ t(`form.freq.${f}`) }}</option>
            </select>
            <Icon name="chevron" :size="18" class="chev" />
          </div>
          <span v-if="needs.frequency" class="next-pill">{{ t('form.nextStepFrequency') }}</span>
        </div>
        <div class="form-group" :class="{ 'attention-next': needs.amount }">
          <!-- без «(KZT)» / «(USD)» (просьба заказчика 02.12.2026): валюта видна в самом поле — ₸ справа или $ слева -->
          <label for="premium">{{ t('form.premium') }} <InfoTooltip v-bind="tip('premium')" /></label>
          <div class="field money-field">
            <span v-if="isUsd" class="affix">$</span>
            <input
              id="premium"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              :value="needs.amount && !local.premium ? '' : displayPremium"
              @focus="markAmountTouched"
              @input="(e) => { markAmountTouched(); onPremInput(e); maybeAutoCommit(e); }"
              @blur="commitAmount"
              @keydown.enter="commitAmount"
            />
            <span v-if="!isUsd" class="affix">₸</span>
          </div>
          <span v-if="needs.amount" class="next-pill">{{ t('form.nextStepAmount') }}</span>
        </div>
      </div>
      <p v-if="isUsdProduct && local.premium > 0" class="note right">{{ alt(local.premium) }}</p>
      <p v-if="minPremiumValue > 0" class="note right" :class="{ warn: local.premium > 0 && local.premium < minPremiumValue }">
        {{ t(local.sok ? 'form.minPremiumHint' : 'form.minPremiumHintNoSok', { min: minPremiumText }) }}
      </p>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue';
import Icon from './Icon.vue';
import InfoTooltip from './InfoTooltip.vue';
import DateField from './DateField.vue';
import MonthYearPicker from './MonthYearPicker.vue';
import CurrencyWidget from './CurrencyWidget.vue';
import { useI18n } from '../i18n/index.js';
import { formatMoney } from '../composables/useInsuranceCalc.js';
import { useMoney } from '../composables/useMoney.js';
import { PRODUCT_CONFIG } from '../config/product.js';
import { termFromPayout, minPremium, sokAllowed } from '../core/schedule.js';
import { serialFromISO, YEARFRAC0, INT, ROUNDUP } from '../core/excel.js';

const { t, tip, dict, pluralAge } = useI18n();
const { alt, isUsd, usdRate, currencyMode, fmtUsdValue } = useMoney();

const props = defineProps({ modelValue: { type: Object, required: true } });
const emit = defineEmits(['update:modelValue', 'amount-committed']);

const CATEGORY_KEYS = ['none', 'large_family', 'other_susn', 'orphan'];
const FREQ_KEYS = ['annual', 'semiannual', 'quarterly', 'monthly', 'single'];
const isUsdProduct = PRODUCT_CONFIG.currency === 'USD';
const cwRef = ref(null);

const local = ref({ ...props.modelValue });

// Дата расчёта = сегодня (локальная дата, как в ядре без inputs.today).
const todayIso = (() => {
  const now = new Date();
  const p = (v) => String(v).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
})();
const todaySerial = serialFromISO(todayIso);
const todayYear = Number(todayIso.slice(0, 4));

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const validIso = (v) => typeof v === 'string' && ISO.test(v) && Number(v.slice(0, 4)) >= 1900;

const parentAge = computed(() => (validIso(local.value.dob) ? YEARFRAC0(serialFromISO(local.value.dob), todaySerial) : null));

// ── СОК: правило заказчика (не из книги) — ядро, core/schedule.js → sokAllowed().
//    Переключатель виден, только если СОК доступен; пока даты ребёнка нет — скрыт.
//    Нет правила в конфиге (USD) — виден всегда, как раньше.
const SOK_RULE = PRODUCT_CONFIG.sokMaxChildAgeByYear;
const hasSokRule = SOK_RULE !== undefined && SOK_RULE !== null;
const sokAvailable = computed(() => {
  const cd = local.value.childDob;
  const child = validIso(cd) && cd <= todayIso ? serialFromISO(cd) : null;
  return sokAllowed(PRODUCT_CONFIG, todaySerial, child) === true;
});
// Выбор пользователя помним, пока переключатель скрыт: вернётся при подходящей дате.
// Скрытый СОК в расчёт не уходит никогда.
const sokChoice = ref(local.value.sok);
watch(() => local.value.sok, (v) => {
  if (sokAvailable.value) sokChoice.value = v;
  else if (v) local.value.sok = false;
});
watch(sokAvailable, (ok) => { local.value.sok = ok ? sokChoice.value : false; }, { immediate: true });
const withN = (tp) => ({ ...tp, text: String(tp.text || '').replace(/\{n\}/g, SOK_RULE) });
const sokTip = computed(() => (hasSokRule ? withN(tip('sokRule')) : tip('sok')));
const childTip = computed(() => (hasSokRule ? withN(tip('childDobSokRule')) : tip('childDob')));

// ── Прогнозная выплата: годы и месяцы, дающие срок 3..20 лет ──
const yearOptions = computed(() => {
  const out = [];
  for (let y = todayYear + PRODUCT_CONFIG.minTermYears; y <= todayYear + PRODUCT_CONFIG.maxTermYears; y++) out.push(y);
  return out;
});

function payoutValid(y, m) {
  const term = termFromPayout(todaySerial, y, m);
  if (term.n === 0) return false;
  // INT(x + n) < предельного возраста — иначе книга уходит в #ЗНАЧ! (api.js / exitAgeExceeds)
  if (parentAge.value !== null && INT(parentAge.value + term.n) >= PRODUCT_CONFIG.limitAge) return false;
  return true;
}

// Пустое поле выплаты открывается на годе, когда ребёнку исполнится 18;
// под годом подсказка «ребёнку исполнится N лет».
const childBirthYear = computed(() => (validIso(local.value.childDob) && local.value.childDob <= todayIso
  ? Number(local.value.childDob.slice(0, 4)) : null));
const defaultPayoutYear = computed(() => (childBirthYear.value ? childBirthYear.value + 18 : null));
function childTurnsNote(y) {
  if (!childBirthYear.value) return '';
  const age = y - childBirthYear.value;
  return age > 0 ? t('form.childTurns', { age: pluralAge(age) }) : '';
}

watch(() => [local.value.payoutYear, parentAge.value], () => {
  const { payoutYear: y, payoutMonth: m } = local.value;
  if (y && m && !payoutValid(y, m)) local.value.payoutMonth = null;
});

const termInfo = computed(() => {
  const { payoutYear: y, payoutMonth: m } = local.value;
  if (!y || !m) return null;
  const term = termFromPayout(todaySerial, y, m);
  return term.n > 0 ? term : null;
});


const minPremiumValue = computed(() => {
  if (!termInfo.value || !local.value.frequency) return 0;
  return minPremium(PRODUCT_CONFIG, {
    sok: !!local.value.sok,
    category: local.value.benefitCategory,
    frequency: local.value.frequency,
    n: termInfo.value.n,
  });
});

// Минимум в долларах — как H26 книги USD: ROUNDUP(минимум ₸ / курс; 0).
const minPremiumText = computed(() => {
  const kzt = formatMoney(minPremiumValue.value, '₸');
  if (!isUsdProduct || !usdRate.value) return kzt;
  const usdMin = fmtUsdValue(ROUNDUP(minPremiumValue.value / usdRate.value, 0));
  return isUsd.value ? `${usdMin} (${kzt})` : `${kzt} (${usdMin})`;
});

// ── Подсказка «что заполнить дальше» ──
const touched = ref({ amount: false });
// Форму очистили — подсказки снова по шагам. ⚠️ Только если пусты И дата, И сумма: поле даты
// при подстановке значения (Firefox, «Быстрый расчёт») на миг отдаёт пустую дату.
watch(() => [local.value.dob, local.value.premium], ([dob, premium]) => {
  if (!dob && !premium) touched.value.amount = false;
});

const currentStep = computed(() => {
  const v = local.value;
  if (!v.dob) return 'dob';
  if (!v.gender) return 'gender';
  if (!v.childDob) return 'childDob';
  if (!v.payoutYear || !v.payoutMonth) return 'payout';
  if (!v.frequency) return 'frequency';
  if (!touched.value.amount) return 'amount';
  return null;
});
const needs = computed(() => ({
  dob: currentStep.value === 'dob',
  gender: currentStep.value === 'gender',
  childDob: currentStep.value === 'childDob',
  payout: currentStep.value === 'payout',
  frequency: currentStep.value === 'frequency',
  amount: currentStep.value === 'amount',
}));

function markAmountTouched() { touched.value.amount = true; }
// «Быстрый расчёт» (InsuranceCalculator): форма заполнена целиком — шаг «сумма» пройден,
// поле показывает пришедшую сумму, а не набранные раньше доллары.
defineExpose({ markFilled() { touched.value.amount = true; usdInput.value = null; } });
function commitAmount(e) {
  const v = e?.target?.value;
  if (typeof v === 'string' && v.trim()) e.target.blur?.();
  emit('amount-committed');
}
// Ввёл хотя бы 2 цифры — считаем шаг пройденным (как в Senim/Invest).
function maybeAutoCommit(e) {
  const digits = String(e?.target?.value || '').replace(/\D/g, '');
  if (digits.length >= 2) emit('amount-committed');
}

// ── Ввод суммы с разделителями разрядов и сохранением каретки ──
function fmtNum(n) {
  if (!n) return '';
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
// ⚠️ В ядро всегда уходит взнос В ТЕНГЕ (так считает книга). Введённые доллары
//    храним отдельно, чтобы поле показывало ровно набранное, а не обратный пересчёт.
const usdInput = ref(null);
const displayPremium = computed(() => {
  if (isUsd.value) {
    const v = usdInput.value ?? (local.value.premium ? Math.round(local.value.premium / usdRate.value) : 0);
    return fmtNum(v);
  }
  return fmtNum(local.value.premium);
});

function onPremInput(e) {
  const input = e.target;
  const cursor = input.selectionStart;
  const digitsBefore = input.value.slice(0, cursor).replace(/[^\d]/g, '').length;
  const num = parseInt(input.value.replace(/[^\d]/g, ''), 10) || 0;
  if (isUsd.value) {
    usdInput.value = num;
    local.value.premium = Math.round(num * usdRate.value);
  } else {
    usdInput.value = null;
    local.value.premium = num;
  }
  input.value = fmtNum(num);
  nextTick(() => {
    const fmt = input.value;
    let seen = 0, pos = fmt.length;
    for (let i = 0; i < fmt.length; i++) {
      if (/\d/.test(fmt[i]) && ++seen === digitsBefore) { pos = i + 1; break; }
    }
    if (digitsBefore === 0) pos = 0;
    input.setSelectionRange(pos, pos);
  });
}

// Смена валюты или курса: доллары пересчитываются в тенге по НОВОМУ курсу.
watch([currencyMode, usdRate], ([mode, rate], [oldMode]) => {
  if (mode === 'USD' && rate) {
    if (oldMode !== 'USD') usdInput.value = local.value.premium ? Math.round(local.value.premium / rate) : null;
    else if (usdInput.value !== null) local.value.premium = Math.round(usdInput.value * rate);
  } else {
    usdInput.value = null;
  }
});

watch(local, (val) => emit('update:modelValue', { ...val }), { deep: true });
watch(() => props.modelValue, (val) => {
  // Сумма пришла снаружи («Быстрый расчёт»): поле показывает её, а не набранные раньше
  // доллары, и шаг «сумма взноса» пройден — подсказка «Укажите сумму взноса» не нужна.
  if (val.premium !== local.value.premium) {
    usdInput.value = null;
    if (val.premium > 0) touched.value.amount = true;
  }
  Object.assign(local.value, val);
}, { deep: true });
</script>

<style scoped>

.block {
  padding: calc(9px + 5 * var(--tall)) calc(14px + 2 * var(--tall)) calc(10px + 6 * var(--tall));
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--card);
}
.block + .block { margin-top: calc(6px + 4 * var(--tall)); }
.block-title {
  display: flex; align-items: center; gap: 8px;
  font-size: calc(15px + 1 * var(--tall)); font-weight: 800; color: var(--ink);
  margin-bottom: calc(6px + 4 * var(--tall));
}
.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: calc(8px + 4 * var(--tall)) 12px; }
/* Блоки «Застрахованный» и «Ребёнок» (слева — дата): правое поле чуть шире (02.12.2026) — там «Пол»,
   две кнопки со значком и словом, им нужно ≈ 110 px; дате хватает ≈ 180 px. В обоих блоках деление
   одинаковое — колонки совпадают. В «Программе» 50/50: «Периодичность взносов ⓘ» в узком поле переносится. */
.grid-2--dates { grid-template-columns: minmax(0, 0.88fr) minmax(0, 1.12fr); }
.payout { margin-bottom: calc(8px + 4 * var(--tall)); }
.currency-row { margin-bottom: calc(12px + 2 * var(--tall)); }

.form-group { display: flex; flex-direction: column; gap: calc(4px + 2 * var(--tall)); position: relative; min-width: 0; }
.form-group label {
  display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
  font-size: calc(12.5px + 1 * var(--tall)); font-weight: 600; color: var(--ink-2);
}

/* ── Поля ── */
.field {
  width: 100%; height: calc(36px + 10 * var(--tall));
  border: 1px solid var(--line-strong);
  border-radius: 10px;
  background: var(--card);
  color: var(--ink);
  font-size: calc(14.5px + 1 * var(--tall)); font-weight: 600; font-family: inherit;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
  min-width: 0;
}
.field:focus, .field:focus-within { border-color: var(--green-2); box-shadow: 0 0 0 3px rgba(109, 190, 69, 0.18); }
.select-wrap { position: relative; min-width: 0; }
.select { appearance: none; -webkit-appearance: none; padding: 0 38px 0 14px; cursor: pointer; text-overflow: ellipsis; }
.select.ph { color: #8E9BB0; font-weight: 500; }
.select option { color: var(--ink); font-weight: 600; }
.select option:disabled { color: #B9C3D0; }
.chev { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); color: var(--ink-2); pointer-events: none; }

.money-field { display: flex; align-items: center; gap: 4px; padding: 0 14px; }
.money-field input {
  flex: 1 1 auto; min-width: 0; height: 100%;
  border: none; outline: none; background: transparent;
  font-size: calc(16px + 1 * var(--tall)); font-weight: 700; color: var(--ink); font-family: inherit;
}
.affix { font-size: calc(15px + 1 * var(--tall)); font-weight: 700; color: var(--ink-2); flex-shrink: 0; }

.note { font-size: calc(12.5px + 0.5 * var(--tall)); color: var(--muted); }
.note.right { text-align: right; margin-top: 5px; }
.note.right + .note.right { margin-top: 2px; }
.note.warn { color: var(--danger); font-weight: 700; }

/* ── Пол: сегменты ──
   02.12.2026: «Мужской / Женский упираются в края» — кнопка была ≈ 97 px и слово со значком ♂/♀
   занимало её целиком. Поле «Пол» шире (.grid-2--dates), значок 16 px, шрифт на полпикселя меньше —
   по бокам ≈ 10 px. Колонки не шире поля (minmax(0, 1fr)). */
.seg { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.seg-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 0;
  padding: 0 6px; white-space: nowrap; overflow: hidden;
  height: calc(36px + 10 * var(--tall)); border-radius: 10px;
  border: 1px solid var(--line-strong);
  background: var(--card); color: var(--ink-2);
  font-size: calc(14px + 0.5 * var(--tall)); font-weight: 700; font-family: inherit; cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.seg-btn .ico { flex: none; }
.seg-btn:hover { border-color: #B8C6D6; }
.seg-btn.on {
  background: linear-gradient(135deg, var(--green) 0%, var(--green-2) 100%);
  border-color: transparent; color: #FFFFFF;
  box-shadow: 0 4px 12px rgba(67, 160, 71, 0.28);
}

/* ── СОК: переключатель ── */
/* «Стартовый образовательный капитал (СОК)» — всегда в одну строку (просьба заказчика 02.12.2026):
   шрифт — от ширины строки (cqw), не крупнее обычного (14,5 px) и не мельче 9 px; если всё же
   не влезет — перенесётся, а не обрежется. На 1 px шрифта текст шире на ~23 px; --sok-fixed —
   переключатель, ⓘ и зазоры. Компьютер ≈ 13,5 px, телефон 375 px ≈ 10 px, 430 px ≈ 12 px. */
.sok-row {
  display: flex; align-items: center; gap: 12px;
  margin-top: calc(8px + 4 * var(--tall)); padding: calc(5px + 4 * var(--tall)) 10px;
  border-radius: 12px; background: var(--card-soft);
  cursor: pointer; user-select: none;
  container: sok / inline-size;
  --sok-fixed: 87px;   /* 46 + 17 + 2 × 12 */
}
.switch { position: relative; width: 46px; height: 26px; flex-shrink: 0; }
.switch input { position: absolute; opacity: 0; width: 0; height: 0; }
.track {
  position: absolute; inset: 0; border-radius: 999px;
  background: #CDD6E1; transition: background 0.2s ease;
}
.track::after {
  content: ''; position: absolute; top: 3px; left: 3px;
  width: 20px; height: 20px; border-radius: 50%;
  background: #FFFFFF; box-shadow: 0 1px 3px rgba(0,0,0,0.25);
  transition: transform 0.2s ease;
}
.switch input:checked + .track { background: linear-gradient(135deg, var(--green), var(--green-2)); }
.switch input:checked + .track::after { transform: translateX(20px); }
.switch input:focus-visible + .track { outline: 2px solid var(--blue-2); outline-offset: 2px; }
.sok-text {
  flex: 1; font-weight: 600; color: var(--ink); line-height: 1.25;
  font-size: calc(14.5px + 1 * var(--tall));
  font-size: clamp(9px, calc((100cqw - var(--sok-fixed)) / 23.5), calc(14.5px + 1 * var(--tall)));
}


.rate-refresh {
  display: inline-flex; align-items: center; justify-content: center;
  width: 22px; height: 22px; border-radius: 6px;
  border: none; background: transparent; color: var(--muted); cursor: pointer;
}
.rate-refresh:hover { color: var(--green); background: var(--green-soft); }
.rate-refresh:disabled { opacity: 0.4; cursor: default; }
.spin { animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

/* ── Подсветка следующего поля и карточка-подсказка (как в Senim/Invest) ── */
.attention-next :deep(.df-input),
.attention-next .field,
.attention-next .seg-btn {
  border-color: var(--green-2);
  animation: attentionPulse 1.1s ease-in-out infinite;
}
@keyframes attentionPulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(109, 190, 69, 0.45); }
  50%      { box-shadow: 0 0 0 6px rgba(109, 190, 69, 0); }
}
/* ⚠️ Карточка висит ПОВЕРХ и места в потоке не занимает — иначе её появление
   двигает поля ниже (то же требование, что в Senim/Invest). */
.next-pill {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 20;
  pointer-events: none;
  width: max-content;
  max-width: min(260px, 86vw);
  padding: 9px 14px;
  border-radius: 12px;
  background: var(--navy);
  color: #FFFFFF;
  font-size: 13px; font-weight: 600; line-height: 1.25;
  box-shadow: 0 10px 26px rgba(16, 41, 74, 0.28);
  animation: hintFloat 1.1s ease-in-out infinite;
}
.next-pill::after {
  content: ''; position: absolute; bottom: 100%; left: 22px;
  border: 7px solid transparent; border-bottom-color: var(--navy);
}
@keyframes hintFloat {
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(-5px); }
}
@media (prefers-reduced-motion: reduce) { .next-pill { animation-duration: 1.8s; } }

@media (max-width: 480px) {
  .block { padding: 11px 10px 12px; }
  .block-title { font-size: 16px; }
  /* Пары полей — в одну строку и на телефоне (просьба заказчика 02.12.2026): дата + пол,
     дата + льгота, периодичность + сумма. Подписи мельче; длинная — в две строки поровну
     (balance: значок ⓘ не остаётся один на строке), поля — по нижнему краю, на одной линии.
     Слева в «датах» — ~115–120 px: хватает на «02.12.1991»; остальное — «Полу» (по бокам слов ≥ 6 px). */
  .grid-2 { gap: 10px 6px; }
  .grid-2--dates { grid-template-columns: minmax(0, 0.78fr) minmax(0, 1.22fr); }
  /* «Периодичность взносов» шире суммы (просьба заказчика 02.12.2026): подпись — в одну строку */
  .grid-2--prog { grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr); }
  .grid-2 > .form-group { justify-content: flex-end; }
  .form-group label { display: block; font-size: 12px; line-height: 1.3; text-wrap: balance; }
  .form-group label .info-wrap { margin-left: 2px; }
  .rate-refresh { vertical-align: middle; }
  .seg { gap: 4px; }
  .seg-btn { gap: 4px; padding: 0 3px; font-size: 12.5px; }
  .seg-btn .ico { width: 14px; height: 14px; }
  .select { padding: 0 28px 0 10px; font-size: 14px; }
  .chev { right: 8px; }
  .money-field { padding: 0 10px; }
  .money-field input { font-size: 15px; }
  .note { font-size: 11.5px; }
  /* СОК на телефоне: переключатель и зазоры меньше — тексту больше места (шрифт см. .sok-text) */
  .sok-row { gap: 6px; padding: 6px; --sok-fixed: 65px; }   /* 36 + 17 + 2 × 6 */
  .switch { width: 36px; height: 22px; }
  .track::after { width: 16px; height: 16px; }
  .switch input:checked + .track::after { transform: translateX(14px); }
  /* подсказка «следующий шаг» у правого поля — от правого края, иначе уходит за экран */
  .grid-2 > .form-group:last-child .next-pill { left: auto; right: 0; }
  .grid-2 > .form-group:last-child .next-pill::after { left: auto; right: 22px; }
}
/* «Пол» в узком поле (телефон ~360 px): шрифт мельче; совсем тесно (экран ≤ 340 px) — без значков */
.seg { container: seg / inline-size; }
@container seg (max-width: 178px) { .seg-btn { font-size: 12px; gap: 3px; } }
@container seg (max-width: 160px) { .seg-btn .ico { display: none; } }
</style>
