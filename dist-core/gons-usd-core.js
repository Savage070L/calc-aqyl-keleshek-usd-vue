var GonsUsdCore = function(exports) {
  "use strict";
  const TABLE_FIRST_AGE = 18;
  const TABLE_LAST_AGE = 80;
  const GONS_TABLES = {
    deathMale: [
      4780983408362491e-19,
      5687554571883937e-19,
      6780748433162018e-19,
      8044006823496751e-19,
      // 18–21
      9460771574188155e-19,
      0.00110117860136849,
      0.001266699945903026,
      0.0014393662724416169,
      // 22–25
      0.001615902662403457,
      0.0017930341972077382,
      0.0019692065704107783,
      0.002149747924117393,
      // 26–29
      0.002341707012569521,
      0.0025521325900091,
      0.0027880734106780713,
      0.003054167398808018,
      // 30–33
      0.0033454091585891055,
      0.003654382464201145,
      0.003973671089823945,
      0.004295858809637317,
      // 34–37
      0.004614566190678052,
      0.004927560971410858,
      0.005233647683157425,
      0.005531630857239441,
      // 38–41
      0.005820315024978594,
      0.006100147671532836,
      0.006378148097405156,
      0.006662978556934808,
      // 42–45
      0.0069633013044610465,
      0.007287778594323123,
      0.007646015894552858,
      0.008051391527952359,
      // 46–49
      0.008518227031016293,
      0.009060843940239344,
      0.009693563792116184,
      0.010427624559331734,
      // 50–53
      0.011261929959331942,
      0.012192300145753001,
      0.013214555272231102,
      0.014324515492402443,
      // 54–57
      0.015522245794394826,
      0.016824790504302505,
      0.018253438782711344,
      0.01982947979020721,
      // 58–61
      0.021574202687375952,
      0.02349792978747176,
      0.025567116014422075,
      0.027737249444822663,
      // 62–65
      0.02996381815526927,
      0.0320875593672414,
      0.03465470557552111,
      0.037447573646220304,
      // 66–69
      0.040557612765081213,
      0.044076272117846094,
      0.048095000890257214,
      0.05275823810564143,
      // 70–73
      0.05842238213766407,
      0.06549682119757509,
      0.07439094349662445,
      0.08551413724606204,
      // 74–77
      0.09906024799084157,
      0.11436095061073118,
      0.1305323773192029
      // 78–80
    ],
    deathFemale: [
      2936991147359067e-19,
      33654493584727894e-20,
      38370522028269896e-20,
      4309743328996195e-19,
      // 18–21
      47414663855549347e-20,
      5102552333601092e-19,
      5412881384325936e-19,
      5704721061444106e-19,
      // 22–25
      6010338888670227e-19,
      6362002389718924e-19,
      678630222446765e-18,
      7287121597445103e-19,
      // 26–29
      7862666849342812e-19,
      8511144320852298e-19,
      9230760352665086e-19,
      0.0010019543410730689,
      // 30–33
      0.0010874810462030596,
      0.001179370059880429,
      0.001277335291329125,
      0.001381090649773096,
      // 34–37
      0.0014902636577402441,
      0.0016041362909742886,
      0.0017219041385229037,
      0.0018427627894337625,
      // 38–41
      0.0019659078327545383,
      0.0020907590990758953,
      0.0022176333851604514,
      0.0023470717293138186,
      // 42–45
      0.0024796151698416066,
      0.002615804745049422,
      0.002757520679436929,
      0.0029119999422799986,
      // 46–49
      0.0030878186890485534,
      0.0032935530752125153,
      0.0035377792562418095,
      0.0038273477212666207,
      // 50–53
      0.004162206294058185,
      0.004540577132048003,
      0.004960682392667574,
      0.005420744233348398,
      // 54–57
      0.005921326318562267,
      0.006472358340942146,
      0.007086111500161301,
      0.007774856995892993,
      // 58–61
      0.008550866027810479,
      0.009419745669110193,
      0.010360446487081258,
      0.011345254922535963,
      // 62–65
      0.012346457416286599,
      0.013288696745475916,
      0.014392017290810442,
      0.015569233383263216,
      // 66–69
      0.01686399413791956,
      0.018319948669864795,
      0.01998074609418424,
      0.02191099320507319,
      // 70–73
      0.024259127513166827,
      0.027194544208210276,
      0.0308866384799487,
      0.03550480551812722,
      // 74–77
      0.041129045474340514,
      0.04748177834758129,
      0.05419602909869175
      // 78–80
    ],
    disabilityU: [
      8999999999999999e-20,
      8999999999999999e-20,
      8999999999999999e-20,
      8999999999999999e-20,
      // 18–21
      8999999999999999e-20,
      8999999999999999e-20,
      8999999999999999e-20,
      8999999999999999e-20,
      // 22–25
      8999999999999999e-20,
      8999999999999999e-20,
      8999999999999999e-20,
      8999999999999999e-20,
      // 26–29
      12e-5,
      12e-5,
      12e-5,
      12e-5,
      // 30–33
      12e-5,
      12e-5,
      12e-5,
      12e-5,
      // 34–37
      12e-5,
      12e-5,
      40999999999999994e-20,
      40999999999999994e-20,
      // 38–41
      40999999999999994e-20,
      40999999999999994e-20,
      40999999999999994e-20,
      40999999999999994e-20,
      // 42–45
      40999999999999994e-20,
      40999999999999994e-20,
      40999999999999994e-20,
      40999999999999994e-20,
      // 46–49
      147e-5,
      147e-5,
      147e-5,
      147e-5,
      // 50–53
      147e-5,
      0.0017599999999999998,
      0.0017499999999999998,
      0.0017499999999999998,
      // 54–57
      0.0017499999999999998,
      0.0017499999999999998,
      0.0046500000000000005,
      466e-5,
      // 58–61
      466e-5,
      0.0046500000000000005,
      501e-5,
      51e-4
      // 62–65
    ],
    disabilityV: [
      58e-5,
      58e-5,
      58e-5,
      62e-5,
      // 18–21
      67e-5,
      7099999999999999e-19,
      74e-5,
      79e-5,
      // 22–25
      79e-5,
      8299999999999999e-19,
      8299999999999999e-19,
      86e-5,
      // 26–29
      85e-5,
      8699999999999999e-19,
      9e-4,
      92e-5,
      // 30–33
      95e-5,
      99e-5,
      0.0010400000000000001,
      109e-5,
      // 34–37
      115e-5,
      122e-5,
      101e-5,
      0.0010800000000000002,
      // 38–41
      117e-5,
      127e-5,
      0.0013700000000000001,
      149e-5,
      // 42–45
      0.0016200000000000001,
      179e-5,
      199e-5,
      0.0022400000000000002,
      // 46–49
      151e-5,
      192e-5,
      0.0024300000000000003,
      0.0030299999999999997,
      // 50–53
      377e-5,
      434e-5,
      542e-5,
      624e-5,
      // 54–57
      0.007110000000000001,
      0.008039999999999999,
      607e-5,
      0.006999999999999999,
      // 58–61
      793e-5,
      888e-5,
      945e-5,
      936e-5
      // 62–65
    ]
  };
  const PRODUCT_CONFIG = {
    productName: "Aqyl Keleshek USD",
    productTitle: "AQYL KELESHEK USD",
    // крупная надпись в шапке
    productCode: "gons-usd",
    currency: "USD",
    // валюта продукта; расчёт ядра — в тенге, как в книге
    defaultUsdRate: 500,
    // 'Данные страхователя'!J9 «Курс доллара на дату расчета» (пример книги)
    // ─── Актуарные параметры ──────────────────────────────────────────────────
    // ⚠️ Расчет!C2 = HLOOKUP(INT(n); H1:Y2; 2; ЛОЖЬ) — ставка по ЦЕЛОЙ части срока.
    //    'Данные с расч'!R8 = i — та же ставка идёт в инвестдоход на премии гос-ва и СОК.
    //    Значения перенесены ДОСЛОВНО из XML книги (7 и 20 лет — не 0.0289 и 0.035,
    //    а соседние double: так в ячейках).
    interestRate: null,
    interestRateByTerm: {
      3: 0.0215,
      4: 0.0249,
      5: 0.0269,
      6: 0.0281,
      7: 0.028899999999999995,
      8: 0.0295,
      9: 0.0298,
      10: 0.03,
      11: 0.03,
      12: 0.03,
      13: 0.03,
      14: 0.03,
      15: 0.032,
      16: 0.032,
      17: 0.032,
      18: 0.032,
      19: 0.032,
      20: 0.034999999999999996
    },
    limitAge: 80,
    // ⚠️ Расчет!C4 «Предельный возраст» = 80 (у KZT 70): N(x), M(x) до 80
    deathTiming: 2,
    // Расчет!C5: смерть в конце года (px = 2)
    l0: 1e6,
    // l(0) в листах «Комутационные …»
    underwritingCoef: 1,
    // 'Данные страхователя'!F30 — «могут поменять только андеррайтеры»
    // ─── Срок договора ────────────────────────────────────────────────────────
    // Срок = (месяцев от даты расчёта до прогнозной выплаты) / 12;
    // вне [3; 20] книга обнуляет срок ('Данные страхователя'!C20).
    minTermYears: 3,
    maxTermYears: 20,
    // Проверка данных ячейки C19 «Прогнозная выплата, год».
    payoutYearMin: 2027,
    payoutYearMax: 2044,
    // ─── Ограничения по возрасту (НЕ из книги — защита от #ЗНАЧ!) ────────────
    // Книга не проверяет возраст, но: q(x) задана с 18 лет, а N(x), M(x) — до
    // 80, и при INT(x+n) ≥ 80 интерполяция падает в #ЗНАЧ!. Поэтому:
    //   • родитель — не младше 18 лет на дату расчёта;
    //   • INT(x + n) < 80;
    //   • ребёнку меньше 18 лет.
    // ⚠️ «Информация»!A27 пишет «дети от 5 до 18 лет», но собственный пример книги —
    //    ребёнок 3 лет (C11 = 09.05.2023), и книга его считает. Нижняя граница
    //    НЕ включена до ответа актуариев; включить — поставить childMinAge: 5.
    parentMinAge: 18,
    childMinAge: 0,
    childMaxAgeExclusive: 18,
    // ─── Итоговые ячейки, которые в книгах KZT и USD считаются по-разному ────
    //   I26: 'INT' = INT(SUM(I29:I79))  |  'SUM' = SUM(I28:I79)
    //   F36: 'G20-SA-SOK-I26' = F35−F34−C16−I26  |  'G20-SA-G23' = F35−F34−F37
    // ⚠️ книга USD. Формулы F36 KZT и USD при I26 без INT математически равны
    //    (G23 = ΣПГ + СОК) — ключ F36 оставлен ради порядка операций книги.
    summaryCells: { I26: "SUM", F36: "G20-SA-G23" },
    // ─── Государственная поддержка ────────────────────────────────────────────
    stateBonusRate: {
      standard: 0.05,
      // 'Данные с расч'!R10 — категория «Нет»
      benefit: 0.07
      // 'Данные с расч'!R9  — любая льготная категория
    },
    mrp: 4325,
    // 'Данные с расч'!R6, МРП 2026 года (Q6). ⚠️ Обновлять ежегодно!
    mrpYear: 2026,
    mrpIndexation: 0.1,
    // 'Данные с расч'!R4 «Индексация МРП» (прогноз)
    stateBonusCapMrp: 100,
    // Расчет!B14: потолок премии государства = 100 МРП × 1,1^k
    sokMrp: {
      // СОК: 'Данные с расч'!W29
      standard: 60,
      orphan: 120
      // дети-сироты и оставшиеся без попечения родителей
    },
    // ─── Льготные категории ('Данные страхователя'!AB1:AB4) ──────────────────
    // Ключ → подпись в книге. Ставка премии государства: none → 5 %, иначе 7 %.
    benefitCategories: {
      orphan: "Дети - сироты и дети оставшиеся без попечения родителей",
      large_family: "Дети из многодетных семей",
      other_susn: "Другие дети СУСН",
      none: "Нет"
    },
    // ─── Периодичность взносов ───────────────────────────────────────────────
    //   m          — платежей в год (Расчет!B21:B25)
    //   stepMonths — шаг графика платежей ('Приложение 2 График'!E2)
    //   adj        — (m−1)/(2m) для äx:t^(m) (Расчет!J32/L32/M32, K44)
    frequencies: {
      annual: { m: 1, stepMonths: 12, adj: 0, label: "раз в год" },
      semiannual: { m: 2, stepMonths: 6, adj: 1 / 4, label: "раз в полгода" },
      quarterly: { m: 4, stepMonths: 3, adj: 3 / 8, label: "раз в квартал" },
      monthly: { m: 12, stepMonths: 1, adj: 11 / 24, label: "раз в месяц" },
      single: { m: 1, stepMonths: 0, adj: 0, label: "единовременно" }
    },
    // ─── Минимальный взнос ('Данные страхователя'!AB7:AG10) ──────────────────
    // ⚠️ В книге USD таблица та же, В ТЕНГЕ; в долларах она только показывается:
    //    H26 = ROUNDUP(H25 / курс; 0), AH/AI = тенге / курс. Сравнивается взнос с H25 (₸).
    // ⚠️ Действует ТОЛЬКО при участии в СОК (H25 = 0, если «Участие в СОК» = Нет),
    //    для сирот минимума нет (их нет в таблице → IFERROR → 0).
    //    single = годовой минимум × срок (AG8 = ROUND(AC8 × C20; 0)).
    minPremium: {
      large_family: { annual: 114e3, semiannual: 57e3, quarterly: 29e3, monthly: 1e4 },
      other_susn: { annual: 114e3, semiannual: 57e3, quarterly: 29e3, monthly: 1e4 },
      none: { annual: 228e3, semiannual: 114e3, quarterly: 57e3, monthly: 19e3 }
    }
  };
  function daysFromCivil(y, m, d) {
    y -= m <= 2 ? 1 : 0;
    const era = Math.floor(y / 400);
    const yoe = y - era * 400;
    const mp = (m + 9) % 12;
    const doy = Math.floor((153 * mp + 2) / 5) + d - 1;
    const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  }
  function civilFromDays(z) {
    z += 719468;
    const era = Math.floor(z / 146097);
    const doe = z - era * 146097;
    const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    const y = yoe + era * 400;
    const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    const mp = Math.floor((5 * doy + 2) / 153);
    const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
    const m = mp < 10 ? mp + 3 : mp - 9;
    return { y: y + (m <= 2 ? 1 : 0), m, d };
  }
  const SERIAL_1970 = 25569;
  function serialFromYMD(y, m, d) {
    return daysFromCivil(y, m, d) + SERIAL_1970;
  }
  function ymd(serial) {
    return civilFromDays(serial - SERIAL_1970);
  }
  function serialFromISO(iso) {
    const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
    return serialFromYMD(y, m, d);
  }
  function isoFromSerial(serial) {
    if (serial === null || serial === void 0 || serial === "") return null;
    const { y, m, d } = ymd(serial);
    return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
  function isLeapYear(y) {
    return y % 4 === 0 && y % 100 !== 0 || y % 400 === 0;
  }
  function daysInMonth(y, m) {
    return [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  }
  const YEAR = (s) => ymd(s).y;
  const MONTH = (s) => ymd(s).m;
  const DAY = (s) => ymd(s).d;
  function DATE(y, m, d) {
    const m0 = m - 1;
    const yy = y + Math.floor(m0 / 12);
    const mm = (m0 % 12 + 12) % 12 + 1;
    return serialFromYMD(yy, mm, 1) + (d - 1);
  }
  function EDATE(start, months) {
    const k = Math.trunc(months);
    const { y, m, d } = ymd(start);
    const m0 = m - 1 + k;
    const yy = y + Math.floor(m0 / 12);
    const mm = (m0 % 12 + 12) % 12 + 1;
    return serialFromYMD(yy, mm, Math.min(d, daysInMonth(yy, mm)));
  }
  function EOMONTH(start, months) {
    const k = Math.trunc(months);
    const { y, m } = ymd(start);
    const m0 = m - 1 + k;
    const yy = y + Math.floor(m0 / 12);
    const mm = (m0 % 12 + 12) % 12 + 1;
    return serialFromYMD(yy, mm, daysInMonth(yy, mm));
  }
  function DATEDIF_M(start, end) {
    if (start > end) return null;
    const a = ymd(start), b = ymd(end);
    let months = (b.y - a.y) * 12 + (b.m - a.m);
    if (b.d < a.d) months -= 1;
    return months;
  }
  function YEARFRAC0(start, end) {
    let s = start, e = end;
    if (s > e) {
      const tmp = s;
      s = e;
      e = tmp;
    }
    const a = ymd(s), b = ymd(e);
    let d1 = a.d, d2 = b.d;
    const lastFeb1 = a.m === 2 && a.d === daysInMonth(a.y, 2);
    const lastFeb2 = b.m === 2 && b.d === daysInMonth(b.y, 2);
    if (d1 === 31 && d2 === 31) {
      d1 = 30;
      d2 = 30;
    } else if (d1 === 31) {
      d1 = 30;
    } else if (d1 === 30 && d2 === 31) {
      d2 = 30;
    } else if (lastFeb1 && lastFeb2) {
      d1 = 30;
      d2 = 30;
    } else if (lastFeb1) {
      d1 = 30;
    }
    const days = (b.y - a.y) * 360 + (b.m - a.m) * 30 + (d2 - d1);
    return days / 360;
  }
  function snap15(v) {
    return v === 0 ? 0 : Number(v.toPrecision(15));
  }
  function ROUND(x, d = 0) {
    if (!Number.isFinite(x)) return x;
    const f = Math.pow(10, d);
    const y = snap15(Math.abs(x) * f);
    const r = Math.floor(y + 0.5) / f;
    return x < 0 ? -r : r;
  }
  function ROUNDUP(x, d = 0) {
    if (!Number.isFinite(x)) return x;
    const f = Math.pow(10, d);
    const r = Math.ceil(snap15(Math.abs(x) * f)) / f;
    return x < 0 ? -r : r;
  }
  function ROUNDDOWN(x, d = 0) {
    if (!Number.isFinite(x)) return x;
    const f = Math.pow(10, d);
    const r = Math.floor(snap15(Math.abs(x) * f)) / f;
    return x < 0 ? -r : r;
  }
  const INT = (x) => Math.floor(x);
  const MAX_AGE = 100;
  function disabilityRate(age) {
    const u = GONS_TABLES.disabilityU, v = GONS_TABLES.disabilityV;
    const idx = Math.min(age, TABLE_FIRST_AGE + u.length - 1) - TABLE_FIRST_AGE;
    return u[idx] + v[idx];
  }
  function deathRate(age, gender) {
    const arr = gender === "male" ? GONS_TABLES.deathMale : GONS_TABLES.deathFemale;
    return arr[age - TABLE_FIRST_AGE];
  }
  function qx(kind, gender, age, coef = 1) {
    if (age < TABLE_FIRST_AGE || age > TABLE_LAST_AGE) return 0;
    const qd = deathRate(age, gender);
    if (kind === "death") return qd * coef;
    return disabilityRate(age) * coef + qd * coef;
  }
  class CommutationTable {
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
      const v = 1 / (1 + i);
      const n = MAX_AGE + 1;
      const l = new Array(n);
      l[0] = config.l0;
      for (let x = 1; x < n; x++) l[x] = l[x - 1] * (1 - qx(kind, gender, x - 1, coef));
      const D = l.map((lx, x) => lx * Math.pow(v, x));
      const N = new Array(n).fill(null);
      const C = new Array(n).fill(null);
      const M = new Array(n).fill(null);
      for (let x = 0; x <= W; x++) {
        C[x] = config.deathTiming === 2 ? (l[x] - l[x + 1]) * Math.pow(v, x + 1) : (l[x] - l[x + 1]) * Math.pow(v, x + 1) * Math.sqrt(1 + i);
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
      if (f1 === null || f1 === void 0 || f2 === null || f2 === void 0) return NaN;
      return f1 * (1 - x - a + i1) + f2 * (x + a - i1);
    }
  }
  class ActuarialEngine {
    constructor(config = PRODUCT_CONFIG) {
      this.config = config;
      this._tables = /* @__PURE__ */ new Map();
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
  function interestRateFor(config, n) {
    if (config.interestRateByTerm) {
      const r = config.interestRateByTerm[INT(n)];
      return r === void 0 ? NaN : r;
    }
    return config.interestRate;
  }
  const RESERVE_ROWS = 51;
  class PolicyCalculator {
    constructor(engine, config = PRODUCT_CONFIG) {
      this.engine = engine;
      this.config = config;
    }
    /** Блок «Расчет» E30:N45 по таблице выбытия tab. */
    _rates(tab, x, n, t) {
      const Dx = tab.at("D", x, 0);
      const Dxn = tab.at("D", x, n);
      const Nx = tab.at("N", x, 0);
      const Nxn = tab.at("N", x, n);
      const Nxt = tab.at("N", x, t);
      const Mx = tab.at("M", x, 0);
      const Mxn = tab.at("M", x, n);
      const Axn = (Mx - Mxn + Dxn) / Dx;
      const axn = (Nx - Nxn) / Dx;
      const axt = (Nx - Nxt) / Dx;
      const axtM = {
        annual: axt,
        monthly: axt - 11 / 24 * (1 - Dxn / Dx),
        // J32
        quarterly: axt - 3 / 8 * (1 - Dxn / Dx),
        // L32
        semiannual: axt - 1 / 4 * (1 - Dxn / Dx),
        // M32
        single: 1
        // N32
      };
      const BP = {
        annual: Axn / axtM.annual,
        // I36
        monthly: Axn / axtM.monthly,
        // J36
        quarterly: Axn / axtM.quarterly,
        // L36
        semiannual: Axn / axtM.semiannual,
        // M36
        single: Axn / axtM.single
        // N36
      };
      return { Dx, Dxn, Nx, Nxn, Nxt, Mx, Mxn, Axn, axn, axt, axtM, BP };
    }
    /** Ставка на один платёж (Расчет!B18). */
    perPaymentRate(BP, frequency) {
      switch (frequency) {
        case "monthly":
          return BP.monthly / 12;
        case "quarterly":
          return BP.quarterly / 4;
        case "semiannual":
          return BP.semiannual / 2;
        default:
          return BP.annual;
      }
    }
    /**
     * Полный «лист Расчет».
     * @param {object} p  { x, n, frequency, gender, premium, coef }
     */
    compute(p) {
      const { x, n, frequency, gender, premium, coef = 1 } = p;
      const single = frequency === "single";
      const t = single ? 1 : n;
      const rate = interestRateFor(this.config, n);
      const total = this.engine.table("total", gender, coef, rate);
      const death = this.engine.table("death", gender, coef, rate);
      const R = this._rates(total, x, n, t);
      const RD = this._rates(death, x, n, t);
      const B18 = this.perPaymentRate(R.BP, frequency);
      const sumAssuredRaw = premium / B18;
      const sumAssured = ROUND(sumAssuredRaw, 0);
      const deathShare = RD.BP[frequency] / R.BP[frequency];
      const deathPremium = premium * deathShare;
      const disabilityPremium = premium - deathPremium;
      const N45 = R.BP[frequency];
      const K44 = { monthly: 11 / 24, quarterly: 3 / 8, semiannual: 1 / 4 }[frequency] ?? 0;
      const I36 = R.BP.annual;
      const reserves = [];
      for (let k = 0; k < RESERVE_ROWS; k++) {
        if (k > n) {
          reserves.push({
            k,
            D: 0,
            N: 0,
            M: 0,
            Ax: 0,
            ax: 0,
            axt: 0,
            axtM: 0,
            reserveRate: 0,
            reducedRate: 0,
            afterPremiumRate: 0
          });
          continue;
        }
        const E = total.at("D", x, k);
        const F = total.at("N", x, k);
        const G = total.at("M", x, k);
        const H = (G - R.Mxn + R.Dxn) / E;
        const I = (F - R.Nxn) / E;
        const J = k >= 1 && single ? 0 : (F - R.Nxt) / E;
        const K = J === 0 ? 0 : J - K44 * (1 - R.Dxn / E);
        const Nres = H - N45 * K;
        const Mred = H === 0 ? 0 : Nres / H;
        const O = H - I36 * J + (J === 0 ? 0 : I36);
        reserves.push({
          k,
          D: E,
          N: F,
          M: G,
          Ax: H,
          ax: I,
          axt: J,
          axtM: K,
          reserveRate: Nres,
          reducedRate: Mred,
          afterPremiumRate: O
        });
      }
      return {
        x,
        n,
        t,
        frequency,
        gender,
        premium,
        rate,
        rates: R,
        ratesDeath: RD,
        perPaymentRate: B18,
        sumAssuredRaw,
        sumAssured,
        deathShare,
        deathPremium,
        disabilityPremium,
        reserveBP: N45,
        K44,
        reserves
      };
    }
  }
  const BLANK = "";
  const SCHEDULE_ROWS = 52;
  const Q_LAST_ROW = 27;
  const Q26_LAST_ROW = 41;
  const H_LAST_ROW = 29;
  const PAYMENT_ROWS = 318;
  const isBlank = (v) => v === BLANK || v === null || v === void 0;
  function termFromPayout(calcDate, payoutYear, payoutMonth) {
    const contractEnd = DATE(payoutYear, payoutMonth, DAY(calcDate));
    const months = (YEAR(contractEnd) - YEAR(calcDate)) * 12 + (MONTH(contractEnd) - MONTH(calcDate));
    const years = months / 12;
    const termYears = ROUNDDOWN(months / 12, 0);
    const termMonths = months - termYears * 12;
    const n = years < PRODUCT_CONFIG.minTermYears || years > PRODUCT_CONFIG.maxTermYears ? 0 : years;
    const lastAnniversary = DATE(YEAR(calcDate) + termYears, MONTH(calcDate), DAY(calcDate));
    const periodEnd = DAY(calcDate) === 1 ? DATE(payoutYear, payoutMonth - 1, DAY(calcDate - 1)) : DATE(payoutYear, payoutMonth, DAY(calcDate - 1));
    return { contractEnd, months, years, n, termYears, termMonths, lastAnniversary, periodEnd };
  }
  function sokDate(calcDate, childDob, childAge) {
    const y = YEAR(calcDate);
    if (childAge >= 5) {
      if (calcDate < DATE(y, 7, 1)) {
        if (INT(childAge) === 5) {
          return childDob >= DATE(y - 5, 1, 1) && childDob < DATE(y - 5, 7, 1) ? DATE(y, 9, 1) : DATE(y + 1, 3, 1);
        }
        return BLANK;
      }
      return DATE(y + 1, 3, 1);
    }
    const fifth = DATE(YEAR(childDob) + 5, MONTH(childDob), DAY(childDob));
    return MONTH(fifth) < 7 ? DATE(YEAR(fifth), 9, 1) : DATE(YEAR(fifth) + 1, 3, 1);
  }
  function sokAllowed(config, calcDate, childDob) {
    const maxAge = config.sokMaxChildAgeByYear;
    if (maxAge === void 0 || maxAge === null) return true;
    if (typeof calcDate !== "number" || typeof childDob !== "number") return null;
    return YEAR(calcDate) - YEAR(childDob) <= maxAge;
  }
  function minPremium(config, { sok, category, frequency, n }) {
    var _a;
    if (!sok) return ((_a = config.minPremiumNoSok) == null ? void 0 : _a[frequency]) ?? 0;
    const row = config.minPremium[category];
    if (!row) return 0;
    if (frequency === "single") return ROUND(row.annual * n, 0);
    return row[frequency] ?? 0;
  }
  function buildSchedule(p) {
    var _a;
    const {
      calcDate,
      n,
      frequency,
      premium,
      sumAssured: SA,
      contractEnd: M21,
      lastAnniversary: N21,
      reserves,
      BP,
      rate,
      stateRate,
      sokDateSerial: W28,
      sokAmount: W29,
      config = PRODUCT_CONFIG
    } = p;
    const i = rate ?? config.interestRate;
    const capBase = config.mrp * config.stateBonusCapMrp;
    const mrpIdx = config.mrpIndexation;
    const fq = config.frequencies[frequency];
    const endOfYear0 = DATE(YEAR(calcDate), 12, 31);
    const termEnd = EDATE(calcDate, n * 12);
    const U26 = YEARFRAC0(calcDate, endOfYear0);
    const X26 = ROUNDUP(
      frequency === "monthly" ? U26 * 12 : frequency === "quarterly" ? U26 * 12 / 3 : frequency === "semiannual" ? U26 * 12 / 6 : frequency === "annual" ? U26 * 12 / 12 : 0,
      0
    );
    const reserveRate = (r) => r < reserves.length ? reserves[r].reserveRate : 0;
    const reducedRate = (r) => r < reserves.length ? reserves[r].reducedRate : 0;
    const A = [], B = [], H = [], K = [];
    const S = [], T = [], U = [], C = [], Q = [], D = [], E = [], V = [], F = [], L = [], Mred = [];
    A[0] = YEAR(calcDate);
    B[0] = endOfYear0;
    H[0] = BLANK;
    K[0] = calcDate;
    for (let r = 1; r < SCHEDULE_ROWS; r++) {
      A[r] = r;
      if (r <= H_LAST_ROW) {
        if (!isBlank(B[r - 1])) {
          const nextYearEnd = EDATE(B[r - 1], 12);
          H[r] = termEnd >= nextYearEnd ? nextYearEnd : BLANK;
        } else {
          H[r] = BLANK;
        }
      } else {
        H[r] = BLANK;
      }
      if (K[r - 1] === M21 || isBlank(K[r - 1])) {
        K[r] = BLANK;
      } else if (EDATE(calcDate, A[r - 1] * 12) < M21 && EDATE(calcDate, A[r] * 12) > M21) {
        K[r] = M21;
      } else {
        K[r] = EDATE(K[r - 1], 12);
      }
      if (isBlank(H[r]) && isBlank(K[r])) B[r] = BLANK;
      else if (isBlank(H[r])) B[r] = K[r];
      else if (isBlank(K[r])) B[r] = H[r];
      else B[r] = Math.max(H[r], K[r]);
    }
    for (let r = 0; r < SCHEDULE_ROWS; r++) {
      const Y = B[r];
      const Nr = reserveRate(r);
      S[r] = Y === M21 ? 1 : Nr;
      let Tr;
      if (Y === N21) Tr = S[r];
      else if (r > n) Tr = 0;
      else if (r === n) Tr = 1;
      else if (frequency === "monthly") Tr = Nr + BP.monthly / 12 * X26;
      else if (frequency === "quarterly") Tr = Nr + BP.quarterly / 4 * X26;
      else if (frequency === "semiannual") Tr = Nr + BP.semiannual / 2 * X26;
      else if (frequency === "annual") Tr = Nr + BP.annual;
      else Tr = Nr;
      T[r] = Tr;
      U[r] = ROUND(Tr * SA, 0);
      C[r] = B[r] === M21 ? SA : U[r];
    }
    const sokOk = !isBlank(W28) && Number.isFinite(W29);
    const yearW28 = sokOk ? YEAR(W28) : null;
    V[0] = sokOk ? (yearW28 === YEAR(B[0]) ? 1 : 0) * W29 : NaN;
    E[0] = sokOk ? ROUND(V[0] * Math.pow(1 + i, YEARFRAC0(W28, B[0])), 0) : NaN;
    let sumQ = 0;
    for (let r = 1; r < SCHEDULE_ROWS; r++) {
      V[r] = sokOk && !isBlank(B[r]) ? (yearW28 === YEAR(B[r]) ? 1 : 0) * W29 : 0;
      if (!sokOk) {
        E[r] = NaN;
      } else if (r === 1) {
        E[r] = ROUND(E[0] === 0 ? V[1] * Math.pow(1 + i, YEARFRAC0(W28, B[1])) : E[0] * Math.pow(1 + i, YEARFRAC0(B[0], B[1])), 0);
      } else if (isBlank(B[r])) {
        E[r] = 0;
      } else {
        E[r] = ROUND(E[r - 1] === 0 ? V[r] * Math.pow(1 + i, YEARFRAC0(W28, B[r])) : E[r - 1] * Math.pow(1 + i, YEARFRAC0(B[r - 1], B[r])), 0);
      }
      if (r === 1) {
        D[r] = 0;
      } else if (C[r] === 0) {
        D[r] = 0;
      } else {
        const from = DAY(B[r - 1]) === 31 ? B[r - 1] : B[r - 2];
        D[r] = ROUND(sumQ * Math.pow(1 + i, YEARFRAC0(from, B[r])), 0);
      }
      const f = C[r] + D[r] + E[r];
      F[r] = Number.isFinite(f) ? f : BLANK;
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
      L[r] = ROUND(S[r] * SA, 0);
      Mred[r] = ROUND(reducedRate(r) * SA, 0);
    }
    Mred[0] = reducedRate(0) * SA;
    let totalPayout = 0;
    let anyF = false;
    for (let r = 1; r < SCHEDULE_ROWS; r++) {
      if (!isBlank(F[r])) {
        totalPayout = anyF ? Math.max(totalPayout, F[r]) : F[r];
        anyF = true;
      }
    }
    if (!anyF) totalPayout = 0;
    let stateBonusTotal = 0;
    for (let r = 1; r <= Q26_LAST_ROW && r < SCHEDULE_ROWS; r++) stateBonusTotal += Q[r];
    let sumI = 0;
    for (let r = 1; r < SCHEDULE_ROWS; r++) sumI += Q[r];
    const stateBonusTotalInt = ((_a = config.summaryCells) == null ? void 0 : _a.I26) === "SUM" ? sumI : INT(sumI);
    const O29 = B[1] > M21 ? 0 : 1;
    const annualPremium = premium * O29 * fq.m;
    const totalPremiums = annualPremium * (frequency === "single" ? 1 : n);
    const stateContribution = stateBonusTotal + (Number.isFinite(W29) ? W29 : NaN);
    const companyContribution = totalPayout - totalPremiums - stateContribution;
    const rows = [];
    for (let r = 0; r < SCHEDULE_ROWS; r++) {
      rows.push({
        r,
        date: B[r],
        // B — дата строки (31.12 / годовщина / окончание)
        reserve: C[r],
        // C — страховой резерв на дату
        stateBonusWithIncome: r === 0 ? null : D[r],
        // D
        sok: E[r],
        // E
        total: r === 0 ? null : F[r],
        // F — расчётная сумма
        stateBonusDate: H[r],
        // H — дата начисления премии государства
        stateBonus: r === 0 ? null : Q[r],
        // I = Q
        anniversary: K[r],
        // K — годовщина договора
        surrender: r === 0 ? null : L[r],
        // L — выкупная на годовщину
        reducedSA: Mred[r],
        // M — уменьшенная СС
        reserveShare: T[r]
        // T — резерв в долях СС
      });
    }
    return {
      rows,
      X26,
      U26,
      endOfYear0,
      totalPayout,
      totalPremiums,
      annualPremium,
      stateBonusTotal,
      stateBonusTotalInt,
      stateContribution,
      companyContribution
    };
  }
  function buildPaymentSchedule({ calcDate, contractEnd, months, frequency, premium, config = PRODUCT_CONFIG }) {
    const step = config.frequencies[frequency].stepMonths;
    const Y = YEAR(contractEnd), Mo = MONTH(contractEnd), Dd = DAY(contractEnd);
    const lastDate = (
      // E1
      frequency === "monthly" ? DATE(Y, Mo - 1, Dd) : frequency === "semiannual" ? DATE(Y, Mo - 6, Dd) : frequency === "quarterly" ? DATE(Y, Mo - 3, Dd) : frequency === "annual" ? DATE(Y - 1, Mo, Dd) : calcDate
    );
    const frac = step > 0 ? months / step - INT(months / step) : NaN;
    const SP = " ";
    const dates = [calcDate];
    for (let j = 1; j < PAYMENT_ROWS; j++) {
      const prev = dates[j - 1];
      if (prev === SP) {
        dates.push(SP);
        continue;
      }
      const dm = DATEDIF_M(prev, lastDate);
      if (dm === null || dm < 1) {
        dates.push(SP);
        continue;
      }
      const day0 = DAY(calcDate);
      let next;
      if (DAY(EDATE(prev, step)) < day0) {
        next = DAY(EOMONTH(prev, step)) > day0 ? DATE(YEAR(prev), MONTH(prev) + 1, day0) : EOMONTH(prev, step);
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
  const FREQUENCIES = ["annual", "semiannual", "quarterly", "monthly", "single"];
  const BENEFIT_CATEGORIES = ["none", "orphan", "large_family", "other_susn"];
  let _engine = null;
  let _calculator = null;
  function getEngine() {
    if (!_engine) {
      _engine = new ActuarialEngine(PRODUCT_CONFIG);
      _calculator = new PolicyCalculator(_engine, PRODUCT_CONFIG);
    }
    return { engine: _engine, calculator: _calculator };
  }
  function getProductConfig() {
    return PRODUCT_CONFIG;
  }
  const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
  function isValidISO(s) {
    if (typeof s !== "string" || !ISO_RE.test(s)) return false;
    const [y, m, d] = s.split("-").map(Number);
    if (m < 1 || m > 12 || d < 1) return false;
    return isoFromSerial(serialFromISO(s)) === s;
  }
  function calcDateISO(inputs) {
    if (inputs && inputs.today) return String(inputs.today).slice(0, 10);
    const now = /* @__PURE__ */ new Date();
    const p = (v) => String(v).padStart(2, "0");
    return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  }
  function prepare(inputs) {
    const today = calcDateISO(inputs);
    const {
      dob,
      gender,
      childDob,
      sok = false,
      benefitCategory = "none",
      payoutYear,
      payoutMonth,
      frequency,
      premium,
      underwritingCoef = PRODUCT_CONFIG.underwritingCoef,
      usdRate
    } = inputs || {};
    const ctx = {
      today,
      dob,
      gender,
      childDob,
      sok: !!sok,
      benefitCategory,
      payoutYear: Number(payoutYear),
      payoutMonth: Number(payoutMonth),
      frequency,
      premium: Number(premium),
      coef: Number(underwritingCoef),
      usdRate: Number(usdRate) > 0 ? Number(usdRate) : null
    };
    ctx.calcDate = isValidISO(today) ? serialFromISO(today) : null;
    ctx.parentDob = isValidISO(dob) ? serialFromISO(dob) : null;
    ctx.childDobSerial = isValidISO(childDob) ? serialFromISO(childDob) : null;
    if (ctx.calcDate !== null && ctx.parentDob !== null) {
      ctx.x = YEARFRAC0(ctx.parentDob, ctx.calcDate);
    }
    if (ctx.calcDate !== null && ctx.childDobSerial !== null) {
      ctx.childAge = YEARFRAC0(ctx.childDobSerial, ctx.calcDate);
    }
    ctx.sokAllowed = sokAllowed(PRODUCT_CONFIG, ctx.calcDate, ctx.childDobSerial);
    if (ctx.calcDate !== null && Number.isInteger(ctx.payoutYear) && Number.isInteger(ctx.payoutMonth) && ctx.payoutMonth >= 1 && ctx.payoutMonth <= 12) {
      ctx.term = termFromPayout(ctx.calcDate, ctx.payoutYear, ctx.payoutMonth);
    }
    if (ctx.term && FREQUENCIES.includes(frequency)) {
      ctx.minPremium = minPremium(PRODUCT_CONFIG, {
        sok: ctx.sok,
        category: benefitCategory,
        frequency,
        n: ctx.term.n
      });
    }
    if (ctx.sok && ctx.childAge !== void 0 && ctx.calcDate !== null) {
      ctx.sokDate = sokDate(ctx.calcDate, ctx.childDobSerial, ctx.childAge);
    }
    return ctx;
  }
  function isSokAvailable(inputs) {
    return prepare(inputs).sokAllowed;
  }
  function validate(inputs) {
    return validateCtx(prepare(inputs));
  }
  function validateCtx(ctx) {
    const errors = [];
    const cfg = PRODUCT_CONFIG;
    if (ctx.calcDate === null) errors.push({ code: "todayInvalid" });
    if (!ctx.dob) errors.push({ code: "dobRequired" });
    else if (ctx.parentDob === null || ctx.calcDate !== null && ctx.parentDob > ctx.calcDate) {
      errors.push({ code: "dobInvalid" });
    } else if (ctx.x !== void 0 && ctx.x < cfg.parentMinAge) {
      errors.push({ code: "parentMinAge", params: { age: INT(ctx.x), min: cfg.parentMinAge } });
    }
    if (!["male", "female"].includes(ctx.gender)) errors.push({ code: "genderRequired" });
    if (!ctx.childDob) errors.push({ code: "childDobRequired" });
    else if (ctx.childDobSerial === null || ctx.calcDate !== null && ctx.childDobSerial > ctx.calcDate) {
      errors.push({ code: "childDobInvalid" });
    } else if (ctx.childAge !== void 0 && ctx.childAge >= cfg.childMaxAgeExclusive) {
      errors.push({ code: "childMaxAge", params: { age: INT(ctx.childAge), max: cfg.childMaxAgeExclusive } });
    } else if (ctx.childAge !== void 0 && cfg.childMinAge > 0 && ctx.childAge < cfg.childMinAge) {
      errors.push({ code: "childMinAge", params: { age: INT(ctx.childAge), min: cfg.childMinAge } });
    }
    if (!BENEFIT_CATEGORIES.includes(ctx.benefitCategory)) errors.push({ code: "categoryInvalid" });
    if (!FREQUENCIES.includes(ctx.frequency)) errors.push({ code: "frequencyRequired" });
    if (!ctx.term) {
      errors.push({ code: "payoutRequired" });
    } else if (ctx.term.n === 0) {
      errors.push({
        code: "termRange",
        params: { min: cfg.minTermYears, max: cfg.maxTermYears, years: ctx.term.termYears, months: ctx.term.termMonths }
      });
    } else if (ctx.x !== void 0 && INT(ctx.x + ctx.term.n) >= cfg.limitAge) {
      errors.push({ code: "exitAgeExceeds", params: { exitAge: INT(ctx.x + ctx.term.n), max: cfg.limitAge } });
    }
    const sokBlocked = ctx.sok && ctx.sokAllowed === false;
    if (sokBlocked) {
      errors.push({
        code: "sokNotAllowed",
        params: { minBirthYear: YEAR(ctx.calcDate) - cfg.sokMaxChildAgeByYear, max: cfg.sokMaxChildAgeByYear }
      });
    }
    if (!(ctx.premium > 0)) {
      errors.push({ code: "premiumRequired" });
    } else if (!sokBlocked && ctx.minPremium > 0 && ctx.premium < ctx.minPremium) {
      errors.push({ code: "minPremium", params: { frequency: ctx.frequency, min: ctx.minPremium, sok: ctx.sok } });
    }
    if (ctx.sok && !sokBlocked && ctx.sokDate === "") {
      errors.push({ code: "sokDateUndefined", params: { age: INT(ctx.childAge) } });
    }
    if (!(ctx.coef > 0)) errors.push({ code: "coefInvalid" });
    return errors;
  }
  function calculate(inputs) {
    var _a;
    const ctx = prepare(inputs);
    const errors = validateCtx(ctx);
    if (errors.length > 0) return { ok: false, errors, result: null };
    const cfg = PRODUCT_CONFIG;
    const { calculator } = getEngine();
    const { x, term, frequency, premium, gender, coef, calcDate } = ctx;
    const n = term.n;
    const policy = calculator.compute({ x, n, frequency, gender, premium, coef });
    const orphan = ctx.benefitCategory === "orphan";
    const W28 = ctx.sok ? ctx.sokDate : 0;
    const mrp100 = cfg.mrp * cfg.stateBonusCapMrp;
    const sokUnits = orphan ? cfg.sokMrp.orphan : cfg.sokMrp.standard;
    const sokBase = !ctx.sok ? 0 : premium < ctx.minPremium ? orphan ? mrp100 / 100 * sokUnits : 0 : mrp100 / 100 * sokUnits;
    const W29 = sokBase * Math.pow(1 + cfg.mrpIndexation, INT(YEARFRAC0(calcDate, W28)));
    const stateRate = ctx.benefitCategory === "none" ? cfg.stateBonusRate.standard : cfg.stateBonusRate.benefit;
    const sch = buildSchedule({
      calcDate,
      n,
      frequency,
      premium,
      sumAssured: policy.sumAssured,
      months: term.months,
      contractEnd: term.contractEnd,
      lastAnniversary: term.lastAnniversary,
      reserves: policy.reserves,
      BP: policy.rates.BP,
      rate: policy.rate,
      stateRate,
      sokDateSerial: W28,
      sokAmount: W29,
      config: cfg
    });
    const pay = buildPaymentSchedule({
      calcDate,
      contractEnd: term.contractEnd,
      months: term.months,
      frequency,
      premium,
      config: cfg
    });
    const keyNums = [policy.sumAssured, sch.totalPayout, sch.stateContribution, sch.companyContribution];
    if (keyNums.some((v) => !Number.isFinite(v))) {
      return { ok: false, errors: [{ code: "internal", params: { message: "non-finite result" } }], result: null };
    }
    const SA = policy.sumAssured;
    const iso = (s) => typeof s === "number" ? isoFromSerial(s) : null;
    const incomeOnStateSupport = ((_a = cfg.summaryCells) == null ? void 0 : _a.F36) === "G20-SA-G23" ? sch.totalPayout - SA - sch.stateContribution : sch.totalPayout - SA - W29 - sch.stateBonusTotalInt;
    const rateUsd = ctx.usdRate;
    const toUsd = (kzt) => rateUsd ? Math.round(kzt / rateUsd * 100) / 100 : null;
    const schedule = sch.rows.filter((row) => row.r === 0 || typeof row.date === "number").map((row) => ({
      row: row.r,
      date: iso(row.date),
      reserve: row.reserve,
      stateBonusWithIncome: row.stateBonusWithIncome,
      sok: row.sok,
      total: row.total === "" ? null : row.total,
      stateBonusDate: iso(row.stateBonusDate),
      stateBonus: row.stateBonus,
      anniversary: iso(row.anniversary),
      surrender: row.surrender,
      reducedSA: row.reducedSA
    }));
    const surrenderTable = sch.rows.filter((row) => typeof row.anniversary === "number").map((row) => ({ anniversary: iso(row.anniversary), surrender: row.surrender ?? 0, reducedSA: row.reducedSA }));
    return {
      ok: true,
      errors: [],
      result: {
        calcDate: ctx.today,
        // Застрахованный (родитель) и ребёнок
        age: x,
        // дробный возраст (YEARFRAC 30/360)
        ageYears: INT(x),
        childAge: ctx.childAge,
        childAgeYears: INT(ctx.childAge),
        gender,
        frequency,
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
        minPremiumUsd: rateUsd ? ROUNDUP(ctx.minPremium / rateUsd, 0) : null,
        // H26 (книга USD)
        sumAssured: SA,
        interestRate: policy.rate,
        // Расчет!C2
        gainOverPremiums: SA - sch.totalPremiums,
        // 'Данные страхователя'!F33
        deathPremium: policy.deathPremium,
        // F41
        disabilityPremium: policy.disabilityPremium,
        // F43
        // Господдержка
        benefitCategory: ctx.benefitCategory,
        stateBonusRate: stateRate,
        sok: { participates: ctx.sok, available: ctx.sokAllowed, date: iso(W28 === 0 ? null : W28), amount: W29 },
        stateBonusTotal: sch.stateBonusTotal,
        // Q26
        stateBonusTotalInt: sch.stateBonusTotalInt,
        // I26
        stateContribution: sch.stateContribution,
        // G23 — «Доплата от государства»
        companyContribution: sch.companyContribution,
        // G24 — «Доплата от Компании»
        incomeOnStateSupport,
        // F36
        totalPayout: sch.totalPayout,
        // G20 — «Расчетная сумма»
        // Таблицы
        schedule,
        surrenderTable,
        payments: pay.payments.map((p) => ({ no: p.no, date: iso(p.date), amount: p.amount })),
        paymentsTotal: pay.total,
        // 'Приложение 2 График'!C8
        paymentsCheck: Math.abs(pay.total - sch.totalPremiums) < 1e-6,
        // 'Данные страхователя'!H31
        // Эквиваленты в долларах (если передан usdRate)
        usdRate: rateUsd,
        usd: rateUsd ? {
          premium: toUsd(premium),
          totalPremiums: toUsd(sch.totalPremiums),
          sumAssured: toUsd(SA),
          totalPayout: toUsd(sch.totalPayout),
          stateContribution: toUsd(sch.stateContribution),
          companyContribution: toUsd(sch.companyContribution),
          sok: toUsd(W29)
        } : null,
        // Тех. величины (для сверки и отладки)
        actuarial: {
          Ax_n: policy.rates.Axn,
          ax_n: policy.rates.axn,
          ax_t: policy.rates.axt,
          BP: policy.rates.BP,
          perPaymentRate: policy.perPaymentRate,
          reserveBP: policy.reserveBP,
          deathShare: policy.deathShare,
          sumAssuredRaw: policy.sumAssuredRaw,
          X26: sch.X26
        }
      }
    };
  }
  function calculateJson(inputsJson) {
    let parsed;
    try {
      parsed = JSON.parse(inputsJson);
    } catch (e) {
      return JSON.stringify({ ok: false, errors: [{ code: "badInput", params: { message: String(e && e.message) } }], result: null });
    }
    try {
      return JSON.stringify(calculate(parsed));
    } catch (e) {
      return JSON.stringify({ ok: false, errors: [{ code: "internal", params: { message: String(e && e.message) } }], result: null });
    }
  }
  exports.BENEFIT_CATEGORIES = BENEFIT_CATEGORIES;
  exports.FREQUENCIES = FREQUENCIES;
  exports.calculate = calculate;
  exports.calculateJson = calculateJson;
  exports.getProductConfig = getProductConfig;
  exports.isSokAvailable = isSokAvailable;
  exports.validate = validate;
  Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
  return exports;
}({});
