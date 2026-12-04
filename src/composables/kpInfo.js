/**
 * Данные коммерческого предложения, которые вводят на странице «Коммерческое
 * предложение» (KpBuilder.vue) перед скачиванием PDF или печатью:
 * ФИО страхователя и контакты менеджера. Всё необязательно.
 * edu.vuz / edu.college — включать ли в КП вузы и колледжи (03.12.2026, «сделай опциональным включение
 * ВУЗов и коллерджей… по умолчанию включены»): блок «Где можно учиться» и перечни в конце PDF (KpEduAppendix).
 * Не запоминаются: при каждом открытии калькулятора — снова включены.
 * blocks — конструктор КП (04.12.2026, пользователь: «пусть КП будет как конструктор: каждый блок добавить или
 * исключить, так же как вузы и колледжи»): блоки трёх листов КП и листов расчёта; тоже не запоминаются.
 *
 * Общее состояние для KpBuilder (ввод, предпросмотр) и KpDocument (PDF, печать).
 * Контакты менеджера запоминаются в этом браузере (localStorage) — менеджер вводит
 * их один раз; ФИО страхователя — нет: у каждого клиента своё.
 *
 * QR-коды: WhatsApp менеджера (wa.me + короткое сообщение) и страница продукта
 * (config.productUrl). Рисуются в SVG — чёткие и в печати, и в PDF.
 */
import { reactive, computed, watch } from 'vue';
import qrcode from 'qrcode-generator';
import { getProductConfig } from '../core/api.js';
import { useI18n } from '../i18n/index.js';

const KEY = 'aqyl-kp-manager';
const MANAGER_FIELDS = ['managerName', 'managerPhone', 'waSame', 'managerWa', 'managerEmail'];

function loadSaved() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};   // приватный режим, запрет хранилища — просто без запоминания
  }
}
const saved = loadSaved();

export const kpInfo = reactive({
  client: '',
  managerName: typeof saved.managerName === 'string' ? saved.managerName : '',
  managerPhone: typeof saved.managerPhone === 'string' ? saved.managerPhone : '',
  waSame: saved.waSame !== false,
  managerWa: typeof saved.managerWa === 'string' ? saved.managerWa : '',
  managerEmail: typeof saved.managerEmail === 'string' ? saved.managerEmail : '',
  edu: { vuz: true, college: true },
  blocks: {},   // ниже — все блоки включены
  // обращение к клиенту (04.12.2026, пользователь: «мы в КП совсем не обращаемся к клиенту — давай поле»);
  // пусто — по умолчанию: «Уважаемый Арман Сейтов! Мы подготовили для Вас…» (kpGreeting). Не запоминается
  greetText: '',
});

/**
 * Состав КП — группы и блоки в порядке листов. Ключи листов КП — для KpDocument.vue (v-if у секций),
 * расчёта — для exportPdf.js (CALC_BLOCKS: что убрать из копии) и печати (классы kp-off-* у рамки).
 */
export const KP_GROUPS = [
  { key: 'sheet1', blocks: ['cover', 'greet', 'sum', 'how', 'keys', 'about'] },
  { key: 'sheet2', blocks: ['p2head', 'mission', 'protect', 'sa', 'pay'] },
  { key: 'sheet3', blocks: ['grant', 'where', 'contact', 'note'] },
  { key: 'calc', blocks: ['cSums', 'cStructure', 'cChart', 'cCoverage', 'cSchedule', 'cSurrender', 'cPayments'] },
];
KP_GROUPS.forEach((g) => g.blocks.forEach((b) => { kpInfo.blocks[b] = true; }));

/** Листы КП, в которых остался хоть один блок: [лист 1, лист 2, лист 3]. */
export const kpSheetsOn = computed(() => KP_GROUPS.slice(0, 3).map((g) => g.blocks.some((b) => kpInfo.blocks[b])));
/** Выключенные блоки листов расчёта (ключи CALC_KEYS в exportPdf.js). */
export const kpCalcOff = computed(() => KP_GROUPS[3].blocks.filter((b) => !kpInfo.blocks[b]));

/** Какие перечни включены в КП: ['vuz', 'college'] — по умолчанию оба, [] — КП без вузов и колледжей. */
export const kpEduKinds = computed(() => ['vuz', 'college'].filter((k) => kpInfo.edu[k]));
/**
 * Обращение к клиенту: { head, body } — «Уважаемый Арман Сейтов!» (жирным) и текст.
 * Своё (поле на странице КП): если начинается с «…!», это начало — жирным. Иначе — по умолчанию:
 * по ФИО страхователя и полу родителя («Уважаемая …» / «Уважаемый …»), без ФИО — «Уважаемый (-ая) клиент!».
 * own: false — только по умолчанию (подсказка в пустом поле).
 */
export function kpGreeting(t, { gender, product, own = true }) {
  const text = own ? kpInfo.greetText.trim() : '';
  if (text) {
    const m = /^([^!.?\n]{2,80}!)\s*([\s\S]*)$/.exec(text);
    return m ? { head: m[1], body: m[2] } : { head: '', body: text };
  }
  const name = kpInfo.client.trim();
  return {
    head: name ? t(gender === 'female' ? 'kp.greetingF' : 'kp.greetingM', { name }) : t('kp.greeting'),
    body: t('kp.greetText', { product }),
  };
}

/** В файле есть хоть что-то: блок КП, расчёта или перечень. */
export const kpHasContent = computed(() => Object.values(kpInfo.blocks).some(Boolean) || kpEduKinds.value.length > 0);

watch(() => MANAGER_FIELDS.map((k) => kpInfo[k]), () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(MANAGER_FIELDS.map((k) => [k, kpInfo[k]]))));
  } catch { /* хранилище недоступно — не запоминаем */ }
});

/** Номер → цифры с кодом страны: «8 701 …» и «701 …» → «7701…». Пусто, если на номер не похоже. */
export function phoneDigits(s) {
  let d = String(s || '').replace(/\D/g, '');
  if (d.length === 11 && d[0] === '8') d = `7${d.slice(1)}`;
  if (d.length === 10) d = `7${d}`;
  return d.length >= 11 && d.length <= 15 ? d : '';
}

/** «+7 701 234 56 78»; номер другого формата — как ввели. */
export function phoneText(s) {
  const d = phoneDigits(s);
  if (d.length === 11 && d[0] === '7') return `+7 ${d.slice(1, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9)}`;
  return d ? `+${d}` : String(s || '').trim();
}

/** QR → SVG (data URL). Тёмные модули — строками-полосами: файл в несколько раз меньше. */
export function qrSvg(text, { dark = '#1D3650', light = '#FFFFFF', margin = 2 } = {}) {
  // «Q» — 25 % на ошибки: в КП поверх центра значок (~6 % площади, 04.12.2026). «H» плотнее — код WhatsApp
  // с длинным текстом сообщения в 112 px уже не читался; «Q» — читается и со значком (проверено распознаванием)
  const qr = qrcode(0, 'Q');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const size = n + margin * 2;
  let d = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!qr.isDark(r, c)) continue;
      let len = 1;
      while (c + len < n && qr.isDark(r, c + len)) len++;
      d += `M${c + margin} ${r + margin}h${len}v1h-${len}z`;
      c += len - 1;
    }
  }
  // собственный размер ×8 — html2canvas растрирует картинку по нему, иначе QR в PDF мутный
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size * 8}" height="${size * 8}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">`
    + `<rect width="${size}" height="${size}" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const cfg = getProductConfig();
const { t } = useI18n();

export const kpWaDigits = computed(() => phoneDigits(kpInfo.waSame ? kpInfo.managerPhone : kpInfo.managerWa));
export const kpWaLink = computed(() => (kpWaDigits.value
  ? `https://wa.me/${kpWaDigits.value}?text=${encodeURIComponent(t('kp.waText', { product: cfg.productTitle }))}`
  : ''));
export const kpQrWa = computed(() => (kpWaLink.value ? qrSvg(kpWaLink.value) : ''));
export const kpQrProduct = computed(() => (cfg.productUrl ? qrSvg(cfg.productUrl) : ''));
/** «standardlife.kz» — подпись под QR страницы продукта (полный адрес в узкую подпись не входит) */
export const kpProductUrlText = (cfg.productUrl || '').replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
