/**
 * Приложение к КП — перечни вузов и колледжей по городам, с теми же данными, что на вкладках «Вузы» / «Колледжи»:
 * соглашение с «Финансовым центром» (№ и дата), логотип, название и сокращения, адрес, телефоны, почта, сайт
 * (03.12.2026, заказчик: сначала «про вузы нужно добавить списки и колледжи», затем «в КП также с логотипами,
 * контактами, адресами, со всеми данными. Также как в калькуляторе», затем «где номер соглашения и от?»).
 * Номера строки перечня нет: по городам он идёт вразбивку.
 * Одна раскладка для двух мест:
 *   • страница КП и печать браузера — KpEduAppendix.vue (HTML);
 *   • PDF — pdfAppendix.js: там перечни рисуются текстом (а не картинкой, как остальные листы).
 *
 * Города — по числу организаций («давай города перечислять в порядке сколько вузов или колледжей там есть»), при
 * равенстве — по алфавиту; затем сёла одной группой (по названию села) и в конце — без города, как кнопки городов на
 * вкладках. Внутри города — по алфавиту.
 * Город — из перечня «Финансового центра», а если там его нет — из адреса с сайта («Алматы, ул. …»,
 * «Павлодар, с. Успенка, …»): так колледж стоит в своём городе, а не в конце.
 * Перезаключённое соглашение — в перечне вторая строка с тем же названием в том же городе (4 вуза и 12 колледжей):
 * здесь организация одна, адреса и контакты обеих строк — вместе, без повторов. Тем же правилом считаются
 * организации для КП — tools/edu/web/enrich.py (place_of, institutions) → src/data/edu-counts.json.
 * Без ретроспективных проверок в регулярных выражениях (?<=…): старый Safari на iPhone их не знает.
 */
import { siteOf, akaShort, agrNo, agrDate } from './eduFormat.js';

const VILLAGE = '~village';
const NO_CITY = '~none';
// Порядок — по смыслу названия: без формы собственности и кавычек впереди («ТОО "Astana IT University"» — на A)
const LEGAL = new RegExp('^(?:(?:частное|негосударственное|небюджетное\\s+некоммерческое)?\\s*(?:образовательное\\s+)?учреждение'
  + '(?:\\s+(?:профессионального\\s+образования|професионального\\s+образования|образовани[ея]))?'
  + '|ТОО|АОО|АО|НАО|НУО|ЧУО|ЧУ|УО|ЧВПОУ|РГП|КГКП|ГККП|КГП|КГУ|ГУ)(?:\\s+на\\s+ПХВ)?\\s+', 'i');
const sortKey = (s) => s.replace(LEGAL, '').replace(/^[^0-9A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]+/, '');
const collator = new Intl.Collator('ru', { sensitivity: 'base', numeric: true });
const nameKey = (s) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Где организация: город перечня; если его нет — по адресу с сайта: «с. Успенка» — село, «г. Аксай» — город,
// иначе первое слово («Алматы, ул. …»; «Шелек, …» — село, если такое село есть в перечне). Как place_of в enrich.py.
function placeOf(x, villages) {
  if (x.city) return x.cityKind === 'village' ? { key: VILLAGE, village: x.city, listed: true } : { key: x.city, listed: true };
  const parts = String(x.webAddress || '').split(',').map((s) => s.trim()).filter(Boolean);
  for (const p of parts) {
    const m = /^(?:с|п|пос|село|аул)\.\s*(.+)$/i.exec(p);
    if (m) return { key: VILLAGE, village: m[1] };
  }
  for (const p of parts) {
    const m = /^г\.\s*(.+)$/i.exec(p);
    if (m) return { key: m[1] };
  }
  const first = parts[0];
  if (first && !/\d/.test(first) && !/^(?:ул|пр|мкр)/i.test(first)) {
    return villages.has(first) ? { key: VILLAGE, village: first } : { key: first };
  }
  return { key: NO_CITY };
}

// ── без повторов: телефон — по последним 10 цифрам, почта — без регистра, сайт — по домену,
//    адрес — без «г.», «ул.», знаков и пробелов; адрес, целиком входящий в другой («г. Астаны» и
//    «г. Астаны, ул. Карасай батыра 19»), — один, полный (пользователь про СДУ: «зачем дублировать?»)
const digits = (p) => { const d = p.replace(/\D/g, ''); return d.length >= 10 ? d.slice(-10) : d; };
const ADDR_TYPE = new Set('г город ул улица пр просп проспект д дом с село п пос поселок мкр мкрн микрорайон'.split(' '));
const addrKey = (s) => s.toLowerCase().replace(/ё/g, 'е').split(/[^\p{L}\p{N}]+/u)
  .filter((w) => w && !ADDR_TYPE.has(w)).join('');
function uniq(list, keyOf) {
  const seen = new Set();
  return list.filter((v) => { const k = keyOf(v); if (!k || seen.has(k)) return false; seen.add(k); return true; });
}
function uniqAddr(list) {
  const out = [];
  for (const a of list) {
    const k = addrKey(a);
    if (!k) continue;
    const i = out.findIndex((o) => o.k.includes(k) || k.includes(o.k));
    if (i < 0) out.push({ a, k });
    else if (k.length > out[i].k.length) out[i] = { a, k };
  }
  return out.map((o) => o.a);
}

// невидимые знаки из адресов с сайтов («пр. \u200bЖеңіс, 62») и цифровое тире в телефонах («32‒62‒20»):
// в шрифте КП их нет — в PDF они пропадали
const clean = (s) => String(s).replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\u2012/g, '-').trim();

function itemOf(x, kind, place) {
  return {
    id: `${kind}-${x.n}`,
    name: x.name,
    key: sortKey(x.name),
    village: place.village || '',
    listed: Boolean(place.listed),
    aka: akaShort(x),
    // соглашение: «№ 1» и дата; у повторной строки перечня — второе соглашение
    agreements: [{ no: agrNo(x.agr), date: agrDate(x.date) }].filter((a) => a.no || a.date),
    logo: x.logo || '',                                            // public/edu-logos/*.webp (96 × 96)
    // адрес из перечня и с сайта, если он другой (данные уже без совпадающих — enrich.py)
    address: [x.address, x.webAddress].filter(Boolean).map(clean),
    // область у вузов — если это не тот же город («Караганда» — «Карагандинская обл.»)
    region: kind === 'vuz' && x.region && x.region !== x.city ? x.region : '',
    // контакты из перечня + найденные на сайтах (добавлены, не вместо)
    phones: [...(x.phones || []), ...(x.webPhones || [])].map(clean),
    emails: [...(x.emails || []), ...(x.webEmails || [])].map(clean),
    sites: [x.site, ...(x.webSites || [])].filter(Boolean).map(clean),
  };
}
// повторная строка перечня: адреса и контакты — вместе; село — из перечня, а не из адреса с сайта
function merge(a, b) {
  if (!a.listed && b.listed) { a.village = b.village; a.listed = true; }
  a.logo = a.logo || b.logo;
  a.aka = a.aka || b.aka;
  a.region = a.region || b.region;
  a.agreements.push(...b.agreements);
  a.address.push(...b.address);
  a.phones.push(...b.phones);
  a.emails.push(...b.emails);
  a.sites.push(...b.sites);
}
function finish(it) {
  it.agreements = uniq(it.agreements, (a) => `${a.no}|${a.date}`);
  it.address = uniqAddr(it.address);
  it.phones = uniq(it.phones, digits);
  it.emails = uniq(it.emails, (e) => e.toLowerCase());
  it.sites = uniq(it.sites.map(siteOf), (s) => s.text.toLowerCase());
  // под названием: село (в группе «Сёла и посёлки») и сокращения — «Коктобе · МАТК»
  it.sub = [it.village, it.aka].filter(Boolean).join(' · ');
  return it;
}

function groupsOf(list, kind, t) {
  const villages = new Set(list.filter((x) => x.cityKind === 'village').map((x) => x.city));
  const map = new Map();   // группа → (название → организация)
  for (const x of list) {
    const place = placeOf(x, villages);
    if (!map.has(place.key)) map.set(place.key, new Map());
    const g = map.get(place.key);
    const k = nameKey(x.name);
    if (g.has(k)) merge(g.get(k), itemOf(x, kind, place));
    else g.set(k, itemOf(x, kind, place));
  }
  const label = (k) => (k === VILLAGE ? t('edu.villages') : k === NO_CITY ? t('kp.appendixNoCity') : k);
  return [...map.entries()]
    .map(([k, g]) => {
      const items = [...g.values()].map(finish);
      // сёла — по названию села, внутри — по названию организации
      items.sort((a, b) => (k === VILLAGE && collator.compare(a.village, b.village)) || collator.compare(a.key, b.key));
      return { key: k, label: label(k), count: items.length, items };
    })
    // города — по числу организаций, при равенстве — по алфавиту; сёла и «без города» — в конце
    .sort((a, b) => ((a.key === NO_CITY) - (b.key === NO_CITY)) || ((a.key === VILLAGE) - (b.key === VILLAGE))
      || (b.count - a.count) || collator.compare(a.label, b.label));
}

function partOf(kind, list, t, tn) {
  const groups = groupsOf(list, kind, t);
  const total = groups.reduce((n, g) => n + g.count, 0);
  return {
    kind,
    title: t(kind === 'vuz' ? 'kp.appendixVuz' : 'kp.appendixCollege'),
    total,
    word: tn(kind === 'vuz' ? 'kp.eduVuz' : 'kp.eduCollege', total),
    groups,
  };
}

/**
 * @param {{ vuz: object[], college: object[] }} lists  src/data/edu-*.json (composables/eduLists.js)
 * @param {{ t: Function, tn: Function }} i18n           useI18n()
 * @param {string[]} [kinds]  какие перечни включены в КП (kpEduKinds: галочки «Вузы» / «Колледжи» на странице КП)
 * @returns {{ kind, title, total, word, groups: { key, label, count, items }[] }[]}
 *   item: { id, name, sub, agreements[{ no, date }], logo, address[], region, phones[], emails[], sites[{ href, text }] }
 */
export function appendixParts(lists, { t, tn }, kinds = ['vuz', 'college']) {
  return ['vuz', 'college'].filter((k) => kinds.includes(k)).map((k) => partOf(k, lists[k], t, tn));
}
