/**
 * Календарь договора ГОНС — листы «Данные страхователя», «Данные с расч»,
 * «Приложение 1/2». Всё на СЕРИЙНЫХ датах Excel (см. excel.js).
 *
 * ── Срок ('Данные страхователя'!M19:N23, C20) ─────────────────────────────
 *   Окончание договора   M21 = DATE(год выплаты; месяц выплаты; DAY(дата расчёта))
 *   Месяцев              N19 = (YEAR(M21) − YEAR(C3))×12 + (MONTH(M21) − MONTH(C3))
 *   Срок, лет            n = N19/12, вне [3; 20] → 0 (ошибка)
 *   Последняя годовщина  N21 = DATE(YEAR(C3) + ROUNDDOWN(N19/12); MONTH(C3); DAY(C3))
 *
 * ── СОК — стартовый образовательный капитал (C15, 'Данные с расч'!W28:W29) ──
 *   Дата начисления: ребёнку < 5 лет → 1 сентября года 5-летия, если день
 *   рождения в январе–июне, иначе 1 марта следующего; ребёнку ≥ 5 лет — см.
 *   sokDate(). Сумма = 60 МРП (сиротам 120) × 1,1^INT(лет до начисления).
 *   Кому СОК вообще предлагать — правило заказчика sokAllowed() (не из книги).
 *
 * ── График по годам ('Данные с расч'!строки 28..79, r = 0..51) ────────────
 *   Строка 0 — 31.12 года расчёта; дальше 31.12 каждого года, пока не позже
 *   окончания; в конце — годовщина/дата окончания (max из «31.12» и годовщины).
 *   C  резерв на дату строки   = ROUND(T × СС), в дату окончания — СС
 *   Q  премия государства       = min(F × ставка; 100 МРП × 1,1^r) — только 31.12, r ≤ INT(n)
 *   D  премия гос. с доходом    = ROUND(ΣQ_прошлых × 1,1^YEARFRAC(пред. 31.12; дата))
 *   E  СОК с доходом            = ROUND(E_пред × 1,1^YEARFRAC(пред. дата; дата))
 *   F  расчётная сумма          = C + D + E;  итог к выплате = MAX(F)
 *   L  выкупная на годовщину    = ROUND(V_r × СС);  M уменьшенная СС = ROUND(V_r/Ax_r × СС)
 */

import {
  DATE, EDATE, EOMONTH, DATEDIF_M, YEARFRAC0, YEAR, MONTH, DAY,
  ROUND, ROUNDUP, ROUNDDOWN, INT,
} from './excel.js';
import { PRODUCT_CONFIG } from '../config/product.js';

const BLANK = '';            // пустая строка формулы ("") — как в книге
const SCHEDULE_ROWS = 52;    // 'Данные с расч'!28..79
const Q_LAST_ROW = 27;       // Q29:Q55 — премия государства только для r = 1..27
const Q26_LAST_ROW = 41;     // Q26 = SUM(Q29:Q69)
const H_LAST_ROW = 29;       // H29:H57; с B58 формула берёт пустой столбец G
const PAYMENT_ROWS = 318;    // 'Приложение 2 График'!B10:B327

const isBlank = (v) => v === BLANK || v === null || v === undefined;

// ─── Срок и ключевые даты ───────────────────────────────────────────────────

export function termFromPayout(calcDate, payoutYear, payoutMonth) {
  const contractEnd = DATE(payoutYear, payoutMonth, DAY(calcDate));            // M21
  const months = (YEAR(contractEnd) - YEAR(calcDate)) * 12
               + (MONTH(contractEnd) - MONTH(calcDate));                         // N19
  const years = months / 12;
  const termYears = ROUNDDOWN(months / 12, 0);                                   // M18
  const termMonths = months - termYears * 12;                                    // N18
  const n = (years < PRODUCT_CONFIG.minTermYears || years > PRODUCT_CONFIG.maxTermYears) ? 0 : years; // C20
  const lastAnniversary = DATE(YEAR(calcDate) + termYears, MONTH(calcDate), DAY(calcDate)); // N21
  // M22 — «по» в подписи периода: день перед датой расчёта в месяце выплаты.
  const periodEnd = DAY(calcDate) === 1
    ? DATE(payoutYear, payoutMonth - 1, DAY(calcDate - 1))
    : DATE(payoutYear, payoutMonth, DAY(calcDate - 1));
  return { contractEnd, months, years, n, termYears, termMonths, lastAnniversary, periodEnd };
}

// ─── СОК ────────────────────────────────────────────────────────────────────

/**
 * Дата начисления СОК ('Данные страхователя'!C15). BLANK — дата не определена.
 * ⚠️ Дыра эталона: ребёнку 6+ лет при дате расчёта в январе–июне формула
 *    возвращает "" и дальше вся книга уходит в #ЗНАЧ!. Здесь возвращаем BLANK,
 *    а api.js превращает это в ошибку sokDateUndefined.
 */
export function sokDate(calcDate, childDob, childAge) {
  const y = YEAR(calcDate);
  if (childAge >= 5) {
    if (calcDate < DATE(y, 7, 1)) {
      if (INT(childAge) === 5) {
        return (childDob >= DATE(y - 5, 1, 1) && childDob < DATE(y - 5, 7, 1))
          ? DATE(y, 9, 1)
          : DATE(y + 1, 3, 1);
      }
      return BLANK;
    }
    return DATE(y + 1, 3, 1);
  }
  const fifth = DATE(YEAR(childDob) + 5, MONTH(childDob), DAY(childDob));        // Q22
  return MONTH(fifth) < 7 ? DATE(YEAR(fifth), 9, 1) : DATE(YEAR(fifth) + 1, 3, 1);
}

/**
 * Можно ли предлагать СОК — правило заказчика (не из книги, 26.11.2026):
 * Delta = ГОД(Дата договора) − ГОД(Дата рождения ребёнка); Delta ≤ 5 — СОК начисляется,
 * Delta ≥ 6 — нет. Здесь: YEAR(дата расчёта) − YEAR(рождения) ≤ config.sokMaxChildAgeByYear.
 * При 5 в 2026 г. — дети 2021 года рождения и младше.
 * @returns true / false; null — даты ещё нет (поле СОК не показывать).
 *   Ключа в конфиге нет — правила нет: true (как в книге).
 */
export function sokAllowed(config, calcDate, childDob) {
  const maxAge = config.sokMaxChildAgeByYear;
  if (maxAge === undefined || maxAge === null) return true;
  if (typeof calcDate !== 'number' || typeof childDob !== 'number') return null;
  return YEAR(calcDate) - YEAR(childDob) <= maxAge;
}

/**
 * Минимальный взнос. 0 — минимума нет.
 *   С СОК — как в книге ('Данные страхователя'!H25).
 *   Без СОК — правило заказчика (не из книги): config.minPremiumNoSok;
 *   ключа нет (USD, сверка с книгой) — минимума нет, как в книге.
 */
export function minPremium(config, { sok, category, frequency, n }) {
  if (!sok) return config.minPremiumNoSok?.[frequency] ?? 0;
  const row = config.minPremium[category];
  if (!row) return 0;                                   // сироты — нет в таблице → 0
  if (frequency === 'single') return ROUND(row.annual * n, 0);   // AG8 = ROUND(AC8 × C20; 0)
  return row[frequency] ?? 0;
}

// ─── Календарный график ('Данные с расч') ──────────────────────────────────

/**
 * @param {object} p
 *   calcDate, n, frequency, premium, sumAssured, months (N19),
 *   contractEnd (M21), lastAnniversary (N21),
 *   reserves (calculator.compute().reserves), BP (rates.BP), rate (i — Расчет!C2),
 *   stateRate (D26), sokDateSerial (W28: serial | 0), sokAmount (W29),
 *   config
 */
export function buildSchedule(p) {
  const {
    calcDate, n, frequency, premium, sumAssured: SA, months,
    contractEnd: M21, lastAnniversary: N21,
    reserves, BP, rate, stateRate, sokDateSerial: W28, sokAmount: W29,
    config = PRODUCT_CONFIG,
  } = p;
  const i = rate ?? config.interestRate;                 // Расчет!C2 (i) = 'Данные с расч'!R8 = W8
  const capBase = config.mrp * config.stateBonusCapMrp;  // МРП (имя) = Расчет!C14 = 100 МРП
  const mrpIdx = config.mrpIndexation;                   // R4
  const fq = config.frequencies[frequency];

  const endOfYear0 = DATE(YEAR(calcDate), 12, 31);       // B28 = дата_оконч_года
  const termEnd = EDATE(calcDate, n * 12);                // EDATE($C$2; $H$10×12)

  // X26 — сколько взносов внесено с годовщины до 31.12 (по году расчёта).
  const U26 = YEARFRAC0(calcDate, endOfYear0);
  const X26 = ROUNDUP(
    frequency === 'monthly'    ? U26 * 12 :
    frequency === 'quarterly'  ? U26 * 12 / 3 :
    frequency === 'semiannual' ? U26 * 12 / 6 :
    frequency === 'annual'     ? U26 * 12 / 12 : 0, 0);

  const reserveRate = (r) => (r < reserves.length ? reserves[r].reserveRate : 0);   // Расчет!N(47+r)
  const reducedRate = (r) => (r < reserves.length ? reserves[r].reducedRate : 0);   // Расчет!M(47+r)

  const A = [], B = [], H = [], K = [];
  const S = [], T = [], U = [], C = [], Q = [], D = [], E = [], V = [], F = [], L = [], Mred = [];

  // Строка 0 (28)
  A[0] = YEAR(calcDate);
  B[0] = endOfYear0;
  H[0] = BLANK;
  K[0] = calcDate;

  for (let r = 1; r < SCHEDULE_ROWS; r++) {
    A[r] = r;
    // H — следующее 31.12, если оно не позже окончания срока
    if (r <= H_LAST_ROW) {
      if (!isBlank(B[r - 1])) {
        const nextYearEnd = EDATE(B[r - 1], 12);
        H[r] = termEnd >= nextYearEnd ? nextYearEnd : BLANK;
      } else {
        H[r] = BLANK;
      }
    } else {
      H[r] = BLANK;                                    // B58:B79 смотрят в пустой столбец G
    }
    // K — годовщина; если окончание попадает между годовщинами — дата окончания
    if (K[r - 1] === M21 || isBlank(K[r - 1])) {
      K[r] = BLANK;
    } else if (EDATE(calcDate, A[r - 1] * 12) < M21 && EDATE(calcDate, A[r] * 12) > M21) {
      K[r] = M21;
    } else {
      K[r] = EDATE(K[r - 1], 12);
    }
    // B — дата строки = MAX(H; K), пусто — если пусты оба
    if (isBlank(H[r]) && isBlank(K[r])) B[r] = BLANK;
    else if (isBlank(H[r])) B[r] = K[r];
    else if (isBlank(K[r])) B[r] = H[r];
    else B[r] = Math.max(H[r], K[r]);
  }

  // Резервы на дату строки (S, T, U, C) — для всех r = 0..51
  for (let r = 0; r < SCHEDULE_ROWS; r++) {
    const Y = B[r];                                     // Y28 = дата_оконч_года = B28; Y29.. = B
    const Nr = reserveRate(r);
    S[r] = Y === M21 ? 1 : Nr;
    let Tr;
    if (Y === N21) Tr = S[r];
    else if (r > n) Tr = 0;
    else if (r === n) Tr = 1;
    else if (frequency === 'monthly')    Tr = Nr + BP.monthly / 12 * X26;
    else if (frequency === 'quarterly')  Tr = Nr + BP.quarterly / 4 * X26;
    else if (frequency === 'semiannual') Tr = Nr + BP.semiannual / 2 * X26;
    else if (frequency === 'annual')     Tr = Nr + BP.annual;
    else                                 Tr = Nr;    // единовременно
    T[r] = Tr;
    U[r] = ROUND(Tr * SA, 0);
    C[r] = B[r] === M21 ? SA : U[r];
  }

  // СОК, премия государства и расчётная сумма — последовательно по строкам
  const sokOk = !isBlank(W28) && Number.isFinite(W29);
  const yearW28 = sokOk ? YEAR(W28) : null;
  // V28 — без IFERROR; при неопределённой дате СОК вся колонка E — #ЗНАЧ!
  V[0] = sokOk ? (yearW28 === YEAR(B[0]) ? 1 : 0) * W29 : NaN;
  E[0] = sokOk ? ROUND(V[0] * Math.pow(1 + i, YEARFRAC0(W28, B[0])), 0) : NaN;
  let sumQ = 0;

  for (let r = 1; r < SCHEDULE_ROWS; r++) {
    // V — сумма СОК в строке, чей год совпадает с годом начисления (IFERROR → 0)
    V[r] = (sokOk && !isBlank(B[r])) ? (yearW28 === YEAR(B[r]) ? 1 : 0) * W29 : 0;

    // E — СОК с инвестдоходом
    if (!sokOk) {
      E[r] = NaN;
    } else if (r === 1) {
      E[r] = ROUND(E[0] === 0
        ? V[1] * Math.pow(1 + i, YEARFRAC0(W28, B[1]))
        : E[0] * Math.pow(1 + i, YEARFRAC0(B[0], B[1])), 0);
    } else if (isBlank(B[r])) {
      E[r] = 0;
    } else {
      E[r] = ROUND(E[r - 1] === 0
        ? V[r] * Math.pow(1 + i, YEARFRAC0(W28, B[r]))
        : E[r - 1] * Math.pow(1 + i, YEARFRAC0(B[r - 1], B[r])), 0);
    }

    // D — сумма прошлых премий государства с доходом (D30:D79; в D29 формулы нет)
    if (r === 1) {
      D[r] = 0;
    } else if (C[r] === 0) {
      D[r] = 0;
    } else {
      const from = DAY(B[r - 1]) === 31 ? B[r - 1] : B[r - 2];
      D[r] = ROUND(sumQ * Math.pow(1 + i, YEARFRAC0(from, B[r])), 0);
    }

    // F — расчётная сумма (IFERROR → "")
    const f = C[r] + D[r] + E[r];
    F[r] = Number.isFinite(f) ? f : BLANK;

    // Q — премия государства на 31.12 (Q29:Q55), иначе 0
    let q = 0;
    if (r <= Q_LAST_ROW && !isBlank(B[r]) && !isBlank(F[r])) {
      if (A[r] <= INT(n) && DAY(B[r]) === 31) {
        const cap = capBase * Math.pow(1 + mrpIdx, A[r]);
        const base = F[r] * stateRate;
        q = base > cap ? cap : base;
      }
    }
    Q[r] = q;
    sumQ += q;

    // Выкупная и уменьшенная СС на годовщину строки
    L[r] = ROUND(S[r] * SA, 0);
    Mred[r] = ROUND(reducedRate(r) * SA, 0);
  }
  Mred[0] = reducedRate(0) * SA;                       // M28 — без ROUND

  // Итоги ('Данные с расч'!G19:G24, I26, Q26)
  let totalPayout = 0;                                  // G20 = MAX(F29:F79)
  let anyF = false;
  for (let r = 1; r < SCHEDULE_ROWS; r++) {
    if (!isBlank(F[r])) { totalPayout = anyF ? Math.max(totalPayout, F[r]) : F[r]; anyF = true; }
  }
  if (!anyF) totalPayout = 0;
  let stateBonusTotal = 0;                              // Q26 = SUM(Q29:Q69)
  for (let r = 1; r <= Q26_LAST_ROW && r < SCHEDULE_ROWS; r++) stateBonusTotal += Q[r];
  let sumI = 0;                                         // SUM(I29:I79) (I28 пуста)
  for (let r = 1; r < SCHEDULE_ROWS; r++) sumI += Q[r];
  // I26: в книге KZT — INT(SUM(I29:I79)), в книге USD — SUM(I28:I79) без INT.
  const stateBonusTotalInt = config.summaryCells?.I26 === 'SUM' ? sumI : INT(sumI);

  const O29 = B[1] > M21 ? 0 : 1;
  const annualPremium = premium * O29 * fq.m;           // P29
  const totalPremiums = annualPremium * (frequency === 'single' ? 1 : n);  // G22
  const stateContribution = stateBonusTotal + (Number.isFinite(W29) ? W29 : NaN);   // G23
  const companyContribution = totalPayout - totalPremiums - stateContribution;      // G24

  const rows = [];
  for (let r = 0; r < SCHEDULE_ROWS; r++) {
    rows.push({
      r,
      date: B[r],                       // B — дата строки (31.12 / годовщина / окончание)
      reserve: C[r],                    // C — страховой резерв на дату
      stateBonusWithIncome: r === 0 ? null : D[r],   // D
      sok: E[r],                        // E
      total: r === 0 ? null : F[r],     // F — расчётная сумма
      stateBonusDate: H[r],             // H — дата начисления премии государства
      stateBonus: r === 0 ? null : Q[r],             // I = Q
      anniversary: K[r],                // K — годовщина договора
      surrender: r === 0 ? null : L[r], // L — выкупная на годовщину
      reducedSA: Mred[r],               // M — уменьшенная СС
      reserveShare: T[r],               // T — резерв в долях СС
    });
  }

  return {
    rows, X26, U26, endOfYear0,
    totalPayout, totalPremiums, annualPremium,
    stateBonusTotal, stateBonusTotalInt, stateContribution, companyContribution,
  };
}

// ─── График платежей ('Приложение 2 График') ───────────────────────────────

export function buildPaymentSchedule({ calcDate, contractEnd, months, frequency, premium, config = PRODUCT_CONFIG }) {
  const step = config.frequencies[frequency].stepMonths;                         // E2
  const Y = YEAR(contractEnd), Mo = MONTH(contractEnd), Dd = DAY(contractEnd);
  const lastDate =                                                                 // E1
    frequency === 'monthly'    ? DATE(Y, Mo - 1, Dd) :
    frequency === 'semiannual' ? DATE(Y, Mo - 6, Dd) :
    frequency === 'quarterly'  ? DATE(Y, Mo - 3, Dd) :
    frequency === 'annual'     ? DATE(Y - 1, Mo, Dd) : calcDate;
  const frac = step > 0 ? months / step - INT(months / step) : NaN;               // E4

  const SP = ' ';                                         // книга помечает «нет платежа» пробелом
  const dates = [calcDate];
  for (let j = 1; j < PAYMENT_ROWS; j++) {
    const prev = dates[j - 1];
    if (prev === SP) { dates.push(SP); continue; }
    const dm = DATEDIF_M(prev, lastDate);
    if (dm === null || dm < 1) { dates.push(SP); continue; }
    const day0 = DAY(calcDate);
    let next;
    if (DAY(EDATE(prev, step)) < day0) {
      next = DAY(EOMONTH(prev, step)) > day0
        ? DATE(YEAR(prev), MONTH(prev) + 1, day0)
        : EOMONTH(prev, step);
    } else {
      next = DATE(YEAR(prev), MONTH(prev) + step, day0);
    }
    dates.push(next);
  }

  const payments = [];
  let total = 0;
  for (let j = 0; j < dates.length; j++) {
    if (dates[j] === SP) break;
    let amount = premium;
    if (j >= 1) {
      const nextIsBlank = j + 1 >= dates.length ? false : dates[j + 1] === SP;
      if (nextIsBlank) amount = frac === 0 ? premium : premium * frac;
    }
    payments.push({ no: j + 1, date: dates[j], amount });
    total += amount;
  }
  return { payments, total, lastDate, step, frac };
}
