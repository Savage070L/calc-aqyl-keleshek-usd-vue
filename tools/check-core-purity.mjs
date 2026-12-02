/**
 * Сторож: в ядре расчёта не должно быть ничего от браузера и от Vue.
 * ⚠️ Нарушение ловится ЗДЕСЬ, а не в заявлении: там оно всплыло бы только
 *    в момент расчёта у клиента.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const DIRS = ['src/core', 'src/config'];
const BANNED = [
  [/from\s+['"]vue['"]/, 'импорт vue'],
  [/from\s+['"]\.\.\/i18n\//, 'импорт словарей переводов'],
  [/from\s+['"]\.\.\/composables\//, 'импорт слоя Vue'],
  [/\bwindow\./, 'обращение к window'],
  [/\bdocument\./, 'обращение к document'],
  [/\blocalStorage\b/, 'обращение к localStorage'],
  [/\bnavigator\./, 'обращение к navigator'],
];

let bad = 0;
for (const dir of DIRS) {
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.js')) continue;
    const path = join(dir, f);
    const src = readFileSync(path, 'utf8');
    for (const [re, what] of BANNED) {
      if (re.test(src)) {
        console.error(`✗ ${path}: ${what}`);
        bad++;
      }
    }
  }
}
if (bad) {
  console.error(`\nЯдро расчёта обязано оставаться чистым JS — его исполняет и заявление НСЖ.`);
  process.exit(1);
}
console.log('✓ ядро чистое: ни vue, ни браузерных объектов');
