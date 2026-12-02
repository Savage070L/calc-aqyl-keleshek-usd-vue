/**
 * useInsuranceCalc — Vue 3 composable для калькулятора ГОНС Aqyl Keleshek.
 *
 * ⚠️⚠️ САМ РАСЧЁТ ЖИВЁТ В `../core/api.js` — как в Saqtau Senim / Invest: тот
 * же код исполняет онлайн-заявление (Java/Jmix, GraalJS). Здесь только
 * ОБВЯЗКА ДЛЯ ЭКРАНА: реактивные ссылки, состояние загрузки и ПЕРЕВОД КОДОВ
 * ОШИБОК. Считать что-либо в этом файле НЕЛЬЗЯ — заявление этого не увидит.
 */

import { ref, computed } from 'vue';
import { calculate as coreCalculate, validate as coreValidate } from '../core/api.js';
import { useI18n } from '../i18n/index.js';

export function formatMoney(value, currency = '') {
  if (value === null || value === undefined || isNaN(value)) return '—';
  const formatted = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Math.round(value));
  return currency ? `${formatted} ${currency}` : formatted;
}

/** 'YYYY-MM-DD' → 'ДД.ММ.ГГГГ'. */
export function formatDate(iso) {
  if (!iso || typeof iso !== 'string') return '—';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

/**
 * Код ошибки ядра → текст на языке экрана.
 * ⚠️ minPremium несёт СЫРЫЕ значения (ключ периодичности и число) — подпись
 *    и формат суммы собираются здесь, ядро про язык не знает.
 */
function translateError(err, t) {
  const { code, params = {} } = err;
  if (code === 'minPremium') {
    // С СОК — минимум книги; без СОК — правило заказчика (params.sok === false).
    return t(params.sok === false ? 'errors.minPremiumNoSok' : 'errors.minPremium', {
      frequency: t(`frequency.${params.frequency}`),
      min: formatMoney(params.min, '₸'),
    });
  }
  return t(`errors.${code}`, params);
}

export function validateInputs(inputs) {
  const { t } = useI18n();
  return coreValidate(inputs).map((e) => translateError(e, t));
}

export function useInsuranceCalc() {
  const result = ref(null);
  const loading = ref(false);
  const error = ref(null);
  const errors = ref([]);

  const hasResult = computed(() => result.value !== null);
  const isValid = computed(() => errors.value.length === 0);

  function calculate(inputs) {
    const { t } = useI18n();
    loading.value = true;
    error.value = null;
    try {
      const out = coreCalculate(inputs);
      errors.value = out.errors.map((e) => translateError(e, t));
      if (!out.ok) {
        error.value = errors.value.join('; ');
        result.value = null;
        return;
      }
      result.value = out.result;
    } catch (e) {
      error.value = `Ошибка расчёта: ${e.message}`;
      result.value = null;
      console.error(e);
    } finally {
      loading.value = false;
    }
  }

  function reset() {
    result.value = null;
    error.value = null;
    errors.value = [];
    loading.value = false;
  }

  return { result, loading, error, errors, hasResult, isValid, calculate, reset };
}
