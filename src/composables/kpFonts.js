/**
 * Фирменный шрифт коммерческого предложения — Neo Sans Pro (как в генераторе КП
 * «Пенсионный аннуитет»); знака ₸ в нём нет — его рисует маленький TengeSign.
 * Шрифты объявлены в KpDocument.vue (@font-face).
 *
 * ⚠️ КП на экране скрыто, поэтому браузер сам шрифты не загрузит:
 *    • при печати (Ctrl+P) ждать загрузку уже поздно — грузим заранее, как только
 *      появился расчёт (KpDocument, onMounted);
 *    • перед «Скачать в PDF» ждём их явно — иначе html2canvas нарисует текст
 *      запасным шрифтом.
 */
// [шрифт, пример текста] — для document.fonts.load (тот же список грузит и iframe PDF)
export const KP_FONT_FACES = [
  ['400 16px NeoSansPro', 'Аа'],
  ['500 16px NeoSansPro', 'Аа'],
  ['700 16px NeoSansPro', 'Аа'],
  ['800 16px NeoSansPro', 'Аа'],
  ['400 16px TengeSign', '₸'],
];

let pending = null;

export function loadKpFonts() {
  if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return Promise.resolve();
  if (!pending) {
    pending = Promise.all(KP_FONT_FACES.map(([font, text]) => document.fonts.load(font, text).catch(() => [])))
      .then(() => undefined);
  }
  return pending;
}
