/**
 * useMoney — показ сумм в валюте экрана (USD / KZT).
 *
 * ⚠️ Ядро и книга считают ВСЁ В ТЕНГЕ (подписи книги «тенге», МРП и СОК —
 * в тенге). Доллары — только пересчёт по курсу для показа: тенге / курс.
 * Курс — НБРК из public/usd-rate.json (обновляет CI) или введённый вручную.
 */
import { computed } from 'vue';
import { useCurrencyRate } from './useCurrencyRate.js';
import { formatMoney } from './useInsuranceCalc.js';

function fmtUsdValue(usd) {
  // копейки — только у мелких сумм и только если они не нулевые («$ 42», но «$ 8,69»)
  const cents = Math.abs(usd) < 100 && Math.round(usd * 100) % 100 !== 0;
  return '$ ' + new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(usd);
}

export function useMoney() {
  const { usdRate, currencyMode } = useCurrencyRate();
  const isUsd = computed(() => currencyMode.value === 'USD' && usdRate.value > 0);

  const usd = (kzt) => (usdRate.value > 0 && kzt != null && !isNaN(kzt) ? Number(kzt) / usdRate.value : null);

  /** Сумма в валюте экрана. */
  const money = (kzt) => {
    if (kzt === null || kzt === undefined || isNaN(kzt)) return '—';
    return isUsd.value ? fmtUsdValue(usd(kzt)) : formatMoney(kzt, '₸');
  };

  /** Та же сумма в другой валюте: «≈ 228 000 ₸» / «≈ $ 456». */
  const alt = (kzt) => {
    if (kzt === null || kzt === undefined || isNaN(kzt)) return '';
    if (isUsd.value) return '≈ ' + formatMoney(kzt, '₸');
    return usdRate.value > 0 ? '≈ ' + fmtUsdValue(usd(kzt)) : '';
  };

  return { money, alt, isUsd, usd, usdRate, currencyMode, fmtUsdValue };
}
