/**
 * Приложение к КП в PDF — перечни вузов и колледжей ТЕКСТОМ (03.12.2026).
 *
 * Остальные листы PDF — картинки (html2canvas, exportPdf.js). Перечни — ~700 организаций с логотипами, адресами
 * и контактами на десятках листов: картинкой это десятки мегабайт, и текст в них нельзя найти. Здесь они рисуются
 * средствами jsPDF настоящим текстом — шрифтом КП (Neo Sans), с той же раскладкой и размерами, что на странице
 * КП (KpEduAppendix.vue, composables/eduAppendix.js): чёткий при любом увеличении, клиент находит свой вуз
 * поиском по файлу; телефоны, почта и сайты — ссылки. Логотипы — JPEG 96 × 96 из public/edu-logos (~1,5 МБ все).
 *
 * Оформление — по макету пользователя (04.12.2026): шапка с фото, заголовком и плитками с числом вузов и
 * колледжей; у города — значок и плашка «41 организация»; у каждого города своя таблица в рамке со скруглёнными
 * углами; в строке — значок документа у соглашения, круглый логотип, значки адреса, телефона и почты; сайты —
 * ссылками на белом, без подложки и значка (пользователь, 04.12.2026). Фильтров макета (город, поиск, тип) в файле
 * нет — их нельзя нажать.
 *
 * Шрифт: jsPDF встраивает только TrueType, а файлы КП — OpenType с контурами CFF. Поэтому для PDF —
 * те же начертания, переведённые в TrueType и урезанные до нужных букв (кириллица с казахскими, латиница,
 * знаки): src/assets/kp/fonts/pdf/*.ttf. Как сделаны — tools/fonts/README.md. jsPDF сам оставляет в файле
 * только использованные знаки. font-weight 700 в КП — то же начертание Medium, что 500 (@font-face в KpDocument.vue).
 *
 * Размеры ниже — в px вёрстки листа шириной 1000 px (как в KpEduAppendix.vue); в PDF 1 px = 0,75 pt.
 */
import f400 from '../assets/kp/fonts/pdf/neosans-400.ttf?url';
import f500 from '../assets/kp/fonts/pdf/neosans-500.ttf?url';
import f800 from '../assets/kp/fonts/pdf/neosans-800.ttf?url';
import appxPhoto from '../assets/kp/kp-appx-hero.jpg';
import { soft, softAddr, telOf } from './eduFormat.js';

const FONTS = [['NeoSans400', f400], ['NeoSans500', f500], ['NeoSans800', f800]];
const ASC = 0.765;   // базовая линия Neo Sans: 0,765 высоты буквы от верха (descent 0,235, без межстрочного зазора)
const BASE = import.meta.env.BASE_URL || '/';   // логотипы — в public/edu-logos

// Цвета — как в KpEduAppendix.vue
const C = {
  ink: '#213449', text: '#3B4A60', muted: '#6E7E8E', faint: '#A7B3C3', navy: '#1D3650', green: '#3E8A2F',
  link: '#1E5AA8', frame: '#DFE7F0', rowLine: '#EEF2F7', headBg: '#EEF3F9', headText: '#2E4560',
  tileLine: '#DCE6F2', badgeBg: '#E4F2DA', contBg: '#EEF2F7', logoLine: '#E3EAF2', logoBg: '#F3F6FA',
  docBg: '#EEF3F9', dash: '#8CC63F',
};
// Раскладка — как в KpEduAppendix.vue (px)
const L = {
  width: 1000,
  // шапка перечня: фото справа, слева — надпись «Приложение…», заголовок с зелёной чертой, пояснение, плитки
  photoW: 450, photoH: 305,
  eyebrow: 12.5, eyebrowLh: 1.35,
  titleTop: 28, h2: 30, h2Lh: 1.15, dashGap: 16, dashW: 48, dashH: 3,
  noteGap: 10, note: 12.5, noteLh: 1.5, noteW: 520,
  tilesGap: 20, tileH: 56, tileR: 12, tilePadL: 16, tilePadR: 18, tileIcon: 28, tileIconGap: 12, tileNum: 28,
  tileWordGap: 9, tileWord: 13, tileSpace: 14,
  heroGap: 30, heroMin: 268,   // шапка таблицы первого города — ниже фото (305 px)
  // город: значок, название, плашка с числом организаций; под ним — таблица
  cityGap: 22, cityH: 28, pin: 22, cityX: 24, city: 17, badgeGap: 12, badgeH: 22, badge: 11.5, badgePadX: 10,
  cityTableGap: 10,
  // таблица: соглашение | логотип и название | адрес | контакты | сайт
  cols: [140, 330, 188, 202, 140], headH: 30, head: 11.5, r: 12, padX: 10, padR: 8, padY: 8, rowLine: 1,
  doc: 22, docR: 6, docIcon: 13, docGap: 8, agrPadR: 6,
  logo: 36, logoImg: 25, logoGap: 10, logoIcon: 16,
  icon: 12, iconGap: 6,
  agr: 11.5, agrLh: 1.35, date: 11, dateLh: 1.35, agrGap: 5,
  name: 12.5, nameLh: 1.3, sub: 11, subLh: 1.3, subGap: 2,
  text: 11.5, textLh: 1.38, lineGap: 2, groupGap: 5,
};
const LOGO_PX = 96;   // логотипы в public/edu-logos — 96 × 96: на листе 25 px, вчетверо крупнее места
const ICON_PX = 96;   // значки — PNG 96 × 96 (на листе 10–28 px)

// Значки — те же, что в Icon.vue (24 × 24): [пути, цвет линии, толщина]
const I = {
  file: '<path d="M6.5 3h8l4 4v13.5a.5.5 0 0 1-.5.5H6.5a.5.5 0 0 1-.5-.5V3.5a.5.5 0 0 1 .5-.5z"/><path d="M14.5 3v4h4M9 12h6M9 16h6"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  phone: '<path d="M6.6 3.5h2.6l1.4 4.2-1.9 1.3a12 12 0 0 0 6.3 6.3l1.3-1.9 4.2 1.4v2.6a2.1 2.1 0 0 1-2.1 2.1A15.9 15.9 0 0 1 4.5 5.6a2.1 2.1 0 0 1 2.1-2.1z"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.2"/><path d="m4.5 7.5 7.5 5.5 7.5-5.5"/>',
  cap: '<path d="M2 9.5 12 4.5l10 5-10 5-10-5z"/><path d="M6 11.5v4.5c0 1.6 2.7 3.2 6 3.2s6-1.6 6-3.2v-4.5"/><path d="M22 9.5v5.5"/>',
  briefcase: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V6a1.8 1.8 0 0 1 1.8-1.8h2.4A1.8 1.8 0 0 1 15 6v1.5"/>'
    + '<path d="M3.5 12.5h17"/><path d="M11 12.5h2"/>',
  bank: '<path d="M3.5 9.2 12 4.5l8.5 4.7"/><path d="M5.5 10.5v6.5M10 10.5v6.5M14 10.5v6.5M18.5 10.5v6.5"/><path d="M3.5 19.5h17"/>',
  // город — залитый зелёный значок с белой точкой (Icon.vue, pin-fill)
  pinFill: '<path d="M12 22.5s-7.5-6.4-7.5-12.6a7.5 7.5 0 0 1 15 0c0 6.2-7.5 12.6-7.5 12.6z" fill="#47903C" stroke="none"/>'
    + '<circle cx="12" cy="9.9" r="2.9" fill="#FFFFFF" stroke="none"/>',
};
const ICON_SET = {
  doc: [I.file, '#7A8CA3', 1.9],
  pin: [I.pin, '#8A9BB0', 2],
  phone: [I.phone, '#8A9BB0', 2],
  mail: [I.mail, '#8A9BB0', 2],
  vuz: [I.cap, '#9AA9BB', 1.9],               // нет логотипа — значок, как на вкладках
  college: [I.briefcase, '#9AA9BB', 1.9],
  tileVuz: [I.cap, C.navy, 1.8],              // плитки в шапке: вузы — шапочка, колледжи — здание с колоннами
  tileCollege: [I.bank, C.navy, 1.8],
  city: [I.pinFill, 'none', 0],
};
const svgUrl = (paths, color, sw) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${ICON_PX}" height="${ICON_PX}" fill="none" stroke="${color}"`
  + ` stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`)}`;

async function base64(url) {
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
let fontsLoading = null;
const loadFonts = () => (fontsLoading ||= Promise.all(FONTS.map(async ([name, url]) => [name, await base64(url)])));

/** Картинка → data URL w × h px: вписана с сохранением пропорций, на фоне bg (jsPDF не берёт SVG и WebP). */
async function rasterOf(src, w, h, { bg = '', type = 'image/jpeg' } = {}) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  const k = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
  g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  const data = c.toDataURL(type, 0.9);
  c.width = 0;
  return data;
}

/** Логотипы организаций → JPEG на белом (они и так без прозрачности); по 8 сразу. Нет файла — будет значок. */
async function loadLogos(paths) {
  const out = new Map();
  const queue = [...paths];
  const worker = async () => {
    while (queue.length) {
      const p = queue.shift();
      try { out.set(p, await rasterOf(BASE + p, LOGO_PX, LOGO_PX, { bg: '#FFFFFF' })); } catch { /* значок */ }
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  return out;
}
/** Значки → PNG с прозрачным фоном. */
const loadIcons = async () => Object.fromEntries(await Promise.all(Object.entries(ICON_SET).map(async ([k, [paths, color, sw]]) =>
  [k, await rasterOf(svgUrl(paths, color, sw), ICON_PX, ICON_PX, { type: 'image/png' })])));

const words = (s) => s.match(/[^ ]+ */g) || [];                     // перенос — по пробелам
const phoneParts = (p) => p.match(/[^,]+(?:,\s*|$)/g) || [p];      // номер целиком, два номера — по запятой

/**
 * Дописать перечни в конец PDF: каждый — с нового листа.
 * @param {import('jspdf').jsPDF} pdf
 * @param {object[]} parts   appendixParts() из eduAppendix.js
 * @param {{ pageH: number, margin: number, pt: number, pageSize: [number, number], crumb: string, note: string,
 *           cols: string[], cont: string, agrDate: (date: string) => string, orgs: (n: number) => string }} o
 *   pageH — высота содержимого листа в px вёрстки; margin — поля в px; pt — pt в 1 px;
 *   cols — подписи столбцов; cont — «продолжение» у города, перешедшего на следующий лист;
 *   agrDate — дата соглашения подписью («от 06.11.2013»); orgs — слово к числу организаций города («организация»)
 */
export function drawEduAppendix(pdf, parts, o) { return layout(pdf, parts, o, false); }

/**
 * Раскладка перечней по листам БЕЗ рисования — для предпросмотра на странице КП (04.12.2026, пользователь:
 * «давай показывать, что и как уйдёт на какую страницу»). Тот же расчёт, что у drawEduAppendix (меры текста —
 * шрифтом PDF), поэтому листы и их число в предпросмотре — ровно как в файле.
 * @returns {Promise<{ kind: string, hero: boolean, blocks: { key: string, cont: boolean, ids: string[] }[] }[]>}
 */
export function planEduAppendix(pdf, parts, o) { return layout(pdf, parts, o, true); }

/** Шрифт КП (Neo Sans, TrueType) — в файл jsPDF; один раз на файл. */
export async function addKpFonts(pdf) {
  if (pdf.__kpFonts) return;
  for (const [name, data] of await loadFonts()) {
    pdf.addFileToVFS(`${name}.ttf`, data);
    pdf.addFont(`${name}.ttf`, name, 'normal');
  }
  pdf.__kpFonts = true;
}

/**
 * Номер страницы на каждом листе — «Стр. N из X» справа внизу, поверх всего, мелко и чёрным
 * (04.12.2026, пользователь). Рисуется последним, когда известно число листов; в поле листа под содержимым.
 * @param {(n: number, total: number) => string} label
 * @param {{ pageW: number, pageH: number, right: number }} o  размер листа и отступ справа, pt
 */
export async function drawPageNumbers(pdf, label, o) {
  await addKpFonts(pdf);
  const total = pdf.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    pdf.setPage(i);
    pdf.setFont('NeoSans400', 'normal');
    pdf.setFontSize(6.5);
    pdf.setTextColor('#000000');
    pdf.text(label(i, total), o.pageW - o.right, o.pageH - 8, { align: 'right' });
  }
}

// Вызовы рисования — в раскладке без рисования их нет (Proxy ниже), меры текста — настоящие
const DRAW = new Set(['text', 'addImage', 'rect', 'roundedRect', 'circle', 'line', 'link', 'addPage', 'setFillColor',
  'setDrawColor', 'setLineWidth', 'setTextColor', 'saveGraphicsState', 'restoreGraphicsState', 'clip', 'discardPath']);

async function layout(file, parts, o, dry) {
  const paths = dry ? [] : [...new Set(parts.flatMap((p) => p.groups.flatMap((g) => g.items.map((x) => x.logo))).filter(Boolean))];
  const [, logos, icons, photo] = await Promise.all([
    addKpFonts(file),
    dry ? new Map() : loadLogos(paths),
    dry ? {} : loadIcons(),
    dry ? '' : base64(appxPhoto).then((b) => `data:image/jpeg;base64,${b}`),
  ]);
  const pdf = dry
    ? new Proxy(file, { get(t, k) { if (DRAW.has(k)) return () => pdf; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } })
    : file;
  // листы перечня: что на каком (для предпросмотра) — шапка части и куски городов со своими строками
  const plan = [];
  const S = (px) => px * o.pt;                    // размер, px → pt
  const X = (px) => S(o.margin + px);             // координата на листе (с полями)
  const font = (name, size, color) => { pdf.setFont(name, 'normal'); pdf.setFontSize(S(size)); pdf.setTextColor(color); };
  const width = (s) => pdf.getTextWidth(s) / o.pt;   // ширина строки текущим шрифтом, px
  // базовая линия строки высотой lh (px) шрифтом size, верх строки — top
  const base = (top, size, lh) => top + (lh - size) / 2 + ASC * size;
  const icon = (k, x, top, s) => pdf.addImage(icons[k], 'PNG', X(x), X(top), S(s), S(s), `appx-ic-${k}`);
  // скруглённый прямоугольник: заливка и/или рамка 1 px (рамка — по середине линии, внутри фигуры)
  const box = (x, top, w, h, r, fill, line) => {
    if (fill) { pdf.setFillColor(fill); pdf.roundedRect(X(x), X(top), S(w), S(h), S(r), S(r), 'F'); }
    if (line) {
      pdf.setDrawColor(line); pdf.setLineWidth(S(1));
      pdf.roundedRect(X(x + 0.5), X(top + 0.5), S(w - 1), S(h - 1), S(r - 0.5), S(r - 0.5), 'S');
    }
  };
  const hline = (x0, x1, top, color) => {
    pdf.setDrawColor(color); pdf.setLineWidth(S(1));
    pdf.line(X(x0), X(top + 0.5), X(x1), X(top + 0.5));
  };

  // Строки по ширине max (px) текущим шрифтом: переносы — только между кусками; кусок длиннее строки — по буквам
  const wrap = (pieces, max) => {
    const out = [];
    const push = (s) => {
      s = s.trimEnd();
      if (width(s) <= max) { out.push(s); return; }
      let part = '';
      for (const ch of s) {
        if (part && width(part + ch) > max) { out.push(part); part = ch; } else part += ch;
      }
      if (part) out.push(part);
    };
    let cur = '';
    for (const p of pieces) {
      if (cur && width((cur + p).trimEnd()) > max) { push(cur); cur = p.trimStart(); } else cur += p;
    }
    if (cur) push(cur);
    return out;
  };
  // Ячейка: блоки (название, строка адреса, телефон, почта) → строки и высота (для разрывов листов).
  // Значок блока (адрес, телефон, почта) — у его первой строки.
  const cell = (blocks, w) => {
    const lines = [];
    let h = 0;
    blocks.forEach((b, i) => {
      if (i) h += b.gap ?? L.lineGap;
      font(b.font, b.size, b.color);
      const lh = b.size * b.lh;
      wrap(b.pieces, w).forEach((s, j) => { lines.push({ ...b, s, top: h, lh, icon: j ? '' : b.icon || '' }); h += lh; });
    });
    return { lines, h };
  };
  const T = (pieces, color = C.text, url = '', ic = '') => ({ pieces, font: 'NeoSans400', size: L.text, lh: L.textLh, color, url, icon: ic });
  const DASH = T(['—'], C.faint);
  const colX = L.cols.map((_, i) => L.cols.slice(0, i).reduce((a, b) => a + b, 0));
  const textX = (i) => colX[i] + L.padX + L.icon + L.iconGap;          // текст после значка (адрес, контакты)
  const textW = (i) => L.cols[i] - L.padX - L.icon - L.iconGap - L.padR;

  // строка таблицы — как на вкладках «Вузы» / «Колледжи», в оформлении макета
  const rowOf = (x) => {
    // соглашение: номер, под ним дата; у повторной строки перечня — второе, с отступом
    const agr = x.agreements.flatMap((a, i) => [
      ...(a.no ? [{ pieces: words(a.no), font: 'NeoSans500', size: L.agr, lh: L.agrLh, color: C.ink, gap: i ? L.agrGap : 0 }] : []),
      ...(a.date ? [{ pieces: words(o.agrDate(a.date)), font: 'NeoSans400', size: L.date, lh: L.dateLh, color: C.muted,
        gap: a.no ? 0 : (i ? L.agrGap : 0) }] : []),
    ]);
    const agrCell = cell(agr.length ? agr : [DASH], L.cols[0] - L.padX - L.doc - L.docGap - L.agrPadR);
    const org = cell([
      { pieces: words(x.name), font: 'NeoSans500', size: L.name, lh: L.nameLh, color: C.navy },
      ...(x.sub ? [{ pieces: words(x.sub), font: 'NeoSans400', size: L.sub, lh: L.subLh, color: C.muted, gap: L.subGap }] : []),
    ], L.cols[1] - L.padX - L.logo - L.logoGap - L.padR);
    const addrBlocks = [
      ...x.address.map((a, i) => T(softAddr(a).flatMap(words), C.text, '', i ? '' : 'pin')),
      ...(x.region ? [T(words(x.region), C.muted, '', x.address.length ? '' : 'pin')] : []),
    ];
    const addr = cell(addrBlocks.length ? addrBlocks : [DASH], textW(2));
    const cont = cell([
      ...x.phones.map((p, i) => T(phoneParts(p), C.ink, `tel:${telOf(p)}`, i ? '' : 'phone')),
      ...x.emails.map((e, i) => ({ ...T(soft(e), C.link, `mailto:${e}`, i ? '' : 'mail'), gap: i ? L.lineGap : L.groupGap })),
    ].filter(Boolean), textW(3));
    if (!cont.lines.length) Object.assign(cont, cell([DASH], textW(3)));
    // сайты — ссылками, как почта (без подложки и значка)
    const sites = cell(x.sites.length ? x.sites.map((s) => T(soft(s.text), C.link, s.href)) : [DASH], L.cols[4] - L.padX - L.padR);
    const h = L.padY * 2 + Math.max(L.logo, L.doc, agrCell.h, org.h, addr.h, cont.h, sites.h);
    return { x, agrCell, org, addr, cont, sites, h };
  };

  let y = 0;
  let part = null;
  const newPage = () => { pdf.addPage(o.pageSize, 'portrait'); y = 0; plan.push({ kind: part.kind, hero: false, blocks: [] }); };

  const drawCell = (c, x0, top, iconX) => {
    for (const ln of c.lines) {
      font(ln.font, ln.size, ln.color);
      const b = base(top + ln.top, ln.size, ln.lh);
      pdf.text(ln.s, X(x0), X(b));
      if (ln.url) pdf.link(X(x0), X(top + ln.top), S(width(ln.s)), S(ln.lh), { url: ln.url });
      if (ln.icon && iconX !== undefined) icon(ln.icon, iconX, b - 0.36 * ln.size - L.icon / 2, L.icon);
    }
  };
  // логотип — в круге (в него вписан квадрат картинки, углы не срезаются); нет логотипа — значок
  const drawLogo = (x, kind, x0, top) => {
    const d = L.logo, cx = x0 + d / 2, cy = top + d / 2;
    const img = x.logo && logos.get(x.logo);
    pdf.setFillColor(img ? '#FFFFFF' : C.logoBg);
    pdf.setDrawColor(C.logoLine); pdf.setLineWidth(S(1));
    pdf.circle(X(cx), X(cy), S(d / 2 - 0.5), 'FD');
    if (img) {
      const s = L.logoImg;
      pdf.addImage(img, 'JPEG', X(cx - s / 2), X(cy - s / 2), S(s), S(s), x.logo);
    } else {
      icon(kind, cx - L.logoIcon / 2, cy - L.logoIcon / 2, L.logoIcon);
    }
  };
  const drawRow = (row, kind) => {
    plan[plan.length - 1].blocks.at(-1).ids.push(row.x.id);
    const top = y + L.padY;
    // соглашение: значок документа — по середине номера и даты
    const agrTop = Math.min(row.agrCell.h, L.agr * L.agrLh + L.date * L.dateLh);
    const docTop = top + Math.max(0, (agrTop - L.doc) / 2);
    box(colX[0] + L.padX, docTop, L.doc, L.doc, L.docR, C.docBg);
    icon('doc', colX[0] + L.padX + (L.doc - L.docIcon) / 2, docTop + (L.doc - L.docIcon) / 2, L.docIcon);
    drawCell(row.agrCell, colX[0] + L.padX + L.doc + L.docGap, top);
    // логотип и название (короткое название — по середине логотипа)
    drawLogo(row.x, kind, colX[1] + L.padX, top);
    drawCell(row.org, colX[1] + L.padX + L.logo + L.logoGap, top + Math.max(0, (L.logo - row.org.h) / 2));
    // адрес и контакты — со значками
    drawCell(row.addr, textX(2), top, colX[2] + L.padX);
    drawCell(row.cont, textX(3), top, colX[3] + L.padX);
    drawCell(row.sites, colX[4] + L.padX, top);
    y += row.h;
  };

  // таблица города: шапка (заливка со скруглёнными верхними углами), строки, рамка вокруг — в конце
  let chunkTop = 0;
  let rowsInChunk = 0;
  const startTable = () => {
    chunkTop = y;
    rowsInChunk = 0;
    box(0, y, L.width, L.headH, L.r, C.headBg);
    pdf.setFillColor(C.headBg);
    pdf.rect(X(0), X(y + L.headH - L.r), S(L.width), S(L.r), 'F');   // низ шапки — без скругления
    font('NeoSans500', L.head, C.headText);
    o.cols.forEach((label, i) => pdf.text(label, X(colX[i] + L.padX), X(base(y, L.head, L.headH))));
    y += L.headH;
  };
  const endTable = () => {
    box(0, chunkTop, L.width, y - chunkTop + L.rowLine, L.r, '', C.frame);
    y += L.rowLine;
  };
  // город: значок, название и плашка с числом организаций; на следующем листе — «Алматы  продолжение»
  const drawCity = (g, cont) => {
    plan[plan.length - 1].blocks.push({ key: g.key, cont, ids: [] });
    icon('city', 0, y + (L.cityH - L.pin) / 2, L.pin);
    font('NeoSans800', L.city, C.navy);
    pdf.text(g.label, X(L.cityX), X(base(y, L.city, L.cityH)));
    const bx = L.cityX + width(g.label) + L.badgeGap;
    const label = cont ? o.cont : `${g.count} ${o.orgs(g.count)}`;
    font('NeoSans500', L.badge, cont ? C.muted : C.green);
    const bw = width(label) + 2 * L.badgePadX;
    const by = y + (L.cityH - L.badgeH) / 2;
    box(bx, by, bw, L.badgeH, L.badgeH / 2, cont ? C.contBg : C.badgeBg);
    font('NeoSans500', L.badge, cont ? C.muted : C.green);
    pdf.text(label, X(bx + L.badgePadX), X(base(by, L.badge, L.badgeH)));
    y += L.cityH + L.cityTableGap;
  };

  // шапка перечня — по макету: фото справа; слева надпись, заголовок с чертой, пояснение, плитки с числами
  const drawHero = () => {
    plan[plan.length - 1].hero = true;
    pdf.addImage(photo, 'JPEG', X(L.width - L.photoW), X(0), S(L.photoW), S(L.photoH), 'appx-hero');
    const eLh = L.eyebrow * L.eyebrowLh;
    font('NeoSans500', L.eyebrow, C.muted);
    pdf.text(o.crumb, X(0), X(base(0, L.eyebrow, eLh)));
    const h2Lh = L.h2 * L.h2Lh;
    const tb = base(L.titleTop, L.h2, h2Lh);
    const cs = -0.02 * L.h2;
    font('NeoSans800', L.h2, C.navy);
    pdf.text(part.title, X(0), X(tb), { charSpace: S(cs) });
    const dashX = width(part.title) + cs * [...part.title].length + L.dashGap;
    box(dashX, tb - 0.36 * L.h2 - L.dashH / 2, L.dashW, L.dashH, L.dashH / 2, C.dash);
    let ty = L.titleTop + h2Lh + L.noteGap;
    font('NeoSans400', L.note, C.text);
    const noteLh = L.note * L.noteLh;
    // тире не начинает строку (в вёрстке так переносит браузер)
    for (const s of pdf.splitTextToSize(o.note.replace(/ —/g, ' —'), S(L.noteW))) {
      pdf.text(s, X(0), X(base(ty, L.note, noteLh)));
      ty += noteLh;
    }
    ty += L.tilesGap;
    let tx = 0;
    for (const s of o.stats) {
      font('NeoSans800', L.tileNum, C.green);
      const nw = width(String(s.total));
      font('NeoSans500', L.tileWord, C.navy);
      const ww = width(s.word);
      const w = L.tilePadL + L.tileIcon + L.tileIconGap + nw + L.tileWordGap + ww + L.tilePadR;
      box(tx, ty, w, L.tileH, L.tileR, '#FFFFFF', C.tileLine);
      icon(s.kind === 'vuz' ? 'tileVuz' : 'tileCollege', tx + L.tilePadL, ty + (L.tileH - L.tileIcon) / 2, L.tileIcon);
      // по середине плитки: цифры — по высоте цифр (0,7 кегля), слово — по высоте строчных (0,52 кегля)
      const nx = tx + L.tilePadL + L.tileIcon + L.tileIconGap;
      const mid = ty + L.tileH / 2;
      font('NeoSans800', L.tileNum, C.green);
      pdf.text(String(s.total), X(nx), X(mid + 0.35 * L.tileNum));
      font('NeoSans500', L.tileWord, C.navy);
      pdf.text(s.word, X(nx + nw + L.tileWordGap), X(mid + 0.26 * L.tileWord));
      tx += w + L.tileSpace;
    }
    y = Math.max(ty + L.tileH + L.heroGap, L.heroMin);
  };

  for (part of parts) {
    newPage();
    drawHero();
    let gap = false;    // отступ перед городом — кроме первого на листе
    for (const g of part.groups) {
      const rows = g.items.map(rowOf);
      if (gap) y += L.cityGap;
      // город — вместе с шапкой таблицы и первой строкой
      if (y + L.cityH + L.cityTableGap + L.headH + rows[0].h + L.rowLine > o.pageH) newPage();
      drawCity(g, false);
      startTable();
      rows.forEach((row) => {
        const sep = rowsInChunk ? L.rowLine : 0;
        if (rowsInChunk && y + sep + row.h + L.rowLine > o.pageH) {
          endTable();
          newPage();
          drawCity(g, true);
          startTable();
        } else if (sep) {
          hline(0, L.width, y, C.rowLine);
          y += sep;
        }
        drawRow(row, part.kind);
        rowsInChunk += 1;
      });
      endTable();
      gap = true;
    }
  }
  return plan;
}
