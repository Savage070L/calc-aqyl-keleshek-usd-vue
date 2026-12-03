/**
 * Приложение к КП в PDF — перечни вузов и колледжей ТЕКСТОМ (03.12.2026).
 *
 * Остальные листы PDF — картинки (html2canvas, exportPdf.js). Перечни — ~700 организаций с логотипами, адресами
 * и контактами на ~30 листах: картинкой это десятки мегабайт, и текст в них нельзя найти. Здесь они рисуются
 * средствами jsPDF настоящим текстом — шрифтом КП (Neo Sans), с той же раскладкой и размерами, что на странице
 * КП (KpEduAppendix.vue, composables/eduAppendix.js): чёткий при любом увеличении, клиент находит свой вуз
 * поиском по файлу; телефоны, почта и сайты — ссылки. Логотипы — JPEG 96 × 96 из public/edu-logos (~1,5 МБ все).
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
import slDark from '../assets/kp/sl-logo-dark.svg';
import { soft, softAddr, telOf } from './eduFormat.js';

const FONTS = [['NeoSans400', f400], ['NeoSans500', f500], ['NeoSans800', f800]];
const ASC = 0.765;   // базовая линия Neo Sans: 0,765 высоты буквы от верха (descent 0,235, без межстрочного зазора)
const BASE = import.meta.env.BASE_URL || '/';   // логотипы — в public/edu-logos

const C = {
  ink: '#213449', text: '#3B4A60', muted: '#6E7E8E', faint: '#A7B3C3', navy: '#1D3650', green: '#47903C',
  link: '#1E5AA8', frame: '#DDE4EC', cityLine: '#E6F1E3', headBg: '#F3F6FA', headLine: '#E3EAF2',
  rowLine: '#EEF2F7', tile: '#E3EAF2', tileBg: '#F6F9FC',
};
// Раскладка — как в KpEduAppendix.vue (px)
const L = {
  width: 1000,
  logoW: 140, topPadT: 2, topPadX: 4, topPadB: 14, topGap: 16,
  h2: 25, h2Lh: 1.15, total: 15,
  noteGap: 6, note: 12.5, noteLh: 1.45, noteW: 760,
  crumb: 12.5, crumbLh: 1.35,
  tableGap: 14,
  cols: [380, 230, 225, 165],          // название | адрес | контакты | сайт
  padX: 8, padY: 7, rowLine: 1,
  head: 11.5, headLh: 1.3,
  cityPadT: 12, city: 14.5, cityLh: 1.3, cityCount: 12.5, cityPadB: 5, cityLine: 2, cityCountGap: 8,
  logo: 32, logoR: 8, logoGap: 10, icon: 16,
  name: 12.5, nameLh: 1.3, sub: 11, subLh: 1.3, subGap: 1,
  text: 11.5, textLh: 1.35, lineGap: 2,
};
const LOGO_PX = 96;   // логотипы в public/edu-logos — 96 × 96: на листе 32 px, втрое крупнее места

// Значок вместо логотипа — как на вкладках (Icon.vue: cap, briefcase)
const ICONS = {
  vuz: '<path d="M2 9.5 12 4.5l10 5-10 5-10-5z"/><path d="M6 11.5v4.5c0 1.6 2.7 3.2 6 3.2s6-1.6 6-3.2v-4.5"/><path d="M22 9.5v5.5"/>',
  college: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V6a1.8 1.8 0 0 1 1.8-1.8h2.4A1.8 1.8 0 0 1 15 6v1.5"/>'
    + '<path d="M3.5 12.5h17"/><path d="M11 12.5h2"/>',
};
const svgUrl = (paths, px) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" stroke="${C.faint}"`
  + ` stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`)}`;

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

/** Логотип Standard Life — PNG в 4 раза крупнее места на листе. */
async function logoPng() {
  const img = new Image();
  img.src = slDark;
  await img.decode();
  const w = L.logoW * 4;
  const h = Math.round(w * img.naturalHeight / img.naturalWidth);
  return { data: await rasterOf(slDark, w, h, { type: 'image/png' }), h: L.logoW * h / w };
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

const words = (s) => s.match(/[^ ]+ */g) || [];                     // перенос — по пробелам
const phoneParts = (p) => p.match(/[^,]+(?:,\s*|$)/g) || [p];      // номер целиком, два номера — по запятой

/**
 * Дописать перечни в конец PDF: каждый — с нового листа.
 * @param {import('jspdf').jsPDF} pdf
 * @param {object[]} parts   appendixParts() из eduAppendix.js
 * @param {{ pageH: number, margin: number, pt: number, pageSize: [number, number],
 *           crumb: string, note: string, cols: string[], cont: string }} o
 *   pageH — высота содержимого листа в px вёрстки; margin — поля в px; pt — pt в 1 px;
 *   cols — подписи столбцов; cont — «продолжение» у города, перешедшего на следующий лист
 */
export async function drawEduAppendix(pdf, parts, o) {
  const paths = [...new Set(parts.flatMap((p) => p.groups.flatMap((g) => g.items.map((x) => x.logo))).filter(Boolean))];
  const [fonts, logo, logos, icons] = await Promise.all([
    loadFonts(), logoPng(), loadLogos(paths),
    Promise.all(Object.entries(ICONS).map(async ([k, d]) => [k, await rasterOf(svgUrl(d, 64), 64, 64, { bg: C.tileBg, type: 'image/png' })]))
      .then(Object.fromEntries),
  ]);
  for (const [name, data] of fonts) {
    pdf.addFileToVFS(`${name}.ttf`, data);
    pdf.addFont(`${name}.ttf`, name, 'normal');
  }
  const S = (px) => px * o.pt;                    // размер, px → pt
  const X = (px) => S(o.margin + px);             // координата на листе (с полями)
  const font = (name, size, color) => { pdf.setFont(name, 'normal'); pdf.setFontSize(S(size)); pdf.setTextColor(color); };
  const width = (s) => pdf.getTextWidth(s) / o.pt;   // ширина строки текущим шрифтом, px
  // базовая линия строки высотой lh (px) шрифтом size, верх строки — top
  const base = (top, size, lh) => top + (lh - size) / 2 + ASC * size;
  const hline = (top, h, color) => {
    pdf.setDrawColor(color); pdf.setLineWidth(S(h));
    pdf.line(X(0), X(top + h / 2), X(L.width), X(top + h / 2));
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
  // Ячейка: блоки (название, строка адреса, телефон, почта, сайт) → строки и высота (для разрывов листов)
  const cell = (blocks, w) => {
    const lines = [];
    let h = 0;
    blocks.forEach((b, i) => {
      if (i) h += b.gap ?? L.lineGap;
      font(b.font, b.size, b.color);
      const lh = b.size * b.lh;
      for (const s of wrap(b.pieces, w)) { lines.push({ ...b, s, top: h, lh }); h += lh; }
    });
    return { lines, h };
  };
  const T = (pieces, color = C.text, url = '') => ({ pieces, font: 'NeoSans400', size: L.text, lh: L.textLh, color, url });
  const DASH = T(['—'], C.faint);
  const colX = L.cols.map((_, i) => L.cols.slice(0, i).reduce((a, b) => a + b, 0));
  const inner = (i) => L.cols[i] - 2 * L.padX;

  // строка таблицы — как на вкладках «Вузы» / «Колледжи»
  const rowOf = (x) => {
    const org = cell([
      { pieces: words(x.name), font: 'NeoSans500', size: L.name, lh: L.nameLh, color: C.ink },
      ...(x.sub ? [{ pieces: words(x.sub), font: 'NeoSans400', size: L.sub, lh: L.subLh, color: C.muted, gap: L.subGap }] : []),
    ], inner(0) - L.logo - L.logoGap);
    const addr = [...x.address.map((a) => T(softAddr(a).flatMap(words))), ...(x.region ? [T(words(x.region), C.muted)] : [])];
    const cont = [
      ...x.phones.map((p) => T(phoneParts(p), C.link, `tel:${telOf(p)}`)),
      ...x.emails.map((e) => T(soft(e), C.link, `mailto:${e}`)),
    ];
    const site = x.sites.map((s) => T(soft(s.text), C.link, s.href));
    const cells = [org, cell(addr.length ? addr : [DASH], inner(1)), cell(cont.length ? cont : [DASH], inner(2)),
      cell(site.length ? site : [DASH], inner(3))];
    return { x, cells, h: L.padY * 2 + Math.max(L.logo, ...cells.map((c) => c.h)) + L.rowLine };
  };

  let y = 0;
  const newPage = () => { pdf.addPage(o.pageSize, 'portrait'); y = 0; };

  const drawCell = (c, x0, top) => {
    for (const ln of c.lines) {
      font(ln.font, ln.size, ln.color);
      pdf.text(ln.s, X(x0), X(base(top + ln.top, ln.size, ln.lh)));
      if (ln.url) pdf.link(X(x0), X(top + ln.top), S(width(ln.s)), S(ln.lh), { url: ln.url });
    }
  };
  // логотип в рамке 1 px со скруглёнными углами (object-fit: contain, как на вкладках); нет логотипа — значок
  const drawLogo = (x, kind, x0, top) => {
    const s = L.logo, r = L.logoR;
    const img = x.logo && logos.get(x.logo);
    pdf.setFillColor(img ? '#FFFFFF' : C.tileBg);
    pdf.roundedRect(X(x0), X(top), S(s), S(s), S(r), S(r), 'F');
    if (img) {
      pdf.saveGraphicsState();
      pdf.roundedRect(X(x0 + 1), X(top + 1), S(s - 2), S(s - 2), S(r - 1), S(r - 1), null);
      pdf.clip();
      pdf.discardPath();
      pdf.addImage(img, 'JPEG', X(x0 + 1), X(top + 1), S(s - 2), S(s - 2), x.logo);
      pdf.restoreGraphicsState();
    } else {
      const k = (s - L.icon) / 2;
      pdf.addImage(icons[kind], 'PNG', X(x0 + k), X(top + k), S(L.icon), S(L.icon), `edu-icon-${kind}`);
    }
    pdf.setDrawColor(C.tile); pdf.setLineWidth(S(1));
    pdf.roundedRect(X(x0 + 0.5), X(top + 0.5), S(s - 1), S(s - 1), S(r - 0.5), S(r - 0.5), 'S');
  };
  const drawRow = (row, kind) => {
    const top = y + L.padY;
    drawLogo(row.x, kind, L.padX, top);
    drawCell(row.cells[0], L.padX + L.logo + L.logoGap, top);
    for (let i = 1; i < row.cells.length; i += 1) drawCell(row.cells[i], colX[i] + L.padX, top);
    hline(y + row.h - L.rowLine, L.rowLine, C.rowLine);
    y += row.h;
  };
  // шапка таблицы — вверху каждого листа перечня
  const headH = L.padY * 2 + L.head * L.headLh;
  const drawHead = () => {
    pdf.setFillColor(C.headBg);
    pdf.rect(X(0), X(y), S(L.width), S(headH), 'F');
    font('NeoSans500', L.head, C.text);
    o.cols.forEach((label, i) => pdf.text(label, X(colX[i] + L.padX), X(base(y + L.padY, L.head, L.head * L.headLh))));
    y += headH;
    hline(y, 1, C.headLine);
    y += 1;
  };
  // город: название и число организаций; на следующем листе — «Алматы  продолжение»
  const cityLh = L.city * L.cityLh;
  const cityH = L.cityPadT + cityLh + L.cityPadB + L.cityLine;
  const drawCity = (g, cont) => {
    y += L.cityPadT;
    const cb = base(y, L.city, cityLh);
    font('NeoSans800', L.city, C.navy);
    pdf.text(g.label, X(0), X(cb));
    const cw = width(g.label);
    if (cont) font('NeoSans400', L.cityCount, C.muted);
    else font('NeoSans800', L.cityCount, C.green);
    pdf.text(cont ? o.cont : String(g.count), X(cw + L.cityCountGap), X(cb));
    y += cityLh + L.cityPadB;
    hline(y, L.cityLine, C.cityLine);
    y += L.cityLine;
  };

  for (const part of parts) {
    newPage();
    // ── полоса: логотип слева, «Приложение к коммерческому предложению» справа ──
    pdf.addImage(logo.data, 'PNG', X(L.topPadX), X(L.topPadT), S(L.logoW), S(logo.h), 'sl-logo-dark');
    font('NeoSans500', L.crumb, C.muted);
    const crumbLh = L.crumb * L.crumbLh;
    pdf.text(o.crumb, X(L.width - L.topPadX), X(base(L.topPadT + (logo.h - crumbLh) / 2, L.crumb, crumbLh)), { align: 'right' });
    y = L.topPadT + logo.h + L.topPadB;
    pdf.setDrawColor(C.frame); pdf.setLineWidth(S(1));
    pdf.line(X(0), X(y + 0.5), X(L.width), X(y + 0.5));
    y += 1 + L.topGap;
    // ── заголовок и число ──
    const h2Lh = L.h2 * L.h2Lh;
    const h2Base = base(y, L.h2, h2Lh);
    font('NeoSans800', L.h2, C.navy);
    pdf.text(part.title, X(0), X(h2Base), { charSpace: S(-0.02 * L.h2) });
    font('NeoSans800', L.total, C.green);
    pdf.text(`${part.total} ${part.word}`, X(L.width), X(h2Base), { align: 'right' });
    y += h2Lh + L.noteGap;
    // ── пояснение ──
    font('NeoSans400', L.note, C.muted);
    const noteLh = L.note * L.noteLh;
    // тире не начинает строку (в вёрстке так переносит браузер)
    for (const s of pdf.splitTextToSize(o.note.replace(/ —/g, ' —'), S(L.noteW))) {
      pdf.text(s, X(0), X(base(y, L.note, noteLh)));
      y += noteLh;
    }
    y += L.tableGap;
    drawHead();

    // ── города ──
    for (const g of part.groups) {
      const rows = g.items.map(rowOf);
      // город — вместе с первой строкой
      if (y + cityH + rows[0].h > o.pageH) { newPage(); drawHead(); }
      drawCity(g, false);
      rows.forEach((row, i) => {
        if (i > 0 && y + row.h > o.pageH) { newPage(); drawHead(); drawCity(g, true); }
        drawRow(row, part.kind);
      });
    }
  }
}
