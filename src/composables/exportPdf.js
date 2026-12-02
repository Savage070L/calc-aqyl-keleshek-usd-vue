/**
 * «Скачать PDF» — коммерческое предложение и расчёт одним файлом, в том же виде, что
 * при печати: КП (KpDocument) — первые листы, дальше расчёт без формы, вкладок и кнопок,
 * все вкладки (обзор и таблицы) раскрыты.
 *
 * Как устроено (переписано 30.11.2026: в PDF слипались слова и резались строки таблиц):
 *   1. Копия калькулятора «как при печати» — живая страница не меняется и не мигает.
 *   2. Копия раскладывается в невидимом iframe шириной ровно 1000 px, и html2canvas рисует
 *      её при той же ширине окна. Раньше (html2pdf) разрывы листов считались на самой
 *      странице, при ширине окна пользователя, а рисовалось при 1000 px: правила @media
 *      срабатывали по-разному, высоты не совпадали — строки таблиц резались пополам.
 *   3. Разрывы листов свои (paginate): неделимые блоки (блоки КП, карточки «Обзора»)
 *      переносятся целиком, таблицы — по строкам, шапка таблицы повторяется на новом листе.
 *   4. Весь текст — шрифтом КП (Neo Sans Pro, загружен заранее). html2canvas меряет слова
 *      в документе, а рисует их на холсте; системный шрифт (-apple-system) холст подменял
 *      другим, более широким — слова наезжали друг на друга и «слипались».
 *   5. Холст режется на листы A4 и собирается в PDF (jsPDF). Библиотеки — по нажатию.
 *      Лист, на который ушли только поля и низ рамки карточки (текст кончился на прошлом
 *      листе), не добавляется (02.12.2026).
 *
 * ⚠️ html2canvas рисует <svg> плохо: без внешних CSS (цвета, толщины) и с ошибками масштаба.
 *    Поэтому в копии каждый <svg> заменён картинкой <img src="data:image/svg+xml…">
 *    с уже вписанными цветами — картинки html2canvas масштабирует правильно.
 * ⚠️ В iframe — только копии стилей страницы и CSSOM (el.style): строгий CSP сайта
 *    новые <style> не пропускает.
 */
import { loadKpFonts, KP_FONT_FACES } from './kpFonts.js';

const PAGE_W = 1000;                                        // ширина содержимого листа, px
const MARGIN = 28;                                          // поля листа, px
const SCALE = 2;                                            // холст вдвое крупнее — чёткость
const PT = 0.75;                                            // 1 px = 0,75 pt
const PDF_W = (PAGE_W + MARGIN * 2) * PT;                   // 792 pt
const PDF_H = Math.round(PDF_W * 297 / 210);                // A4 — 1120 pt
const INNER_W = PDF_W - MARGIN * 2 * PT;                    // 750 pt
const INNER_H = PDF_H - MARGIN * 2 * PT;                    // 1078 pt
const PAGE_PX = Math.floor(PAGE_W * SCALE * INNER_H / INNER_W);   // высота листа на холсте
const PAGE_H = PAGE_PX / SCALE;                             // она же в px вёрстки (≈ 1437)

// Шрифт КП — для всего файла (см. п. 4)
const PDF_FONT = "'NeoSansPro', 'TengeSign', -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";

// Неделимые блоки: переносятся на новый лист целиком (если сами короче листа)
const KEEP = ['.kp-avoid', '.hero', '.card.structure', '.card.chart', '.card.coverage', '.srow', '.total-row', '.disclaimer', '.app-header'];

const SVG_PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap',
  'stroke-linejoin', 'stroke-dasharray', 'opacity', 'color', 'font-size', 'font-family', 'font-weight', 'text-anchor'];

function inlineSvgStyles(liveRoot, cloneRoot) {
  const live = liveRoot.querySelectorAll('svg, svg *');
  const copy = cloneRoot.querySelectorAll('svg, svg *');
  for (let i = 0; i < live.length && i < copy.length; i++) {
    const cs = getComputedStyle(live[i]);
    for (const p of SVG_PROPS) {
      const v = cs.getPropertyValue(p);
      if (v) copy[i].style.setProperty(p, v);
    }
  }
}

// <svg> → <img> с тем же классом, атрибутами области стилей Vue (data-v-…) и размером.
function svgToImg(svg) {
  const vb = svg.viewBox && svg.viewBox.baseVal;
  const w = svg.getAttribute('width') || (vb && vb.width) || 24;
  const h = svg.getAttribute('height') || (vb && vb.height) || 24;
  const src = svg.cloneNode(true);
  src.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  src.setAttribute('width', w);
  src.setAttribute('height', h);
  const img = document.createElement('img');
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(src))}`;
  for (const a of svg.attributes) {
    if (a.name === 'class' || a.name.startsWith('data-v-')) img.setAttribute(a.name, a.value);
  }
  if (svg.getAttribute('width')) img.setAttribute('width', w);    // значки — фиксированного размера
  if (svg.getAttribute('height')) img.setAttribute('height', h);
  img.style.cssText = svg.style.cssText;
  img.style.flexShrink = '0';
  img.alt = '';
  svg.replaceWith(img);
}

/** Копия «как при печати»: обёртка .pdf-root = [КП] + [рамка расчёта]. */
function buildPrintableCopy(frame) {
  const copy = frame.cloneNode(true);
  inlineSvgStyles(frame, copy);
  // состояние наведения на графике в файл не попадает
  copy.querySelectorAll('.col').forEach((g) => { g.classList.remove('dim'); g.style.opacity = '1'; });
  // Как при печати: без формы, вкладок, кнопок шапки и подсказок
  copy.querySelectorAll('.left, .tabs, .tabs-bar, .actions, .recalc-btn, .tgl-chev, .tip, .band').forEach((el) => el.remove());
  // полоса с названием на экране скрыта (02.12.2026), в файле — заголовок листов расчёта;
  // под ней — дисклеймер-плашка, как на экране
  copy.querySelectorAll('.app-header').forEach((h) => { h.style.display = 'flex'; });
  const layout = copy.querySelector('.layout');
  if (layout) layout.style.gridTemplateColumns = 'minmax(0, 1fr)';
  copy.querySelectorAll('.tab-panel').forEach((p) => { p.style.display = 'block'; p.style.marginBottom = '14px'; });
  copy.querySelectorAll('.table-wrap').forEach((w) => { w.style.maxHeight = 'none'; w.style.overflow = 'visible'; });
  copy.querySelectorAll('.sbreak').forEach((b) => { b.style.display = 'block'; b.style.opacity = '1'; });
  copy.querySelectorAll('svg').forEach(svgToImg);
  // График на странице растянут на свою область (position: absolute, размер — по
  // окну); в файле — обычная картинка по ширине карточки со своими пропорциями.
  copy.querySelectorAll('.plot').forEach((p) => { p.style.minHeight = '0'; p.style.aspectRatio = 'auto'; });
  copy.querySelectorAll('img.chart-svg').forEach((img) => {
    img.style.position = 'static'; img.style.width = '100%'; img.style.height = 'auto';
  });
  // суммы в крупных карточках «набегают» анимацией — в файл пишем итоговые значения
  copy.querySelectorAll('[data-final]').forEach((el) => { if (el.dataset.final) el.textContent = el.dataset.final; });
  // Размеры «от высоты окна» в файл не переносим: PDF всегда в компактном виде
  copy.style.setProperty('--tall', '0px');
  copy.style.width = `${PAGE_W}px`;
  copy.style.maxWidth = `${PAGE_W}px`;
  copy.style.margin = '0';
  copy.style.boxShadow = 'none';

  const doc = document.createElement('div');
  doc.className = 'pdf-root';
  doc.style.width = `${PAGE_W}px`;
  doc.style.background = '#FFFFFF';
  doc.style.fontFamily = PDF_FONT;
  // КП (на экране скрыто) — первые листы, расчёт — с нового листа
  const kp = copy.querySelector('.kp');
  if (kp) {
    kp.style.display = 'block';
    doc.appendChild(kp);
    copy.classList.add('pdf-break');
  }
  doc.appendChild(copy);
  return doc;
}

/** Невидимый iframe шириной в лист: та же ширина окна, что у html2canvas (см. п. 2). */
async function mountInFrame(doc) {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.tabIndex = -1;
  Object.assign(iframe.style, {
    position: 'fixed', left: `-${PAGE_W + 100}px`, top: '0', width: `${PAGE_W}px`, height: `${Math.ceil(PAGE_H)}px`,
    border: '0', opacity: '0', pointerEvents: 'none',
  });
  document.body.appendChild(iframe);
  const idoc = iframe.contentDocument;
  idoc.open();
  idoc.write('<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>');
  idoc.close();
  // классы <html> (embedded и т. п.) — те же, кроме блокировки прокрутки страницы КП
  idoc.documentElement.className = document.documentElement.className.replace(/\bkpb-open\b/g, '').trim();
  idoc.documentElement.lang = document.documentElement.lang || 'ru';
  const loading = [];
  document.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
    const el = idoc.importNode(node, true);
    if (el.tagName === 'LINK') loading.push(new Promise((done) => { el.onload = done; el.onerror = done; }));
    idoc.head.appendChild(el);
  });
  await Promise.all(loading);
  idoc.body.style.margin = '0';
  idoc.body.style.background = '#FFFFFF';
  const root = idoc.importNode(doc, true);
  idoc.body.appendChild(root);
  // html2canvas рисует цифры без моноширинных начертаний (tabular-nums) — меряем так же
  root.style.fontVariantNumeric = 'normal';
  root.querySelectorAll('*').forEach((el) => { el.style.fontVariantNumeric = 'normal'; });
  if (idoc.fonts) {
    await Promise.all(KP_FONT_FACES.map(([font, text]) => idoc.fonts.load(font, text).catch(() => [])));
    await idoc.fonts.ready;
  }
  await Promise.all(Array.from(root.querySelectorAll('img')).map((img) => (img.decode ? img.decode().catch(() => {}) : null)));
  return { iframe, root };
}

/** Сдвинуть блок вниз (margin-top), чтобы он начался ровно на отметке target. */
function pushDown(el, target, topOf) {
  const win = el.ownerDocument.defaultView;
  for (let i = 0; i < 4; i++) {
    const delta = target - topOf(el);
    if (Math.abs(delta) < 0.5) return;
    el.style.marginTop = `${parseFloat(win.getComputedStyle(el).marginTop) + delta}px`;
  }
}

/** Строка таблицы не помещается: она и все ниже — в новую таблицу с той же шапкой, на новый лист. */
function splitTable(tr, target, topOf) {
  const table = tr.closest('table');
  const body = tr.parentElement;
  // Разрыв сразу под шапкой — на новый лист вся карточка: заголовок, шапка и первая строка вместе
  if (!table.classList.contains('pdf-tail') && body === table.tBodies[0] && body.firstElementChild === tr) {
    pushDown(table.closest('.card') || table, target, topOf);
    return;
  }
  // ширины колонок — как у исходной таблицы, чтобы обе части совпадали
  const headRow = table.tHead ? table.tHead.rows[0] : body.rows[0];
  const widths = Array.from(headRow.cells).map((c) => c.getBoundingClientRect().width);
  const tableW = table.getBoundingClientRect().width;
  const tail = table.cloneNode(false);
  tail.classList.add('pdf-tail');
  if (table.tHead) tail.appendChild(table.tHead.cloneNode(true));
  const tbody = body.cloneNode(false);
  for (let n = tr; n;) { const next = n.nextElementSibling; tbody.appendChild(n); n = next; }
  tail.appendChild(tbody);
  for (let s = body.nextElementSibling; s;) { const next = s.nextElementSibling; if (s.tagName !== 'TFOOT') tail.appendChild(s); s = next; }
  if (table.tFoot) tail.appendChild(table.tFoot);           // «Итого» — в конце таблицы
  table.after(tail);
  for (const t of [table, tail]) {
    t.style.tableLayout = 'fixed';
    t.style.width = `${tableW}px`;
    const row = t.tHead ? t.tHead.rows[0] : t.tBodies[0] && t.tBodies[0].rows[0];
    if (row) Array.from(row.cells).forEach((c, i) => { if (widths[i]) c.style.width = `${widths[i]}px`; });
  }
  pushDown(tail, target, topOf);
}

/** Низ последнего текста или картинки копии, px вёрстки от её верха. Ниже — только поля и рамки. */
function contentBottom(root) {
  const doc = root.ownerDocument;
  const top0 = root.getBoundingClientRect().top;
  let bottom = 0;
  const range = doc.createRange();
  const walker = doc.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue.trim()) continue;
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.height) bottom = Math.max(bottom, r.bottom - top0);
  }
  root.querySelectorAll('img, canvas').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.height) bottom = Math.max(bottom, r.bottom - top0);
  });
  return bottom;
}

/** Разрывы листов: ни один неделимый блок и ни одна строка таблицы не режутся (см. п. 3). */
function paginate(root) {
  const top0 = () => root.getBoundingClientRect().top;
  const topOf = (el) => el.getBoundingClientRect().top - top0();
  const units = Array.from(root.querySelectorAll(['.pdf-break', ...KEEP, 'tbody > tr'].join(', ')));
  for (const el of units) {
    if (!el.isConnected) continue;
    const r = el.getBoundingClientRect();
    if (!r.height) continue;
    const top = r.top - top0();
    if (el.classList.contains('pdf-break')) {                // расчёт — с нового листа
      const rest = top % PAGE_H;
      if (rest > 0.5 && PAGE_H - rest > 0.5) pushDown(el, top - rest + PAGE_H, topOf);
      continue;
    }
    if (r.height > PAGE_H - 2) continue;                     // выше листа — делится внутри
    const pageEnd = (Math.floor((top + 0.5) / PAGE_H) + 1) * PAGE_H;
    if (top + r.height <= pageEnd + 0.5) continue;           // помещается на лист
    if (el.tagName === 'TR') splitTable(el, pageEnd, topOf);
    else pushDown(el, pageEnd, topOf);
  }
}

/**
 * @param {HTMLElement} frame  корневой элемент калькулятора (.app-frame)
 * @param {{ filename: string }} opts
 */
export async function downloadPdf(frame, { filename }) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
  // холст рисует шрифтом основной страницы — он должен быть загружен; картинки КП — тоже
  await Promise.all([
    loadKpFonts(),
    ...Array.from(frame.querySelectorAll('.kp img')).map((img) => (img.decode ? img.decode().catch(() => {}) : null)),
  ]);
  const { iframe, root } = await mountInFrame(buildPrintableCopy(frame));
  try {
    paginate(root);
    const lastText = contentBottom(root);
    const canvas = await html2canvas(root, {
      scale: SCALE, backgroundColor: '#FFFFFF', logging: false, useCORS: true,
      windowWidth: PAGE_W, windowHeight: Math.ceil(PAGE_H),
    });
    const pdf = new jsPDF({ unit: 'pt', format: [PDF_W, PDF_H], orientation: 'portrait', compress: true });
    const page = document.createElement('canvas');
    page.width = canvas.width;
    let pages = Math.max(1, Math.ceil((canvas.height - 4) / PAGE_PX));     // хвост в пару px — не лист
    // последний лист без текста (одни поля и низ карточки) — тоже не лист
    if (lastText > 0) while (pages > 1 && lastText * SCALE <= (pages - 1) * PAGE_PX + 1) pages--;
    for (let i = 0; i < pages; i++) {
      const h = Math.min(PAGE_PX, canvas.height - i * PAGE_PX);
      page.height = h;
      const ctx = page.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, page.width, h);
      ctx.drawImage(canvas, 0, i * PAGE_PX, canvas.width, h, 0, 0, canvas.width, h);
      if (i > 0) pdf.addPage([PDF_W, PDF_H], 'portrait');
      pdf.addImage(page.toDataURL('image/jpeg', 0.9), 'JPEG', MARGIN * PT, MARGIN * PT, INNER_W, h * INNER_W / canvas.width);
    }
    canvas.width = 0; page.width = 0;                        // освободить память холстов
    pdf.save(filename);
  } finally {
    iframe.remove();
  }
}
