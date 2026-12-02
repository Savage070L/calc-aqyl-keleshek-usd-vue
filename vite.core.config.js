/**
 * Сборка ЯДРА РАСЧЁТА в один самодостаточный файл — `dist-core/gons-usd-core.js`.
 *
 * ⚠️ Как у Saqtau Senim / Invest: этот файл исполняет онлайн-заявление
 *    (Java/Jmix) через GraalJS. Формат IIFE выбран НАРОЧНО: движку не нужен
 *    ни резолвер модулей, ни файловая система — он выполняет один скрипт и
 *    берёт глобальный объект `GonsUsdCore` (calculate / calculateJson / validate).
 * ⚠️ В сборку НЕ ДОЛЖНО попасть ничего из vue/i18n — за этим следит
 *    tools/check-core-purity.mjs.
 *
 * Пересобрать: `npm run build:core`
 */
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    outDir: 'dist-core',
    emptyOutDir: true,
    // ⚠️ без минификации: файл читают люди при разборе расхождений в расчёте.
    minify: false,
    lib: {
      entry: 'src/core/api.js',
      name: 'GonsUsdCore',
      formats: ['iife'],
      fileName: () => 'gons-usd-core.js',
    },
  },
});
