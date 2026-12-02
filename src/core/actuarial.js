/**
 * Актуарное ядро — ГОНС «Aqyl Keleshek»
 *
 * Повторяет скрытые листы книги «Комутационные общ» и «Комутационные см дож»
 * СТРОКА В СТРОКУ (возраст 0..100, строки 3..103):
 *   l(0) = 1 000 000;  l(x+1) = l(x) × (1 − q(x))
 *   D(x) = l(x) × v^x,                                v = 1/(1+i)
 *   (i — техническая ставка продукта: KZT — 10 %, USD — по сроку, см. interestRateFor)
 *   N(x) = D(x) + N(x+1),  N(W) = D(W)                W = 70 — «предельный возраст»
 *   C(x) = (l(x) − l(x+1)) × v^(x+1)                   смерть в конце года (px = 2)
 *   M(x) = C(x) + M(x+1),  M(W) = C(W)
 *   N(x), M(x) при x > W — пусто (в книге "", любая арифметика с ними — #ЗНАЧ!)
 *
 * Два вида таблиц выбытия:
 *   'total' — «Комутационные общ»:    q = (U+V)·k + X·k  (смерть + инвалидность I–II гр.)
 *   'death' — «Комутационные см дож»: q = X·k            (только смерть)
 *
 * ⚠️ ДРОБНЫЙ ВОЗРАСТ. Книга берёт коммутационные числа не в целом возрасте,
 * а ЛИНЕЙНОЙ ИНТЕРПОЛЯЦИЕЙ между соседними целыми (Расчет!E30 и далее):
 *   f(x+a) = f(INT(x+a)) × (1 − x − a + INT(x+a)) + f(INT(x+1+a)) × (x + a − INT(x+a))
 * Порядок операций в at() — ровно как в формуле Excel, чтобы double совпадал.
 */

import { GONS_TABLES, TABLE_FIRST_AGE, TABLE_LAST_AGE } from '../config/tables.js';
import { PRODUCT_CONFIG } from '../config/product.js';
import { INT } from './excel.js';

const MAX_AGE = 100;

/** Вероятность инвалидности (одна на оба пола), возраст 18+; с 66 лет — как в 65. */
function disabilityRate(age) {
  const u = GONS_TABLES.disabilityU, v = GONS_TABLES.disabilityV;
  const idx = Math.min(age, TABLE_FIRST_AGE + u.length - 1) - TABLE_FIRST_AGE;
  return u[idx] + v[idx];                       // S = U + V («Комутационные_2»!S21)
}

function deathRate(age, gender) {
  const arr = gender === 'male' ? GONS_TABLES.deathMale : GONS_TABLES.deathFemale;
  return arr[age - TABLE_FIRST_AGE];
}

/** q(x) листа «общ» / «см дож» на возраст 0..100. */
export function qx(kind, gender, age, coef = 1) {
  if (age < TABLE_FIRST_AGE || age > TABLE_LAST_AGE) return 0;
  const qd = deathRate(age, gender);
  if (kind === 'death') return qd * coef;       // «см дож»!B = X × коэф_инв
  return disabilityRate(age) * coef + qd * coef; // «Комутационные_2»!B = S×k + X×k
}

export class CommutationTable {
  /**
   * @param {'total'|'death'} kind
   * @param {'male'|'female'} gender
   * @param {number} coef  — коэффициент андеррайтинга (коэф_инв)
   * @param {object} config
   * @param {number} rate  — техническая ставка i (Расчет!C2)
   */
  constructor(kind, gender, coef = 1, config = PRODUCT_CONFIG, rate = config.interestRate) {
    const i = rate;
    const W = config.limitAge;
    const v = 1 / (1 + i);                       // Расчет!C3 = 1/(1+i)
    const n = MAX_AGE + 1;

    const l = new Array(n);
    l[0] = config.l0;
    for (let x = 1; x < n; x++) l[x] = l[x - 1] * (1 - qx(kind, gender, x - 1, coef));

    const D = l.map((lx, x) => lx * Math.pow(v, x));

    // N и M — снизу вверх от W, как в книге (IF(A=W, F, F + H_след)).
    const N = new Array(n).fill(null);
    const C = new Array(n).fill(null);
    const M = new Array(n).fill(null);
    for (let x = 0; x <= W; x++) {
      C[x] = config.deathTiming === 2
        ? (l[x] - l[x + 1]) * Math.pow(v, x + 1)
        : (l[x] - l[x + 1]) * Math.pow(v, x + 1) * Math.sqrt(1 + i);
    }
    N[W] = D[W];
    M[W] = C[W];
    for (let x = W - 1; x >= 0; x--) {
      N[x] = D[x] + N[x + 1];
      M[x] = C[x] + M[x + 1];
    }

    this.kind = kind;
    this.gender = gender;
    this.rate = rate;
    this.l = l;
    this.D = D;
    this.N = N;
    this.C = C;
    this.M = M;
  }

  /**
   * Интерполированное значение столбца ('D' | 'N' | 'M') в возрасте x + a.
   * ⚠️ За пределом таблицы (N, M после 70) — NaN: в книге там #ЗНАЧ!,
   *    до этого не доводит валидация x + n < 70 в api.js.
   */
  at(col, x, a = 0) {
    const arr = this[col];
    const i1 = INT(x + a);
    const i2 = INT(x + 1 + a);
    const f1 = arr[i1], f2 = arr[i2];
    if (f1 === null || f1 === undefined || f2 === null || f2 === undefined) return NaN;
    return f1 * (1 - x - a + i1) + f2 * (x + a - i1);
  }
}

export class ActuarialEngine {
  constructor(config = PRODUCT_CONFIG) {
    this.config = config;
    this._tables = new Map();
  }

  /** Таблица ('total' | 'death') для пола, коэффициента андеррайтинга и ставки — с кэшем. */
  table(kind, gender, coef = 1, rate = this.config.interestRate) {
    const key = `${kind}_${gender}_${coef}_${rate}`;
    if (!this._tables.has(key)) {
      this._tables.set(key, new CommutationTable(kind, gender, coef, this.config, rate));
    }
    return this._tables.get(key);
  }
}
