/**
 * Списки вузов и колледжей — партнёров программы (src/data/edu-*.json, tools/edu/README.md).
 * Грузятся отдельными файлами и только когда нужны: вкладки «Вузы» / «Колледжи», окно «О продукте»,
 * приложение к КП. Один раз за сеанс — дальше из памяти.
 */
const loaders = {
  vuz: () => import('../data/edu-vuz.json'),
  college: () => import('../data/edu-college.json'),
};
const cache = {};

/** @param {'vuz'|'college'} kind */
export function loadEduList(kind) {
  if (!cache[kind]) cache[kind] = loaders[kind]().then((m) => m.default);
  return cache[kind];
}

/** Оба списка — для приложения к КП и PDF. */
export function loadEduLists() {
  return Promise.all([loadEduList('vuz'), loadEduList('college')]).then(([vuz, college]) => ({ vuz, college }));
}
