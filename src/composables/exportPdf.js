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
 *   6. Рамка изолирована от страницы (03.12.2026): в неё копируются только стили калькулятора, а
 *      html2canvas (отдельная сборка) работает внутри неё — шрифты меряет там же, где разложен
 *      текст. Иначе расширения браузера и чужие стили меняли файл у одних пользователей и не
 *      меняли у других.
 *      Лист, на который ушли только поля и низ рамки карточки (текст кончился на прошлом
 *      листе), не добавляется (02.12.2026).
 *   7. Рисуется частями (03.12.2026): КП и расчёт — каждая часть отдельно и не больше нескольких
 *      листов за раз. Холст браузера не может быть выше 32 767 px (а в Safari на iPhone — больше
 *      ~16,7 млн px площади); с длинным графиком взносов листы одним холстом к нему подходили.
 *   8. Приложение — перечни вузов и колледжей с логотипами, адресами и контактами (какие отмечены
 *      галочками «Вузы» / «Колледжи» на странице КП) — в конце файла и не картинкой, а текстом: composables/pdfAppendix.js.
 *
 * ⚠️ html2canvas рисует <svg> плохо: без внешних CSS (цвета, толщины) и с ошибками масштаба.
 *    Поэтому в копии каждый <svg> заменён картинкой <img src="data:image/svg+xml…">
 *    с уже вписанными цветами — картинки html2canvas масштабирует правильно.
 * ⚠️ В iframe — только копии стилей страницы и CSSOM (el.style): строгий CSP сайта
 *    новые <style> не пропускает.
 */
import { loadKpFonts, KP_FONT_FACES } from './kpFonts.js';
import { refitText } from '../directives/fitText.js';
import { loadEduLists } from './eduLists.js';
import { appendixParts } from './eduAppendix.js';
import { useI18n } from '../i18n/index.js';
// html2canvas — отдельной сборкой (UMD): она загружается в саму рамку с копией (см. mountInFrame)
import H2C_URL from 'html2canvas/dist/html2canvas.min.js?url';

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
/** Лист для предпросмотра на странице КП: содержимое PAGE_W × PAGE_H, поля MARGIN (px вёрстки). */
export const SHEET = { W: PAGE_W, H: PAGE_H, MARGIN };

/**
 * Блоки листов расчёта — конструктор КП (04.12.2026, пользователь: «каждый блок добавить или исключить»):
 * ключ (kpInfo.blocks) → что убрать из копии для PDF. Таблицы — панели вкладок с data-kp (InsuranceCalculator).
 */
const CALC_BLOCKS = {
  cSums: '.hero',
  cStructure: '.card.structure',
  cChart: '.card.chart',
  cCoverage: '.card.coverage',
  cSchedule: '[data-kp="cSchedule"]',
  cSurrender: '[data-kp="cSurrender"]',
  cPayments: '[data-kp="cPayments"]',
};
export const CALC_KEYS = Object.keys(CALC_BLOCKS);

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

/**
 * Текст — ровно на базовую линию, как его раскладывает браузер (03.12.2026).
 * html2canvas ставит ctx.textBaseline = 'bottom' и рисует на «верх строки + базовая линия + 1 px».
 * Но 'bottom' — это линия нижних выносных (descent): в Chrome текст выходил выше своего места
 * на высоту выносных минус 1 px — у суммы 40 px на 8–9 px, у строки 13 px на 2 px; в других
 * браузерах и шрифтах — ещё больше. У пользователя «10 038 768 ₸» наезжала на подпись карточки.
 * Пока html2canvas рисует, вывод текста переводится на 'alphabetic' с y − 1 — это и есть
 * базовая линия из вёрстки. Маркеров списков (там у html2canvas свой расчёт) в PDF нет.
 */
async function withExactBaseline(win, run) {
  const P = win.CanvasRenderingContext2D.prototype;   // холст html2canvas — в окне рамки
  const fill = P.fillText, stroke = P.strokeText;
  const wrap = (orig) => function exact(text, x, y, ...rest) {
    if (this.textBaseline !== 'bottom') return orig.call(this, text, x, y, ...rest);
    this.textBaseline = 'alphabetic';
    try { return orig.call(this, text, x, y - 1, ...rest); } finally { this.textBaseline = 'bottom'; }
  };
  P.fillText = wrap(fill);
  P.strokeText = wrap(stroke);
  try { return await run(); } finally { P.fillText = fill; P.strokeText = stroke; }
}

/**
 * html2canvas раскладывает свою копию документа ещё раз, и шрифт КП (font-display: swap) в ней
 * грузится заново. Сам html2canvas ждёт только fonts.ready, а он бывает готов раньше, чем шрифт
 * запрошен, — тогда часть текста раскладывается запасным шрифтом. Ждём шрифты явно (onclone).
 */
async function waitCloneFonts(doc) {
  if (!doc.fonts) return;
  await Promise.all(KP_FONT_FACES.map(([font, text]) => doc.fonts.load(font, text).catch(() => [])));
  await doc.fonts.ready;
}

/**
 * Копия «как при печати»: обёртка .pdf-root = [КП] + [рамка расчёта].
 * calcOff — выключенные блоки листов расчёта (CALC_KEYS); выключены все — листов расчёта нет.
 */
function buildPrintableCopy(frame, { calcOff = [] } = {}) {
  // Листы расчёта — в виде для PDF (.app-frame.pdf-calc, styles/pdf-calc.css; макеты пользователя 04.12.2026).
  // Класс — и у живой рамки, пока снимаются стили рисунков: цвета значков (currentColor) берутся из её
  // вычисленных стилей. Снимается в той же задаче — экран между этим не перерисовывается.
  frame.classList.add('pdf-calc');
  let copy;
  try {
    copy = frame.cloneNode(true);   // с классом pdf-calc
    inlineSvgStyles(frame, copy);
  } finally {
    frame.classList.remove('pdf-calc');
  }
  // ── Файл не зависит от экрана, с которого его скачали (03.12.2026: «тексты, объекты не так стоят») ──
  // График: вместо экранного (на телефоне — с повёрнутыми годами, на большом мониторе — крошечный)
  // рисунок для PDF (650 × 310), всегда в компьютерном виде (AccumulationChart, .chart-svg--print)
  copy.querySelectorAll('.chart-svg:not(.chart-svg--print)').forEach((s) => s.remove());
  copy.querySelectorAll('.chart-svg--print').forEach((s) => { s.style.display = 'block'; });
  // «Обзор» — в одну колонку: раскрытый расчёт «Из чего складывается сумма» на всю ширину, под ним график
  copy.querySelectorAll('.overview').forEach((o) => { o.style.gridTemplateColumns = 'minmax(0, 1fr)'; });
  // кнопки подсказок «i» — для экрана; в файле нажать их нельзя
  copy.querySelectorAll('.info-wrap').forEach((el) => el.remove());
  // Мягкие тени карточек и значков html2canvas рисует с ошибкой: в масштабе 1 тень ложилась светлым
  // прямоугольником внутрь карточки «Сумма на образование» (03.12.2026, снимок пользователя).
  // В файле они почти не видны — убираем. Внутренние тени-линии таблиц (inset) остаются.
  copy.style.setProperty('--shadow', 'none');
  copy.querySelectorAll('.part-ic').forEach((el) => { el.style.boxShadow = 'none'; });
  // состояние наведения на графике в файл не попадает
  copy.querySelectorAll('.col').forEach((g) => { g.classList.remove('dim'); g.style.opacity = '1'; });
  // Как при печати: без формы, вкладок, кнопок шапки и подсказок
  copy.querySelectorAll('.left, .tabs, .tabs-bar, .actions, .recalc-btn, .tgl-chev, .tip, .band').forEach((el) => el.remove());
  // полоса с названием на экране скрыта (02.12.2026), в файле — заголовок листов расчёта;
  // под ней — дисклеймер-плашка, как на экране
  copy.querySelectorAll('.app-header').forEach((h) => { h.style.display = 'flex'; });
  const layout = copy.querySelector('.layout');
  if (layout) layout.style.gridTemplateColumns = 'minmax(0, 1fr)';
  copy.querySelectorAll('.tab-panel--noprint').forEach((p) => p.remove());   // «Вузы», «Колледжи» — справочник, не расчёт
  copy.querySelectorAll('.tab-panel').forEach((p) => { p.style.display = 'block'; p.style.marginBottom = '14px'; });
  copy.querySelectorAll('.table-wrap').forEach((w) => { w.style.maxHeight = 'none'; w.style.overflow = 'visible'; });
  copy.querySelectorAll('.sbreak').forEach((b) => { b.style.display = 'block'; b.style.opacity = '1'; });
  // «Из чего складывается сумма» — в файле всегда раскрыта, как бы ни было на экране; стрелки
  // раскрытия в файле не нужны (03.12.2026, заказчик: «в КП показывать раскрытым»)
  copy.querySelectorAll('.structure .part').forEach((p) => p.classList.add('open'));
  copy.querySelectorAll('.structure .part-how').forEach((h) => { h.style.display = ''; });
  copy.querySelectorAll('.structure .part-chev').forEach((c) => c.remove());
  copy.querySelectorAll('svg').forEach(svgToImg);
  // График на странице растянут на свою область (position: absolute, размер — по
  // окну); в файле — обычная картинка по ширине карточки со своими пропорциями.
  copy.querySelectorAll('.plot').forEach((p) => { p.style.minHeight = '0'; p.style.aspectRatio = 'auto'; });
  copy.querySelectorAll('img.chart-svg').forEach((img) => {
    img.style.position = 'static'; img.style.width = '100%'; img.style.height = 'auto';
  });
  // конструктор КП: выключенные блоки расчёта — вон; «Обзор» без карточек — без пустой панели
  for (const k of calcOff) copy.querySelectorAll(CALC_BLOCKS[k] || '#none').forEach((el) => el.remove());
  copy.querySelectorAll('[data-kp="overview"]').forEach((el) => { if (!el.querySelector('.card')) el.remove(); });
  const calcOn = CALC_KEYS.some((k) => !calcOff.includes(k));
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
    // блоки КП — подряд (конструктор КП, 04.12.2026): что не помещается — целиком на следующий лист (paginate,
    // .kp-avoid); со всеми блоками выходят те же три листа, что по макетам
    doc.appendChild(kp);
    copy.classList.add('pdf-break');
  }
  // приложение (перечни вузов и колледжей) — в PDF текстом, не этой копией (п. 8)
  copy.querySelector('.kp-appx')?.remove();
  if (calcOn) doc.appendChild(copy);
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
  // Только стили калькулятора. Чужие <style> (их добавляют расширения браузера и т. п.) раньше тоже
  // копировались и меняли раскладку файла — у одних пользователей, а у других нет (03.12.2026:
  // у пользователя сумма наезжала на подпись, у меня — нет). Свои: в сборке — <link> этого же сайта,
  // при разработке — <style> от Vite (data-vite-dev-id).
  const own = (node) => {
    if (node.tagName === 'LINK') {
      try { return new URL(node.href, location.href).origin === location.origin; } catch { return false; }
    }
    return node.hasAttribute('data-vite-dev-id');
  };
  const loading = [];
  document.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
    if (!own(node)) return;
    const el = idoc.importNode(node, true);
    if (el.tagName === 'LINK') loading.push(new Promise((done) => { el.onload = done; el.onerror = done; }));
    idoc.head.appendChild(el);
  });
  // html2canvas — внутри рамки: там же он меряет шрифты (FontMetrics берёт document своего окна) и
  // создаёт холст. На основной странице мерить нельзя: её стили и расширения браузера сдвигали
  // базовую линию, и крупный текст рисовался выше своего места.
  loading.push(new Promise((done, fail) => {
    const sc = idoc.createElement('script');
    sc.src = H2C_URL;
    sc.onload = done;
    sc.onerror = () => fail(new Error('html2canvas не загрузился'));
    idoc.head.appendChild(sc);
  }));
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
  // крупные суммы (v-fit-text) — подогнать заново по ширине листа, а не окна, где нажали «Скачать»
  refitText(root);
  await Promise.all(Array.from(root.querySelectorAll('img')).map((img) => (img.decode ? img.decode().catch(() => {}) : null)));
  const win = iframe.contentWindow;
  return { iframe, root, win, html2canvas: win.html2canvas };
}

// Сколько первых строк таблицы держится на одном листе с заголовком карточки и шапкой таблицы
const MIN_HEAD_ROWS = 3;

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
  // Разрыв сразу под шапкой или после 1–2 строк — на новый лист вся карточка: заголовок, шапка и
  // строки вместе (03.12.2026: «График оплаты взносов» начинался внизу листа шапкой и одной строкой)
  if (!table.classList.contains('pdf-tail') && body === table.tBodies[0] && Array.prototype.indexOf.call(body.rows, tr) < MIN_HEAD_ROWS) {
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
  const keep = KEEP.join(', ');
  const units = Array.from(root.querySelectorAll(['.pdf-break', ...KEEP, '.card', 'tbody > tr'].join(', ')));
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
    if (el.classList.contains('card') && !el.matches(keep)) {
      // Карточка с таблицей: заголовок, шапка и первые строки — на одном листе. Разрыв между верхом
      // карточки и первой строкой строки не задевает, и раньше на листе оставалась полоска карточки,
      // а заголовок уходил на следующий (04.12.2026, листы расчёта по макетам).
      const table = Array.from(el.querySelectorAll('table')).find((t) => t.getBoundingClientRect().height > 0);
      const rows = table && table.tBodies[0] ? table.tBodies[0].rows : [];
      if (!rows.length) continue;
      const headBottom = rows[Math.min(MIN_HEAD_ROWS, rows.length) - 1].getBoundingClientRect().bottom - top0();
      const pageEnd = (Math.floor((top + 0.5) / PAGE_H) + 1) * PAGE_H;
      if (headBottom > pageEnd + 0.5 && headBottom - top <= PAGE_H) pushDown(el, pageEnd, topOf);
      continue;
    }
    if (r.height > PAGE_H - 2) continue;                     // выше листа — делится внутри
    const pageEnd = (Math.floor((top + 0.5) / PAGE_H) + 1) * PAGE_H;
    if (top + r.height <= pageEnd + 0.5) continue;           // помещается на лист
    if (el.tagName === 'TR') splitTable(el, pageEnd, topOf);
    else pushDown(el, pageEnd, topOf);
  }
}

// Предел холста (см. п. 7): сторона — 32 767 px в Chrome и Firefox; площадь — ~16,7 млн px в Safari на
// iPhone и iPad. Для остальных — 40 млн px (6 листов за раз): больше — лишняя память, меньше — дольше.
const IOS = typeof navigator !== 'undefined'
  && (/iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
const MAX_SIDE = 32000;
const MAX_AREA = IOS ? 16e6 : 40e6;

/** Части файла, каждая с нового листа: КП, расчёт (.pdf-break). */
function segmentsOf(root) {
  const breaks = Array.from(root.querySelectorAll('.pdf-break'));
  const first = root.firstElementChild;
  return first && !breaks.includes(first) ? [first, ...breaks] : breaks;
}

/**
 * Листы файла по порядку — каждая часть рисуется отдельно (html2canvas разбирает только её), длинная —
 * по нескольку листов за раз. onPage(canvas, y, h): лист — полоса холста от y высотой h.
 * Лист, на который ушли только поля и низ рамки (текст кончился раньше), не добавляется.
 */
async function renderSheets({ root, win, html2canvas }, scale, onPage) {
  const pagePx = Math.floor(PAGE_H * scale);
  const width = Math.round(PAGE_W * scale);
  const perCall = Math.max(1, Math.floor(Math.min(MAX_SIDE, MAX_AREA / width) / pagePx));
  const top0 = root.getBoundingClientRect().top;
  const segs = segmentsOf(root);
  const tops = segs.map((el) => el.getBoundingClientRect().top - top0);
  const rootH = root.getBoundingClientRect().height;
  for (let s = 0; s < segs.length; s++) {
    const el = segs[s];
    const height = (s + 1 < segs.length ? tops[s + 1] : rootH) - tops[s];
    if (height < 2) continue;                                // пустая часть (блоки выключены) — не лист
    let pages = Math.max(1, Math.ceil((height * scale - 4) / pagePx));     // хвост в пару px — не лист
    const lastText = contentBottom(el);
    if (lastText > 0) while (pages > 1 && lastText * scale <= (pages - 1) * pagePx + 1) pages--;
    for (let p0 = 0; p0 < pages; p0 += perCall) {
      const n = Math.min(perCall, pages - p0);
      const canvas = await withExactBaseline(win, () => html2canvas(el, {
        scale, backgroundColor: '#FFFFFF', logging: false, useCORS: true,
        x: 0, y: p0 * PAGE_H, width: PAGE_W, height: n * PAGE_H,
        windowWidth: PAGE_W, windowHeight: Math.ceil(PAGE_H), onclone: waitCloneFonts,
      }));
      for (let i = 0; i < n; i++) {
        const h = Math.min(pagePx, canvas.height - i * pagePx);
        if (h > 0) onPage(canvas, i * pagePx, h);
      }
      canvas.width = 0;                                      // освободить память холста
    }
  }
}

/**
 * Предпросмотр на странице КП (02.12.2026, заказчик: «показывай КП полностью»): листы РАСЧЁТА
 * ровно как в PDF — та же копия, iframe 1000 px, те же разрывы, — картинками. КП над ними —
 * живой KpDocument (меняется при вводе ФИО и менеджера). Расчёт в PDF начинается с нового
 * листа, поэтому его листы от длины КП не зависят.
 * @param {HTMLElement} frame  корневой элемент калькулятора (.app-frame)
 * Масштаб 2, как в PDF (03.12.2026): в масштабе 1 листы на экране Retina были мутными («ужасное
 * качество»), а тень карточки html2canvas рисовал прямоугольником.
 * @returns {Promise<string[]>} листы — data:image/jpeg, шириной 1000 × scale px
 */
export async function renderCalcPages(frame, { scale = 2, calcOff = [] } = {}) {
  await loadKpFonts();
  const doc = buildPrintableCopy(frame, { calcOff });
  doc.querySelector('.kp')?.remove();
  if (!doc.children.length) return [];                      // все блоки расчёта выключены
  const mounted = await mountInFrame(doc);
  try {
    paginate(mounted.root);
    const pagePx = Math.floor(PAGE_H * scale);
    const page = document.createElement('canvas');
    page.width = Math.round(PAGE_W * scale);
    page.height = pagePx;                                     // лист — всегда полной высоты, как в PDF
    const ctx = page.getContext('2d');
    const out = [];
    await renderSheets(mounted, scale, (canvas, y, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, page.width, pagePx);
      ctx.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
      out.push(page.toDataURL('image/jpeg', 0.92));
    });
    page.width = 0;                                           // освободить память холста
    return out;
  } finally {
    mounted.iframe.remove();
  }
}

/** Настройки перечней для drawEduAppendix / planEduAppendix — одни для файла и предпросмотра. */
export function appendixOptions(i18n, parts) {
  return {
    pageH: PAGE_H, margin: MARGIN, pt: PT, pageSize: [PDF_W, PDF_H],
    crumb: i18n.t('kp.appendixEyebrow'), note: i18n.t('kp.appendixNote'),
    cols: ['kp.appendixColAgr', 'kp.appendixColName', 'edu.address', 'edu.contacts', 'edu.site'].map((k) => i18n.t(k)),
    cont: i18n.t('kp.appendixCont'),
    agrDate: (date) => i18n.t('kp.appendixAgrDate', { date }),
    // плитки в шапке перечня — число вузов и колледжей, что приложены к КП (04.12.2026, макет)
    stats: parts.map((p) => ({ kind: p.kind, total: p.total, word: p.word })),
    orgs: (n) => i18n.tn('kp.appendixOrgs', n),
  };
}

/**
 * Предпросмотр приложения: на каких листах какие организации — тем же расчётом, что в файле (pdfAppendix.js).
 * @returns {Promise<{ parts: object[], plan: object[] }>}
 */
export async function planAppendix(lists, i18n, eduKinds) {
  const [{ jsPDF }, { planEduAppendix }] = await Promise.all([import('jspdf'), import('./pdfAppendix.js')]);
  const pdf = new jsPDF({ unit: 'pt', format: [PDF_W, PDF_H], orientation: 'portrait' });
  const parts = appendixParts(lists, i18n, eduKinds);
  return { parts, plan: await planEduAppendix(pdf, parts, appendixOptions(i18n, parts)) };
}

/**
 * @param {HTMLElement} frame  корневой элемент калькулятора (.app-frame)
 * @param {{ filename: string, eduKinds?: string[], calcOff?: string[] }} opts
 *   eduKinds — перечни в конце PDF: ['vuz', 'college'], один из них или [] (галочки на странице КП, kpEduKinds);
 *   calcOff — выключенные блоки листов расчёта (CALC_KEYS, конструктор КП)
 */
export async function downloadPdf(frame, { filename, eduKinds = [], calcOff = [] }) {
  const { jsPDF } = await import('jspdf');
  const extras = import('./pdfAppendix.js');                 // перечни и номера страниц (шрифт КП в файле)
  const appendix = eduKinds.length ? loadEduLists() : null;
  extras.catch(() => {});                                     // ошибку покажет await ниже, не «необработанной»
  appendix?.catch(() => {});
  // холст рисует шрифтом основной страницы — он должен быть загружен; картинки КП — тоже
  await Promise.all([
    loadKpFonts(),
    ...Array.from(frame.querySelectorAll('.kp img')).map((img) => (img.decode ? img.decode().catch(() => {}) : null)),
  ]);
  const mounted = await mountInFrame(buildPrintableCopy(frame, { calcOff }));
  try {
    paginate(mounted.root);
    const pdf = new jsPDF({ unit: 'pt', format: [PDF_W, PDF_H], orientation: 'portrait', compress: true });
    const page = document.createElement('canvas');
    page.width = Math.round(PAGE_W * SCALE);
    let n = 0;
    await renderSheets(mounted, SCALE, (canvas, y, h) => {
      page.height = h;
      const ctx = page.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, page.width, h);
      ctx.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
      if (n++ > 0) pdf.addPage([PDF_W, PDF_H], 'portrait');
      pdf.addImage(page.toDataURL('image/jpeg', 0.92), 'JPEG', MARGIN * PT, MARGIN * PT, INNER_W, h * INNER_W / canvas.width);
    });
    page.width = 0;                                           // освободить память холста
    const { drawEduAppendix, drawPageNumbers } = await extras;
    const i18n = useI18n();
    if (appendix) {
      const parts = appendixParts(await appendix, i18n, eduKinds);
      await drawEduAppendix(pdf, parts, appendixOptions(i18n, parts));
      // КП и расчёт выключены целиком — перечни с первого листа: пустой лист jsPDF — вон
      if (n === 0) pdf.deletePage(1);
    }
    // «Стр. N из X» — справа внизу каждого листа, последним (поверх всего)
    await drawPageNumbers(pdf, (no, total) => i18n.t('kp.pageOf', { n: no, total }), { pageW: PDF_W, pageH: PDF_H, right: MARGIN * PT });
    pdf.save(filename);
  } finally {
    mounted.iframe.remove();
  }
}
