/**
 * api.js — ЕДИНАЯ ТОЧКА ВХОДА В РАСЧЁТ ГОНС, БЕЗ VUE И БЕЗ ПЕРЕВОДОВ.
 *
 * ⚠️⚠️ Как в Saqtau Senim / Invest: расчёт нужен ДВУМ потребителям — этому
 * калькулятору на сайте и онлайн-заявлению (Java/Jmix через GraalJS), которое
 * исполняет ЭТОТ ЖЕ код из dist-core/gons-core.js. Исходник расчёта один.
 *
 * ⚠️ ЗДЕСЬ НЕЛЬЗЯ: импортировать vue, трогать window/document, звать переводы
 * и форматировать для показа. Сторож — tools/check-core-purity.mjs.
 *
 * ⚠️ ОШИБКИ — КОДАМИ: `{ code: 'minPremium', params: {...} }`, перевод — у потребителя.
 *
 * ⚠️ ДАТЫ. Наружу и внутрь — строки 'YYYY-MM-DD'. «Сегодня» (дата расчёта)
 *    = inputs.today, а без него — текущий день. В ГОНС от даты расчёта зависит
 *    ВСЁ: дробный возраст, срок, даты 31.12, годовщины, дата СОК.
 *
 * Эталон — «Aqyl Keleshek 10_ NBS rfe НБС.xlsm». Совпадение с пересчётом
 * книги проверяется tools/compare-oracle.mjs на сетке случаев.
 */

import { ActuarialEngine } from './actuarial.js';
import { PolicyCalculator } from './calculator.js';
import { termFromPayout, sokDate, sokAllowed, minPremium, buildSchedule, buildPaymentSchedule } from './schedule.js';
import { serialFromISO, isoFromSerial, YEARFRAC0, INT, ROUNDUP, YEAR } from './excel.js';
import { PRODUCT_CONFIG } from '../config/product.js';

export const FREQUENCIES = ['annual', 'semiannual', 'quarterly', 'monthly', 'single'];
export const BENEFIT_CATEGORIES = ['none', 'orphan', 'large_family', 'other_susn'];

let _engine = null;
let _calculator = null;

function getEngine() {
  if (!_engine) {
    _engine = new ActuarialEngine(PRODUCT_CONFIG);
    _calculator = new PolicyCalculator(_engine, PRODUCT_CONFIG);
  }
  return { engine: _engine, calculator: _calculator };
}

/** Настройки продукта — потребителю нужны для подписей и границ полей. */
export function getProductConfig() {
  return PRODUCT_CONFIG;
}

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidISO(s) {
  if (typeof s !== 'string' || !ISO_RE.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1) return false;
  return isoFromSerial(serialFromISO(s)) === s;
}

/** Дата расчёта: inputs.today или текущий день (локальная дата). */
function calcDateISO(inputs) {
  if (inputs && inputs.today) return String(inputs.today).slice(0, 10);
  const now = new Date();
  const p = (v) => String(v).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** Нормализованный вход + производные величины (возраст, срок, СОК). */
function prepare(inputs) {
  const today = calcDateISO(inputs);
  const {
    dob, gender, childDob,
    sok = false,
    benefitCategory = 'none',
    payoutYear, payoutMonth,
    frequency, premium,
    underwritingCoef = PRODUCT_CONFIG.underwritingCoef,
    usdRate,
  } = inputs || {};

  const ctx = {
    today, dob, gender, childDob, sok: !!sok, benefitCategory,
    payoutYear: Number(payoutYear), payoutMonth: Number(payoutMonth),
    frequency, premium: Number(premium), coef: Number(underwritingCoef),
    usdRate: Number(usdRate) > 0 ? Number(usdRate) : null,
  };
  ctx.calcDate = isValidISO(today) ? serialFromISO(today) : null;
  ctx.parentDob = isValidISO(dob) ? serialFromISO(dob) : null;
  ctx.childDobSerial = isValidISO(childDob) ? serialFromISO(childDob) : null;

  if (ctx.calcDate !== null && ctx.parentDob !== null) {
    ctx.x = YEARFRAC0(ctx.parentDob, ctx.calcDate);               // Расчет!C7
  }
  if (ctx.calcDate !== null && ctx.childDobSerial !== null) {
    ctx.childAge = YEARFRAC0(ctx.childDobSerial, ctx.calcDate);   // 'Данные страхователя'!E11
  }
  // Правило заказчика (не из книги): СОК — только детям не старше N лет по году рождения.
  ctx.sokAllowed = sokAllowed(PRODUCT_CONFIG, ctx.calcDate, ctx.childDobSerial);
  if (ctx.calcDate !== null && Number.isInteger(ctx.payoutYear)
      && Number.isInteger(ctx.payoutMonth) && ctx.payoutMonth >= 1 && ctx.payoutMonth <= 12) {
    ctx.term = termFromPayout(ctx.calcDate, ctx.payoutYear, ctx.payoutMonth);
  }
  if (ctx.term && FREQUENCIES.includes(frequency)) {
    ctx.minPremium = minPremium(PRODUCT_CONFIG, {
      sok: ctx.sok, category: benefitCategory, frequency, n: ctx.term.n,
    });
  }
  if (ctx.sok && ctx.childAge !== undefined && ctx.calcDate !== null) {
    ctx.sokDate = sokDate(ctx.calcDate, ctx.childDobSerial, ctx.childAge);
  }
  return ctx;
}

/**
 * Можно ли предлагать СОК — правило заказчика (не из книги):
 * true / false; null — нет даты рождения ребёнка (переключатель СОК не показывать).
 * Нужны только `childDob` и (необязательно) `today`.
 */
export function isSokAvailable(inputs) {
  return prepare(inputs).sokAllowed;
}

/**
 * Проверка входных данных ДО расчёта.
 * @returns {Array<{code: string, params?: object}>} пустой массив — всё в порядке
 */
export function validate(inputs) {
  return validateCtx(prepare(inputs));
}

function validateCtx(ctx) {
  const errors = [];
  const cfg = PRODUCT_CONFIG;

  if (ctx.calcDate === null) errors.push({ code: 'todayInvalid' });

  if (!ctx.dob) errors.push({ code: 'dobRequired' });
  else if (ctx.parentDob === null || (ctx.calcDate !== null && ctx.parentDob > ctx.calcDate)) {
    errors.push({ code: 'dobInvalid' });
  } else if (ctx.x !== undefined && ctx.x < cfg.parentMinAge) {
    errors.push({ code: 'parentMinAge', params: { age: INT(ctx.x), min: cfg.parentMinAge } });
  }

  if (!['male', 'female'].includes(ctx.gender)) errors.push({ code: 'genderRequired' });

  if (!ctx.childDob) errors.push({ code: 'childDobRequired' });
  else if (ctx.childDobSerial === null || (ctx.calcDate !== null && ctx.childDobSerial > ctx.calcDate)) {
    errors.push({ code: 'childDobInvalid' });
  } else if (ctx.childAge !== undefined && ctx.childAge >= cfg.childMaxAgeExclusive) {
    errors.push({ code: 'childMaxAge', params: { age: INT(ctx.childAge), max: cfg.childMaxAgeExclusive } });
  } else if (ctx.childAge !== undefined && cfg.childMinAge > 0 && ctx.childAge < cfg.childMinAge) {
    // USD: «Участники: дети Казахстана в возрасте от 5 до 18 лет» («Информация»!A27).
    errors.push({ code: 'childMinAge', params: { age: INT(ctx.childAge), min: cfg.childMinAge } });
  }

  if (!BENEFIT_CATEGORIES.includes(ctx.benefitCategory)) errors.push({ code: 'categoryInvalid' });
  if (!FREQUENCIES.includes(ctx.frequency)) errors.push({ code: 'frequencyRequired' });

  if (!ctx.term) {
    errors.push({ code: 'payoutRequired' });
  } else if (ctx.term.n === 0) {
    errors.push({
      code: 'termRange',
      params: { min: cfg.minTermYears, max: cfg.maxTermYears, years: ctx.term.termYears, months: ctx.term.termMonths },
    });
  } else if (ctx.x !== undefined && INT(ctx.x + ctx.term.n) >= cfg.limitAge) {
    // N(x), M(x) в книге — до 70 лет; INT(x+n) ≥ 70 → #ЗНАЧ! в интерполяции.
    errors.push({ code: 'exitAgeExceeds', params: { exitAge: INT(ctx.x + ctx.term.n), max: cfg.limitAge } });
  }

  // Правило заказчика: СОК просят для ребёнка старше N лет (по году рождения).
  const sokBlocked = ctx.sok && ctx.sokAllowed === false;
  if (sokBlocked) {
    errors.push({
      code: 'sokNotAllowed',
      params: { minBirthYear: YEAR(ctx.calcDate) - cfg.sokMaxChildAgeByYear, max: cfg.sokMaxChildAgeByYear },
    });
  }

  if (!(ctx.premium > 0)) {
    errors.push({ code: 'premiumRequired' });
  } else if (!sokBlocked && ctx.minPremium > 0 && ctx.premium < ctx.minPremium) {
    // С СОК — 'Данные с расч'!P18 = "ОШИБКА" (книга); без СОК — правило заказчика.
    errors.push({ code: 'minPremium', params: { frequency: ctx.frequency, min: ctx.minPremium, sok: ctx.sok } });
  }

  if (ctx.sok && !sokBlocked && ctx.sokDate === '') {
    // Дыра эталона: ребёнку 6+ лет и дата расчёта в январе–июне → дата СОК "",
    // книга уходит в #ЗНАЧ!. Считать нечего — блокируем.
    errors.push({ code: 'sokDateUndefined', params: { age: INT(ctx.childAge) } });
  }

  if (!(ctx.coef > 0)) errors.push({ code: 'coefInvalid' });
  return errors;
}

/**
 * Полный расчёт полиса.
 * @returns {{ok: boolean, errors: Array<{code, params}>, result: object|null}}
 */
export function calculate(inputs) {
  const ctx = prepare(inputs);
  const errors = validateCtx(ctx);
  if (errors.length > 0) return { ok: false, errors, result: null };

  const cfg = PRODUCT_CONFIG;
  const { calculator } = getEngine();
  const { x, term, frequency, premium, gender, coef, calcDate } = ctx;
  const n = term.n;

  const policy = calculator.compute({ x, n, frequency, gender, premium, coef });

  // СОК ('Данные с расч'!W28:W29)
  const orphan = ctx.benefitCategory === 'orphan';
  const W28 = ctx.sok ? ctx.sokDate : 0;
  const mrp100 = cfg.mrp * cfg.stateBonusCapMrp;                // имя «МРП» = 100 МРП
  const sokUnits = orphan ? cfg.sokMrp.orphan : cfg.sokMrp.standard;
  const sokBase = !ctx.sok ? 0
    : (premium < ctx.minPremium ? (orphan ? mrp100 / 100 * sokUnits : 0) : mrp100 / 100 * sokUnits);
  const W29 = sokBase * Math.pow(1 + cfg.mrpIndexation, INT(YEARFRAC0(calcDate, W28)));

  const stateRate = ctx.benefitCategory === 'none' ? cfg.stateBonusRate.standard : cfg.stateBonusRate.benefit;

  const sch = buildSchedule({
    calcDate, n, frequency, premium,
    sumAssured: policy.sumAssured, months: term.months,
    contractEnd: term.contractEnd, lastAnniversary: term.lastAnniversary,
    reserves: policy.reserves, BP: policy.rates.BP, rate: policy.rate,
    stateRate, sokDateSerial: W28, sokAmount: W29, config: cfg,
  });

  const pay = buildPaymentSchedule({
    calcDate, contractEnd: term.contractEnd, months: term.months,
    frequency, premium, config: cfg,
  });

  // Санитарная проверка: NaN/Infinity в итогах = выход за таблицу.
  const keyNums = [policy.sumAssured, sch.totalPayout, sch.stateContribution, sch.companyContribution];
  if (keyNums.some((v) => !Number.isFinite(v))) {
    return { ok: false, errors: [{ code: 'internal', params: { message: 'non-finite result' } }], result: null };
  }

  const SA = policy.sumAssured;
  const iso = (s) => (typeof s === 'number' ? isoFromSerial(s) : null);

  // 'Данные страхователя'!F36 — «доход на господдержку». Формула в книгах разная:
  //   KZT: F35 − F34 − C16 − I26   (I26 = INT(SUM(премий гос-ва)))
  //   USD: F35 − F34 − F37         (F37 = G23 = премии гос-ва + СОК)
  const incomeOnStateSupport = cfg.summaryCells?.F36 === 'G20-SA-G23'
    ? sch.totalPayout - SA - sch.stateContribution
    : sch.totalPayout - SA - W29 - sch.stateBonusTotalInt;

  // Доллары — только для показа: книга считает всё в тенге, курс 'Данные страхователя'!J9
  // нужен ей лишь для минимального взноса в USD (H26 = ROUNDUP(H25/J9; 0)).
  const rateUsd = ctx.usdRate;
  const toUsd = (kzt) => (rateUsd ? Math.round((kzt / rateUsd) * 100) / 100 : null);

  const schedule = sch.rows
    .filter((row) => row.r === 0 || typeof row.date === 'number')
    .map((row) => ({
      row: row.r,
      date: iso(row.date),
      reserve: row.reserve,
      stateBonusWithIncome: row.stateBonusWithIncome,
      sok: row.sok,
      total: row.total === '' ? null : row.total,
      stateBonusDate: iso(row.stateBonusDate),
      stateBonus: row.stateBonus,
      anniversary: iso(row.anniversary),
      surrender: row.surrender,
      reducedSA: row.reducedSA,
    }));

  const surrenderTable = sch.rows
    .filter((row) => typeof row.anniversary === 'number')
    .map((row) => ({ anniversary: iso(row.anniversary), surrender: row.surrender ?? 0, reducedSA: row.reducedSA }));

  return {
    ok: true,
    errors: [],
    result: {
      calcDate: ctx.today,
      // Застрахованный (родитель) и ребёнок
      age: x,                                   // дробный возраст (YEARFRAC 30/360)
      ageYears: INT(x),
      childAge: ctx.childAge,
      childAgeYears: INT(ctx.childAge),
      gender, frequency,
      paymentsPerYear: cfg.frequencies[frequency].m,
      // Срок
      term: n,
      termYears: term.termYears,
      termMonths: term.termMonths,
      termMonthsTotal: term.months,
      paymentTerm: policy.t,
      contractStart: ctx.today,
      contractEnd: iso(term.contractEnd),
      lastAnniversary: iso(term.lastAnniversary),
      periodEnd: iso(term.periodEnd),
      // Взносы и СС
      premium,
      annualPremium: sch.annualPremium,
      totalPremiums: sch.totalPremiums,
      minPremium: ctx.minPremium,
      minPremiumUsd: rateUsd ? ROUNDUP(ctx.minPremium / rateUsd, 0) : null,   // H26 (книга USD)
      sumAssured: SA,
      interestRate: policy.rate,                                 // Расчет!C2
      gainOverPremiums: SA - sch.totalPremiums,                 // 'Данные страхователя'!F33
      deathPremium: policy.deathPremium,                         // F41
      disabilityPremium: policy.disabilityPremium,               // F43
      // Господдержка
      benefitCategory: ctx.benefitCategory,
      stateBonusRate: stateRate,
      sok: { participates: ctx.sok, available: ctx.sokAllowed, date: iso(W28 === 0 ? null : W28), amount: W29 },
      stateBonusTotal: sch.stateBonusTotal,                      // Q26
      stateBonusTotalInt: sch.stateBonusTotalInt,                // I26
      stateContribution: sch.stateContribution,                  // G23 — «Доплата от государства»
      companyContribution: sch.companyContribution,              // G24 — «Доплата от Компании»
      incomeOnStateSupport,                                      // F36
      totalPayout: sch.totalPayout,                              // G20 — «Расчетная сумма»
      // Таблицы
      schedule,
      surrenderTable,
      payments: pay.payments.map((p) => ({ no: p.no, date: iso(p.date), amount: p.amount })),
      paymentsTotal: pay.total,                                  // 'Приложение 2 График'!C8
      paymentsCheck: Math.abs(pay.total - sch.totalPremiums) < 1e-6,   // 'Данные страхователя'!H31
      // Эквиваленты в долларах (если передан usdRate)
      usdRate: rateUsd,
      usd: rateUsd ? {
        premium: toUsd(premium),
        totalPremiums: toUsd(sch.totalPremiums),
        sumAssured: toUsd(SA),
        totalPayout: toUsd(sch.totalPayout),
        stateContribution: toUsd(sch.stateContribution),
        companyContribution: toUsd(sch.companyContribution),
        sok: toUsd(W29),
      } : null,
      // Тех. величины (для сверки и отладки)
      actuarial: {
        Ax_n: policy.rates.Axn, ax_n: policy.rates.axn, ax_t: policy.rates.axt,
        BP: policy.rates.BP, perPaymentRate: policy.perPaymentRate,
        reserveBP: policy.reserveBP, deathShare: policy.deathShare,
        sumAssuredRaw: policy.sumAssuredRaw, X26: sch.X26,
      },
    },
  };
}

/**
 * Обёртка для GraalJS и любого не-JS потребителя: на входе и выходе — СТРОКА JSON.
 */
export function calculateJson(inputsJson) {
  let parsed;
  try {
    parsed = JSON.parse(inputsJson);
  } catch (e) {
    return JSON.stringify({ ok: false, errors: [{ code: 'badInput', params: { message: String(e && e.message) } }], result: null });
  }
  try {
    return JSON.stringify(calculate(parsed));
  } catch (e) {
    return JSON.stringify({ ok: false, errors: [{ code: 'internal', params: { message: String(e && e.message) } }], result: null });
  }
}
