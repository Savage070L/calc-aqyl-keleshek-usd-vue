/**
 * Выгрузка расчёта в CSV для Excel (кнопка «скачать» в шапке).
 * ⚠️ Разделитель «;» и десятичная запятая — так файл сразу открывается в
 *    русскоязычном Excel по колонкам. Суммы — в тенге, как считает книга;
 *    для долларового продукта добавлен курс и итоги в долларах.
 */

const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v))
  ? ''
  : String(Math.round(Number(v) * 100) / 100).replace('.', ','));

const date = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
};

const cell = (v) => {
  const s = String(v ?? '');
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function buildCsv(r, { t, product, usdRate }) {
  const lines = [];
  const row = (...cells) => lines.push(cells.map(cell).join(';'));

  row(product.productTitle, t('csv.calcDate'), date(r.calcDate));
  row(t('results.period'), `${date(r.contractStart)} – ${date(r.periodEnd)}`);
  row(t('results.payment'), num(r.premium), t(`frequency.${r.frequency}`));
  row(t('results.sumAssured'), num(r.sumAssured));
  row(t('results.totalPayout'), num(r.totalPayout));
  row(t('results.yourPremiums'), num(r.totalPremiums));
  row(t('results.stateContribution'), num(r.stateContribution));
  row(t('results.companyContribution'), num(r.companyContribution));
  if (product.currency === 'USD' && usdRate) {
    row(t('results.usdRate'), num(usdRate));
    row(`${t('results.sumAssured')}, USD`, num(r.sumAssured / usdRate));
    row(`${t('results.totalPayout')}, USD`, num(r.totalPayout / usdRate));
  }
  lines.push('');

  row(t('table.scheduleTitle'));
  row(t('table.date'), t('table.reserve'), t('table.stateBonusWithIncome'), t('table.sok'), t('table.total'), t('table.stateBonus'));
  for (const s of r.schedule) {
    row(date(s.date), num(s.reserve), s.row === 0 ? '' : num(s.stateBonusWithIncome), num(s.sok),
        s.row === 0 ? '' : num(s.total), s.row === 0 ? '' : num(s.stateBonus));
  }
  lines.push('');

  row(t('table.surrenderTitle'));
  row(t('table.anniversary'), t('table.surrender'), t('table.reducedSA'));
  for (const s of r.surrenderTable) row(date(s.anniversary), num(s.surrender), num(s.reducedSA));
  lines.push('');

  row(t('table.paymentsTitle'));
  row(t('table.no'), t('table.payDate'), t('table.amount'));
  for (const p of r.payments) row(p.no, date(p.date), num(p.amount));
  row('', t('table.totalRow'), num(r.paymentsTotal));

  return lines.join('\r\n');
}
