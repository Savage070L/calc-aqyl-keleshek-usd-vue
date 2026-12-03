import { computed, reactive } from 'vue';
import ru from './ru.js';
import kk from './kk.js';

const DICTS = { ru, kk };

function detectLocale() {
  try {
    const params = new URLSearchParams(window.location.search);
    const lang = (params.get('lang') || '').toLowerCase();
    if (lang === 'kk' || lang === 'kz' || lang === 'kaz') return 'kk';
    return 'ru';
  } catch {
    return 'ru';
  }
}

const state = reactive({
  locale: detectLocale(),
});

function resolve(path, dict) {
  return path.split('.').reduce((acc, k) => (acc == null ? acc : acc[k]), dict);
}

function interpolate(tpl, vars) {
  if (!vars || typeof tpl !== 'string') return tpl;
  return tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : ''));
}

export function useI18n() {
  const t = (path, vars) => {
    const dict = DICTS[state.locale] || DICTS.ru;
    const fallback = DICTS.ru;
    const v = resolve(path, dict) ?? resolve(path, fallback);
    return interpolate(v, vars);
  };

  const tip = (key) => {
    const dict = DICTS[state.locale] || DICTS.ru;
    const fallback = DICTS.ru;
    return resolve(`tips.${key}`, dict) ?? resolve(`tips.${key}`, fallback) ?? { title: '', text: '' };
  };

  const pluralYears = (n) => (DICTS[state.locale] || DICTS.ru).pluralYears(n);
  const pluralMonths = (n) => (DICTS[state.locale] || DICTS.ru).pluralMonths(n);
  /** Возраст: «18 лет» / «18 жас» (в казахском возраст — «жас», а не «жыл»). */
  const pluralAge = (n) => (DICTS[state.locale] || DICTS.ru).pluralAge(n);

  /** Слово по числу: в словаре «вуз | вуза | вузов» — формы для 1 | 2–4 | 5+ (в казахском одинаковые). */
  const tn = (path, n) => {
    const f = String(t(path) ?? '').split('|').map((x) => x.trim());
    if (f.length < 3) return f[0];
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return f[0];
    return m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? f[1] : f[2];
  };

  /** «12 лет 3 месяца» / «12 жыл 3 ай»; месяцы опускаются, если их 0. */
  const termText = (years, months) => {
    const y = pluralYears(years);
    return months ? `${y} ${pluralMonths(months)}` : y;
  };

  const locale = computed({
    get: () => state.locale,
    set: (v) => { state.locale = v in DICTS ? v : 'ru'; },
  });

  const dict = computed(() => DICTS[state.locale] || DICTS.ru);

  return { t, tn, tip, pluralYears, pluralMonths, pluralAge, termText, locale, dict };
}
