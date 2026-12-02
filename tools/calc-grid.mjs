/**
 * Слепок расчёта на сетке случаев — для сверки «до/после» при любой правке
 * (как tools/calc-grid.mjs в Saqtau Senim / Invest).
 * ⚠️ Дата расчёта ЗАФИКСИРОВАНА — иначе возраст и даты графика зависят от дня прогона.
 *
 *   node tools/calc-grid.mjs > /tmp/before.json
 *   …правка…
 *   node tools/calc-grid.mjs > /tmp/after.json && diff /tmp/before.json /tmp/after.json
 *
 * Сверка с САМОЙ КНИГОЙ Excel — отдельно: node tools/compare-oracle.mjs
 */
import { calculate } from '../src/core/api.js';

const TODAYS = ['2026-11-26', '2027-03-31'];
const PARENTS = [['1996-01-15', 'male'], ['1988-02-29', 'female'], ['1979-07-31', 'male']];
const CHILDREN = ['2025-06-01', '2021-02-10', '2014-09-30'];
const PAYOUTS = [[3, 0], [8, 5], [12, 0], [18, 9]];      // [лет вперёд, сдвиг месяцев]
const FREQS = ['annual', 'semiannual', 'quarterly', 'monthly', 'single'];
const CATS = ['none', 'large_family', 'orphan'];
const PREMIUM = { annual: 600_000, semiannual: 300_000, quarterly: 150_000, monthly: 50_000, single: 5_000_000 };

const out = [];
let i = 0;
for (const today of TODAYS) for (const [dob, gender] of PARENTS) for (const childDob of CHILDREN)
  for (const [yy, mm] of PAYOUTS) for (const frequency of FREQS) {
    const [ty, tm] = today.split('-').map(Number);
    const total = (tm - 1) + mm;
    const payoutYear = ty + yy + Math.floor(total / 12);
    const payoutMonth = (total % 12) + 1;
    const benefitCategory = CATS[i % CATS.length];
    const sok = i % 4 !== 3;
    i++;
    const r = calculate({ today, dob, gender, childDob, sok, benefitCategory, payoutYear, payoutMonth, frequency, premium: PREMIUM[frequency] });
    out.push({
      id: i, errors: r.errors.map((e) => e.code),
      res: r.result && {
        sumAssured: r.result.sumAssured, totalPayout: r.result.totalPayout,
        stateContribution: r.result.stateContribution, companyContribution: r.result.companyContribution,
        sok: r.result.sok, term: r.result.term, deathPremium: r.result.deathPremium,
        schedule: r.result.schedule.map((s) => [s.date, s.reserve, s.stateBonusWithIncome, s.sok, s.total, s.stateBonus, s.anniversary, s.surrender, s.reducedSA]),
        payments: r.result.payments.length, paymentsTotal: r.result.paymentsTotal,
      },
    });
  }
console.log(JSON.stringify(out, null, 1));
