import { ref } from 'vue';
import { PRODUCT_CONFIG } from '../config/product.js';

// ── Module-level singletons (shared across all component instances) ──
// Как в Saqtau Invest. Курс ₸ за $1 приходит из public/usd-rate.json (обновляет CI)
// или вводится вручную в CurrencyWidget. В тенговом продукте виджет не показывается,
// курса нет — и суммы всегда в тенге.
const usdRate      = ref(null);
const currencyMode = ref(PRODUCT_CONFIG.currency === 'USD' ? 'USD' : 'KZT');

export function useCurrencyRate() {
  return { usdRate, currencyMode };
}
