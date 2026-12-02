/**
 * excel.js — функции Excel, которыми считает книга ГОНС, ТОЧНО в их семантике.
 *
 * ⚠️ ЗАЧЕМ ОТДЕЛЬНЫЙ ФАЙЛ. В ГОНС почти вся логика построена на датах:
 * дробный возраст YEARFRAC, годовщины EDATE, «31 декабря» DATE, полные месяцы
 * DATEDIF. Любая «почти такая же» JS-реализация разъезжается с Excel на
 * краях (31-е числа, конец февраля, переполнение месяца в DATE). Поэтому
 * здесь — побитовые копии поведения Excel, сверенные с пересчётом книги.
 *
 * Даты внутри ядра — СЕРИЙНЫЕ НОМЕРА Excel (целое число дней от 30.12.1899),
 * как в ячейках книги. Наружу ядро отдаёт ISO-строки 'YYYY-MM-DD'.
 * Никакого Date/часовых поясов внутри расчёта — только целая арифметика.
 */

// ─── Календарь (proleptic Gregorian, без часовых поясов) ─────────────────────

// Номер дня от 1970-01-01 по (y, m, d) — алгоритм H. Hinnant «days_from_civil».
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

// Серийный номер Excel 25569 = 1970-01-01.
const SERIAL_1970 = 25569;

export function serialFromYMD(y, m, d) {
  return daysFromCivil(y, m, d) + SERIAL_1970;
}

export function ymd(serial) {
  return civilFromDays(serial - SERIAL_1970);
}

/** 'YYYY-MM-DD' → серийный номер. */
export function serialFromISO(iso) {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return serialFromYMD(y, m, d);
}

/** Серийный номер → 'YYYY-MM-DD'. */
export function isoFromSerial(serial) {
  if (serial === null || serial === undefined || serial === '') return null;
  const { y, m, d } = ymd(serial);
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function isLeapYear(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function daysInMonth(y, m) {
  return [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}

// ─── Функции дат Excel ───────────────────────────────────────────────────────

export const YEAR = (s) => ymd(s).y;
export const MONTH = (s) => ymd(s).m;
export const DAY = (s) => ymd(s).d;

/**
 * DATE(y, m, d) — с ПЕРЕПОЛНЕНИЕМ, как в Excel:
 *   DATE(2038, 2, 31) = 03.03.2038,  DATE(2026, 0, 15) = 15.12.2025,
 *   DATE(2026, 5, 0) = 30.04.2026.
 * ⚠️ В книге так считается дата окончания договора (M21) — с днём из даты
 *    расчёта, поэтому «31-е» число в коротком месяце уезжает в следующий.
 */
export function DATE(y, m, d) {
  const m0 = m - 1;
  const yy = y + Math.floor(m0 / 12);
  const mm = ((m0 % 12) + 12) % 12 + 1;
  return serialFromYMD(yy, mm, 1) + (d - 1);
}

/** EDATE(start, months): тот же день через months месяцев, с упором в конец месяца. */
export function EDATE(start, months) {
  const k = Math.trunc(months);
  const { y, m, d } = ymd(start);
  const m0 = m - 1 + k;
  const yy = y + Math.floor(m0 / 12);
  const mm = ((m0 % 12) + 12) % 12 + 1;
  return serialFromYMD(yy, mm, Math.min(d, daysInMonth(yy, mm)));
}

/** EOMONTH(start, months): последний день месяца через months месяцев. */
export function EOMONTH(start, months) {
  const k = Math.trunc(months);
  const { y, m } = ymd(start);
  const m0 = m - 1 + k;
  const yy = y + Math.floor(m0 / 12);
  const mm = ((m0 % 12) + 12) % 12 + 1;
  return serialFromYMD(yy, mm, daysInMonth(yy, mm));
}

/**
 * DATEDIF(start, end, "m") — число ПОЛНЫХ месяцев.
 * ⚠️ start > end в Excel даёт #ЧИСЛО! — здесь null (книга ловит это IFERROR).
 */
export function DATEDIF_M(start, end) {
  if (start > end) return null;
  const a = ymd(start), b = ymd(end);
  let months = (b.y - a.y) * 12 + (b.m - a.m);
  if (b.d < a.d) months -= 1;
  return months;
}

/**
 * YEARFRAC(start, end, 0) — базис 0, «US (NASD) 30/360», В ТОЧНОСТИ как Excel.
 * Порядок правил — по исследованию D. A. Wheeler (OpenFormula), совпадает
 * с Excel и LibreOffice, в т.ч. для 31-х чисел и конца февраля:
 *   1) d1=31 и d2=31 → оба 30;   2) d1=31 → 30;   3) d1=30 и d2=31 → d2=30;
 *   4) оба — последний день февраля → оба 30;   5) d1 — последний день февраля → 30.
 * Правила ВЗАИМОИСКЛЮЧАЮЩИЕ (else-if): сработало первое — остальные не смотрим.
 */
export function YEARFRAC0(start, end) {
  let s = start, e = end;
  if (s > e) { const tmp = s; s = e; e = tmp; }
  const a = ymd(s), b = ymd(e);
  let d1 = a.d, d2 = b.d;
  const lastFeb1 = a.m === 2 && a.d === daysInMonth(a.y, 2);
  const lastFeb2 = b.m === 2 && b.d === daysInMonth(b.y, 2);
  if (d1 === 31 && d2 === 31) { d1 = 30; d2 = 30; }
  else if (d1 === 31) { d1 = 30; }
  else if (d1 === 30 && d2 === 31) { d2 = 30; }
  else if (lastFeb1 && lastFeb2) { d1 = 30; d2 = 30; }
  else if (lastFeb1) { d1 = 30; }
  const days = (b.y - a.y) * 360 + (b.m - a.m) * 30 + (d2 - d1);
  return days / 360;
}

// ─── Округления Excel ────────────────────────────────────────────────────────
//
// ⚠️ Excel округляет по ДЕСЯТИЧНОЙ записи числа в 15 значащих цифр, а не по
// двоичному значению: ROUND(2.675; 2) = 2,68, хотя в double это 2.67499999…
// Отсюда «прижим» toPrecision(15) перед округлением — иначе на половинках
// тенге JS и Excel расходятся на 1.

function snap15(v) {
  return v === 0 ? 0 : Number(v.toPrecision(15));
}

/** ROUND(x; d) — половина от нуля. */
export function ROUND(x, d = 0) {
  if (!Number.isFinite(x)) return x;
  const f = Math.pow(10, d);
  const y = snap15(Math.abs(x) * f);
  const r = Math.floor(y + 0.5) / f;
  return x < 0 ? -r : r;
}

/** ROUNDUP(x; d) — от нуля. */
export function ROUNDUP(x, d = 0) {
  if (!Number.isFinite(x)) return x;
  const f = Math.pow(10, d);
  const r = Math.ceil(snap15(Math.abs(x) * f)) / f;
  return x < 0 ? -r : r;
}

/** ROUNDDOWN(x; d) — к нулю. */
export function ROUNDDOWN(x, d = 0) {
  if (!Number.isFinite(x)) return x;
  const f = Math.pow(10, d);
  const r = Math.floor(snap15(Math.abs(x) * f)) / f;
  return x < 0 ? -r : r;
}

/** INT(x) — вниз до целого (для отрицательных тоже вниз, как в Excel). */
export const INT = (x) => Math.floor(x);
