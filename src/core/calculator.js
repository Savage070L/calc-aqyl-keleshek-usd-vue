/**
 * Калькулятор полиса — ГОНС «Aqyl Keleshek»  (лист книги «Расчет»)
 *
 * Обозначения книги: x — дробный возраст родителя, n — срок (может быть
 * дробным), t — срок уплаты (n, при единовременном 1). Все D/N/M — из таблицы
 * «смерть + инвалидность» с линейной интерполяцией (см. actuarial.js).
 *
 *   Ax:n  = (M(x) − M(x+n) + D(x+n)) / D(x)                Расчет!I30
 *   äx:n  = (N(x) − N(x+n)) / D(x)                         Расчет!I31
 *   äx:t  = (N(x) − N(x+t)) / D(x)                         Расчет!I32
 *   äx:t^(m) = äx:t − (m−1)/(2m) × (1 − D(x+n)/D(x))        Расчет!J32/L32/M32
 *   BP^(m) = Ax:n / äx:t^(m)    — НЕТТО, без нагрузок       Расчет!I36/J36/L36/M36/N36
 *
 * Страховая сумма — из ВЗНОСА (обратного режима в книге нет):
 *   ставка на один платёж B18 = BP^(m)/m (мес. /12, кв. /4, полуг. /2, год — BP)
 *   СС = ROUND(взнос / B18; 0)                               'Данные с расч'!P18
 *
 * ⚠️ ЕДИНОВРЕМЕННЫЙ ВЗНОС. B18 для «единовременно» берёт C21 = I36 («годовой»
 *    тариф), а не N36. Это НЕ ошибка: при единовременной уплате t = 1, поэтому
 *    I36 = Ax:n / äx:1, а äx:1 = (N(x) − N(x+1))/D(x) = 1 с точностью до
 *    интерполяции, т.е. I36 = N36 = Ax:n до 1e-15. Повторено как в книге —
 *    именно I36, чтобы совпадать побитово.
 *
 * Резервы на годовщину k (Расчет!строки 47+, k = 0..50; при k > n — нули):
 *   Ax:n_k = (M(x+k) − M(x+n) + D(x+n)) / D(x+k)            H
 *   äx:t_k = (N(x+k) − N(x+t)) / D(x+k); при единовр. и k ≥ 1 — 0   J
 *   äx:t^(m)_k = äx:t_k − (m−1)/(2m)·(1 − D(x+n)/D(x+k))     K
 *   V_k   = Ax:n_k − BP^(m) × äx:t^(m)_k   — резерв ДО взноса   N (= выкупная L)
 *   V_k / Ax:n_k                             — уменьшенная СС    M
 */

import { PRODUCT_CONFIG } from '../config/product.js';
import { ROUND, INT } from './excel.js';

/**
 * Техническая ставка i (Расчет!C2).
 *   KZT: константа ('Данные с расч'!R8 = 10 %).
 *   USD: =HLOOKUP(INT(n); H1:Y2; 2; ЛОЖЬ) — по ЦЕЛОЙ части срока, таблица 3..20 лет.
 *        Вне таблицы HLOOKUP даёт #Н/Д → здесь NaN (до этого не доводит проверка срока).
 * Та же ставка — инвестдоход на премии государства и СОК ('Данные с расч'!R8/W8).
 */
export function interestRateFor(config, n) {
  if (config.interestRateByTerm) {
    const r = config.interestRateByTerm[INT(n)];
    return r === undefined ? NaN : r;
  }
  return config.interestRate;
}

const RESERVE_ROWS = 51;   // Расчет!D47:D97 — k = 0..50

export class PolicyCalculator {
  constructor(engine, config = PRODUCT_CONFIG) {
    this.engine = engine;
    this.config = config;
  }

  /** Блок «Расчет» E30:N45 по таблице выбытия tab. */
  _rates(tab, x, n, t) {
    const Dx  = tab.at('D', x, 0);    // E30
    const Dxn = tab.at('D', x, n);    // E34
    const Nx  = tab.at('N', x, 0);    // E36
    const Nxn = tab.at('N', x, n);    // E37
    const Nxt = tab.at('N', x, t);    // E38
    const Mx  = tab.at('M', x, 0);    // E40
    const Mxn = tab.at('M', x, n);    // E41

    const Axn = (Mx - Mxn + Dxn) / Dx;               // I30
    const axn = (Nx - Nxn) / Dx;                     // I31
    const axt = (Nx - Nxt) / Dx;                     // I32
    const axtM = {
      annual:     axt,
      monthly:    axt - 11 / 24 * (1 - Dxn / Dx),    // J32
      quarterly:  axt - 3 / 8 * (1 - Dxn / Dx),      // L32
      semiannual: axt - 1 / 4 * (1 - Dxn / Dx),      // M32
      single:     1,                                 // N32
    };
    const BP = {
      annual:     Axn / axtM.annual,                 // I36
      monthly:    Axn / axtM.monthly,                // J36
      quarterly:  Axn / axtM.quarterly,              // L36
      semiannual: Axn / axtM.semiannual,             // M36
      single:     Axn / axtM.single,                 // N36
    };
    return { Dx, Dxn, Nx, Nxn, Nxt, Mx, Mxn, Axn, axn, axt, axtM, BP };
  }

  /** Ставка на один платёж (Расчет!B18). */
  perPaymentRate(BP, frequency) {
    switch (frequency) {
      case 'monthly':    return BP.monthly / 12;
      case 'quarterly':  return BP.quarterly / 4;
      case 'semiannual': return BP.semiannual / 2;
      default:           return BP.annual;   // «раз в год» и «единовременно» (t = 1 ⇒ I36 = Ax:n)
    }
  }

  /**
   * Полный «лист Расчет».
   * @param {object} p  { x, n, frequency, gender, premium, coef }
   */
  compute(p) {
    const { x, n, frequency, gender, premium, coef = 1 } = p;
    const single = frequency === 'single';
    const t = single ? 1 : n;                         // Расчет!C10

    const rate = interestRateFor(this.config, n);       // Расчет!C2
    const total = this.engine.table('total', gender, coef, rate);
    const death = this.engine.table('death', gender, coef, rate);

    const R = this._rates(total, x, n, t);
    const RD = this._rates(death, x, n, t);           // столбцы F/T..X — «см дож»

    const B18 = this.perPaymentRate(R.BP, frequency);
    const sumAssuredRaw = premium / B18;               // Расчет!E16
    const sumAssured = ROUND(sumAssuredRaw, 0);        // 'Данные с расч'!P18

    // Доля взноса на «смерть + дожитие» (Расчет!D21:D25 = BP_смерть / BP_общ).
    const deathShare = RD.BP[frequency] / R.BP[frequency];
    const deathPremium = premium * deathShare;         // 'Данные страхователя'!F41
    const disabilityPremium = premium - deathPremium;  // F43

    // BP для резервов (Расчет!N45) и (m−1)/(2m) (Расчет!K44; единовр. → ЛОЖЬ = 0)
    const N45 = R.BP[frequency];
    const K44 = { monthly: 11 / 24, quarterly: 3 / 8, semiannual: 1 / 4 }[frequency] ?? 0;
    const I36 = R.BP.annual;

    const reserves = [];
    for (let k = 0; k < RESERVE_ROWS; k++) {
      if (k > n) {
        reserves.push({ k, D: 0, N: 0, M: 0, Ax: 0, ax: 0, axt: 0, axtM: 0,
                        reserveRate: 0, reducedRate: 0, afterPremiumRate: 0 });
        continue;
      }
      const E = total.at('D', x, k);                 // E47
      const F = total.at('N', x, k);                 // F47
      const G = total.at('M', x, k);                 // G47
      const H = (G - R.Mxn + R.Dxn) / E;             // Ax:n_k
      const I = (F - R.Nxn) / E;                     // äx:n_k
      const J = (k >= 1 && single) ? 0 : (F - R.Nxt) / E;   // äx:t_k
      const K = J === 0 ? 0 : J - K44 * (1 - R.Dxn / E);    // äx:t^(m)_k
      const Nres = H - N45 * K;                      // резерв до взноса
      const Mred = H === 0 ? 0 : Nres / H;           // уменьшенная СС, доля
      const O = H - I36 * J + (J === 0 ? 0 : I36);   // резерв после взноса (справочно)
      reserves.push({ k, D: E, N: F, M: G, Ax: H, ax: I, axt: J, axtM: K,
                      reserveRate: Nres, reducedRate: Mred, afterPremiumRate: O });
    }

    return {
      x, n, t, frequency, gender, premium, rate,
      rates: R, ratesDeath: RD,
      perPaymentRate: B18,
      sumAssuredRaw, sumAssured,
      deathShare, deathPremium, disabilityPremium,
      reserveBP: N45, K44,
      reserves,
    };
  }
}
