<template>
  <!-- Вкладки «Вузы» / «Колледжи» (02.12.2026): организации, с которыми АО «Финансовый центр»
       заключил соглашение в сфере ГОНС. Таблица — по PDF «Финансового центра», без реквизитов и
       индекса; адрес, контакты (телефоны, почта) и сайт — отдельными столбцами (просьбы заказчика).
       Над таблицей — поиск и кнопки ВСЕХ городов: первые по числу организаций сразу, остальные —
       «Ещё»; сёла и посёлки — одной кнопкой. Данные: tools/edu/build-edu-lists.py → src/data/edu-*.json.
       02.12.2026: логотипы и НОВЫЕ контакты с vipusknik.kz / univision.kz — добавлены к данным PDF,
       а не вместо них (tools/edu/README.md). Поиск — и по сокращениям / нынешним названиям
       (КБТУ, KBTU, СДУ, SDU, Satbayev University…) и латиницей. -->
  <section class="card edu" :class="`edu--${kind}`">
    <h3 class="card-title">
      <span class="ct-ico"><Icon :name="kind === 'vuz' ? 'cap' : 'briefcase'" :size="18" /></span>
      {{ t(`edu.${kind}Title`) }} <InfoTooltip v-bind="tip(kind)" />
    </h3>

    <label class="edu-search">
      <Icon name="search" :size="17" :stroke="2" />
      <input v-model="query" type="search" :placeholder="t('edu.search')" :aria-label="t('edu.search')" autocomplete="off" />
      <button v-if="query" type="button" class="edu-clear" :aria-label="t('edu.reset')" @click="query = ''">
        <Icon name="close" :size="14" :stroke="2.4" />
      </button>
    </label>

    <!-- Кнопки городов (03.12.2026): первые 12 сразу, кнопка «Другие города ▾» раскрывает остальные (по алфавиту)
         в этом же ряду и становится «Свернуть ▴» (пользователь: без всплывающего окна, «в том же поле»).
         Пунктирная «Ещё 13» была раньше — её попросили переделать. -->
    <div v-if="list.length" class="edu-chips" :class="{ 'edu-chips--all': allChips }" role="group" :aria-label="t('edu.cities')">
      <button type="button" class="edu-chip" :class="{ on: !city }" :aria-pressed="!city ? 'true' : 'false'" @click="pick('')">
        {{ t('edu.all') }} <span>{{ list.length }}</span>
      </button>
      <button v-for="c in visibleChips" :key="c.key" type="button" class="edu-chip" :class="{ on: city === c.key }"
              :aria-pressed="city === c.key ? 'true' : 'false'" @click="pick(c.key)">
        {{ c.label }} <span>{{ c.count }}</span>
      </button>
      <button v-if="hiddenChips.length" type="button" class="edu-chip edu-chip--menu" :class="{ open: allChips }"
              :aria-expanded="allChips ? 'true' : 'false'" @click="allChips = !allChips">
        {{ allChips ? t('edu.less') : t('edu.otherCities') }}
        <Icon name="chevron" :size="14" :stroke="2.4" class="edu-chip__chev" />
      </button>
    </div>
    <p v-if="query || city" class="edu-found">{{ t('edu.found', { n: shown.length }) }}</p>

    <div class="edu-wrap">
      <table class="edu-table">
        <thead>
          <tr>
            <th class="c-n">№</th>
            <th class="c-agr">{{ t('edu.agreement') }}</th>
            <th class="c-name">{{ t('edu.name') }}</th>
            <th class="c-addr">{{ t('edu.address') }}</th>
            <th class="c-cont">{{ t('edu.contacts') }}</th>
            <th v-if="siteColumn" class="c-site">{{ t('edu.site') }}</th>
            <th v-if="kind === 'vuz'" class="c-reg">{{ t('edu.region') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="x in shown" :key="x.n">
            <td class="c-n">{{ x.n }}</td>
            <td class="c-agr">№&nbsp;{{ x.agr }}<span class="c-date">{{ x.date }}</span></td>
            <td class="c-name">
              <div class="c-org">
                <img v-if="x.logo" :src="`${BASE}${x.logo}`" class="c-logo" alt="" loading="lazy" decoding="async" width="30" height="30" />
                <span v-else class="c-logo c-logo--none"><Icon :name="kind === 'vuz' ? 'cap' : 'briefcase'" :size="16" :stroke="2" /></span>
                <div class="c-org-text">
                  <b>{{ x.name }}</b>
                  <span v-if="x.akaShort" class="c-aka">{{ x.akaShort }}</span>
                </div>
              </div>
            </td>
            <td class="c-addr">
              <span v-if="x.address" class="c-line"><template v-for="(seg, i) in softAddr(x.address)" :key="i"><wbr v-if="i" />{{ seg }}</template></span>
              <span v-if="x.webAddress" class="c-line"><template v-for="(seg, i) in softAddr(x.webAddress)" :key="i"><wbr v-if="i" />{{ seg }}</template></span>
              <span v-if="!x.address && !x.webAddress" class="c-none">—</span>
              <span v-if="kind === 'vuz' && x.region" class="c-line c-reg-in">{{ x.region }}</span>
            </td>
            <td class="c-cont">
              <a v-for="p in x.allPhones" :key="p" :href="`tel:${telOf(p)}`" class="c-link">{{ p }}</a>
              <a v-for="e in x.allEmails" :key="e" :href="`mailto:${e}`" class="c-link c-mail"><template v-for="(seg, i) in soft(e)" :key="i"><wbr v-if="i" />{{ seg }}</template></a>
              <!-- сайты здесь же, если отдельного столбца нет: сайтов мало или карточка узкая (c-site-in) -->
              <a v-for="w in x.sites" :key="w.href" :href="w.href" target="_blank" rel="noopener noreferrer" class="c-link" :class="{ 'c-site-in': siteColumn }"><template v-for="(seg, i) in soft(w.text)" :key="i"><wbr v-if="i" />{{ seg }}</template></a>
              <span v-if="!x.allPhones.length && !x.allEmails.length && (siteColumn || !x.sites.length)" class="c-none" :class="{ 'c-none--site': x.sites.length }">—</span>
            </td>
            <td v-if="siteColumn" class="c-site">
              <a v-for="w in x.sites" :key="w.href" :href="w.href" target="_blank" rel="noopener noreferrer" class="c-link"><template v-for="(seg, i) in soft(w.text)" :key="i"><wbr v-if="i" />{{ seg }}</template></a>
              <span v-if="!x.sites.length" class="c-none">—</span>
            </td>
            <td v-if="kind === 'vuz'" class="c-reg">{{ x.region }}</td>
          </tr>
        </tbody>
      </table>
      <div v-if="list.length && !shown.length" class="edu-empty">
        <p>{{ t('edu.empty') }}</p>
        <button type="button" class="edu-reset" @click="query = ''; city = ''">{{ t('edu.reset') }}</button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import Icon from './Icon.vue';
import InfoTooltip from './InfoTooltip.vue';
import { useI18n } from '../i18n/index.js';

const props = defineProps({
  kind: { type: String, required: true },   // 'vuz' | 'college'
});
const { t, tip } = useI18n();

// для поиска: строчные, ё и э → е («Әуезов» = «Ауэзов»), казахские буквы → русские (қ → к, ұ → у…);
// кавычки, дефис, точка, скобки — как пробел: «казахстанско британский» найдёт «Казахстанско-Британский», «им шакарима» — «им.Шакарима»
const KK = { ә: 'а', ғ: 'г', қ: 'к', ң: 'н', ө: 'о', ұ: 'у', ү: 'у', һ: 'х', і: 'и' };
const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/э/g, 'е').replace(/[әғқңөұүһі]/g, (ch) => KK[ch])
  .replace(/[«»"“”'\-–—.,;:()/\\№]/g, ' ').replace(/\s+/g, ' ').trim();   // кавычки — тоже пробел: «хозяйства"Туран» — два слова
const VILLAGE = '~village';   // ключ кнопки «Сёла и посёлки»
const BASE = import.meta.env.BASE_URL || '/';   // логотипы — в public/edu-logos

// Латиница для поиска: «kbtu», «satpaev» находят «КБТУ», «Сатпаев» (текст уже прошёл norm — казахских букв нет)
const LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n',
  о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '',
  э: 'e', ю: 'yu', я: 'ya' };
const translit = (s) => s.replace(/[а-я]/g, (ch) => LAT[ch] ?? ch);
// Почта и сайт переносятся только по «.», «/» и перед «@»: «farabi.|university», «Burkitbayev|@kaznu.kz»;
// короткий хвост (.kz, .edu, .ru) от имени не отрывается
const soft = (s) => s.replace(/\.(?=[^./@]{4,}|[^./@]*\.)/g, '.\n').replace(/\//g, '/\n').replace(/@/g, '\n@').split('\n').filter(Boolean);
// В PDF бывают адреса без пробелов: «г.Кандыагаш,ул.Интернациональная» — перенос после «,» и «.» (не внутри чисел)
const softAddr = (s) => s.replace(/([,.;])(?=[^\s\d,.;])/g, '$1\n').split('\n');
// В подписи — только домен («tarsu.kz»), ссылка — как в источнике
const siteOf = (s) => ({
  href: /^https?:\/\//i.test(s) ? s : `https://${s}`,
  text: s.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[/?#]/)[0],
});
// Ссылка tel: — первый номер строки: «8 (727) 320 00 00 (вн.2010)» → 87273200000, «… 6 57 65, 6 59 73» → первый
const telOf = (p) => {
  const d = p.split(',')[0].replace(/\(вн.*$/i, '').replace(/[^\d+]/g, '');
  return d.startsWith('+') ? d.slice(0, 12) : d.slice(0, 11);
};

// Списки — отдельными файлами: грузятся, только когда вкладку открыли
const list = ref([]);
onMounted(async () => {
  const mod = props.kind === 'vuz' ? await import('../data/edu-vuz.json') : await import('../data/edu-college.json');
  list.value = mod.default.map((x) => {
    const aka = x.aka || [];
    // akaSearch (то, что уже есть в названии, сокращения по первым буквам) и казахские названия — только для поиска
    const nameText = norm(`${x.name} ${aka.join(' ')} ${(x.akaSearch || []).join(' ')} ${(x.namesKk || []).join(' ')}`);
    const restText = norm(`${x.city} ${x.address} ${x.webAddress || ''} ${x.region || ''}`);
    return {
      ...x,
      cityKey: x.cityKind === 'village' ? VILLAGE : x.city,
      // контакты из PDF + найденные на сайтах (добавлены, не вместо)
      allPhones: [...x.phones, ...(x.webPhones || [])],
      allEmails: [...x.emails, ...(x.webEmails || [])],
      sites: [x.site, ...(x.webSites || [])].filter(Boolean).map(siteOf),
      // под названием — сокращения и короткие нынешние названия (до трёх), которых нет в самом названии
      akaShort: aka.filter((a) => a.length <= 24).slice(0, 3).join(' · '),
      // пробел впереди — чтобы искать с начала слова
      hayName: ` ${nameText} ${translit(nameText)}`,
      hayRest: ` ${restText} ${translit(restText)}`,
    };
  });
});

// Столбец «Сайт» — если сайты есть хотя бы у десятой части списка (иначе сайты — в «Контактах»)
const siteColumn = computed(() => list.value.filter((x) => x.sites.length).length >= list.value.length / 10);

// Кнопки всех городов: по числу организаций, затем по алфавиту; сёла и посёлки — одной кнопкой в конце.
// Первые 12 — в ряду, остальные — в панели «Другие города».
const CHIPS_FIRST = 12;
const chipsAll = computed(() => {
  const count = new Map();
  for (const x of list.value) if (x.cityKey) count.set(x.cityKey, (count.get(x.cityKey) || 0) + 1);
  const cities = [...count].filter(([k]) => k !== VILLAGE)
    .map(([key, n]) => ({ key, label: key, count: n }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'ru'));
  if (count.get(VILLAGE)) cities.push({ key: VILLAGE, label: t('edu.villages'), count: count.get(VILLAGE) });
  return cities;
});
// остальные — по алфавиту (свой город так найти быстрее), сёла и посёлки — последними
const hiddenChips = computed(() => chipsAll.value.slice(CHIPS_FIRST)
  .sort((a, b) => (a.key === VILLAGE) - (b.key === VILLAGE) || a.label.localeCompare(b.label, 'ru')));
const allChips = ref(false);   // «Другие города» раскрыты
const visibleChips = computed(() => {
  const first = chipsAll.value.slice(0, CHIPS_FIRST);
  if (allChips.value) return [...first, ...hiddenChips.value];
  // выбранный город из «других» — на виду и в свёрнутом ряду
  const sel = hiddenChips.value.find((c) => c.key === city.value);
  return sel ? [...first, sel] : first;
});

const query = ref('');
const city = ref('');
// повторный щелчок по выбранному городу — снова «Все»
const pick = (key) => { city.value = key && city.value === key ? '' : key; };
// Казахские слова запроса → русские основы: так «Қарағанды медициналық университеті» находит и тех,
// у кого в данных нет казахского названия. Ключи — после norm (қ → к, ұ → у…); ключ до 4 букв — целым словом,
// длиннее — по началу слова («университетінің»). «*» — искать и внутри слова: «шаруашылығы» → «сельско|хозяйств|енный».
const KK_RU = Object.entries({
  университет: 'университет', колледж: 'колледж', академия: 'академ', институт: 'институт', училище: 'училищ',
  мектеп: 'школ', атындагы: 'им', мемлекеттик: 'государств', улттык: 'национальн', казакстан: 'казахстан',
  казак: 'казах', халыкаралык: 'международн', педагогика: 'педагог', медицина: 'медицин', политехника: 'политехн',
  техника: 'техн', технология: 'технолог', гуманитар: 'гуманитар', экономика: 'экономи', инновация: 'инновац',
  индустриал: 'индустри', агротехника: 'агротехн', аграр: 'аграр', музыка: 'музык', онер: 'искусств',
  курылыс: 'строит', колик: '*транспорт', байланыс: 'связ', ауыл: 'сельск', шаруашылыг: '*хозяйств',
  копсалалы: 'многопрофильн', жогары: 'высш', касиптик: 'профессиональн', облыстык: 'областн', калалык: 'городск',
  жеке: 'частн', мадениет: 'культур', дене: 'физическ', кызмет: 'сервис', кукык: 'прав', зан: 'юрид',
  темиржол: 'железнодорож', жол: '*дорож', мунай: 'нефт', энергетика: 'энергет', геология: 'геолог', каржы: 'финанс',
  тамак: 'питан', орман: 'лес', хореография: 'хореограф', енбек: 'труд', аскери: 'воен', азаматтык: 'гражданск',
  коргау: 'защит', шет: 'иностран', тилдер: 'язык', фармацевтика: 'фармацевт', стоматология: 'стоматолог',
  // города и имена, которые по-казахски пишутся иначе
  караганды: 'караганд', оскемен: 'усть', орал: 'уральск', туркистан: 'туркестан', екибастуз: 'экибастуз',
  сатбаев: 'сатпаев', балкаш: 'балхаш', конаев: 'капшагай', ясауи: 'ясави',
}).map(([k, ru]) => [norm(k), ru.startsWith('*') ? `*${norm(ru.slice(1))}` : norm(ru)])   // э → е и в значениях
  .sort((a, b) => b[0].length - a[0].length);
const ruOf = (w) => (KK_RU.find(([k]) => (k.length <= 4 ? w === k : w.startsWith(k))) || [])[1];
// Варианты слова запроса: как есть, латиницей, по-русски (если слово казахское), без последней буквы
// («университеті» → «университет», «Алматы» → «Алмат…» = «Алматинский»)
const variants = (w) => [...new Set([w, translit(w), ruOf(w), w.length >= 6 ? w.slice(0, -1) : ''])].filter(Boolean)
  .map((v) => (v.startsWith('*') ? v.slice(1) : ` ${v}`));   // пробел впереди — с начала слова, без него — где угодно

// Поиск: каждое слово запроса — с начала слова («ену» находит ЕНУ, но не «Дукенулы»), кириллицей, латиницей
// или по-казахски («мну» → MNU, «kbtu» → КБТУ, «Сүлейман Демирел атындағы» → СДУ).
// Сначала совпадения по названию и сокращениям, потом — только по адресу или городу.
const shown = computed(() => {
  const inCity = list.value.filter((x) => !city.value || x.cityKey === city.value);
  const words = norm(query.value).split(' ').filter(Boolean).map(variants);
  if (!words.length) return inCity;
  const hit = (hay, vs) => vs.some((v) => hay.includes(v));
  const byName = [], byPlace = [];
  for (const x of inCity) {
    if (words.every((w) => hit(x.hayName, w))) byName.push(x);
    else if (words.every((w) => hit(x.hayName, w) || hit(x.hayRest, w))) byPlace.push(x);
  }
  return [...byName, ...byPlace];
});
</script>

<style scoped>
.card {
  container: edu / inline-size;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: calc(13px + 5 * var(--tall)) calc(16px + 4 * var(--tall));
}
.card-title { display: flex; align-items: center; gap: 10px; font-size: calc(16px + 1 * var(--tall)); font-weight: 800; color: var(--ink); margin-bottom: calc(9px + 3 * var(--tall)); }
.ct-ico { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; background: var(--blue-soft); color: var(--blue); }
.edu--college .ct-ico { background: var(--green-soft); color: var(--green); }

.edu-search {
  display: flex; align-items: center; gap: 8px; height: calc(38px + 4 * var(--tall)); padding: 0 10px 0 12px; margin-bottom: 8px;
  border: 1px solid var(--line-strong); border-radius: 12px; background: #FFFFFF; color: var(--muted);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.edu-search:focus-within { border-color: var(--blue-2); box-shadow: 0 0 0 3px rgba(46, 109, 180, 0.15); }
.edu-search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--ink); font: inherit; font-size: 14px; }
.edu-search input::placeholder { color: #A7B3C3; }
.edu-search input::-webkit-search-cancel-button { display: none; }
.edu-clear { display: flex; align-items: center; justify-content: center; width: 24px; height: 24px; border: 0; border-radius: 50%; background: #EEF2F7; color: var(--ink-2); cursor: pointer; }

/* кнопки городов */
.edu-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.edu-chip {
  display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 10px; border-radius: 999px;
  border: 1px solid var(--line); background: var(--card-soft); color: var(--ink-2);
  font: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer; white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.edu-chip span { color: var(--muted); font-weight: 600; }
.edu-chip:hover:not(.on) { border-color: #C9D6E5; }
.edu-chip.on { background: var(--navy); border-color: var(--navy); color: #FFFFFF; }
.edu-chip.on span { color: rgba(255, 255, 255, 0.75); }
/* «Другие города» / «Свернуть» — мягкая синяя кнопка с галочкой (раскрыто — галочка вверх) */
.edu-chip--menu { background: var(--blue-soft); border-color: transparent; color: var(--blue); }
.edu-chip--menu:hover { border-color: #BFD3EA; }
.edu-chip__chev { margin: 0 -3px 0 1px; transition: transform 0.2s ease; }
.edu-chip--menu.open .edu-chip__chev { transform: rotate(180deg); }
.edu-found { color: var(--muted); font-size: 12.5px; font-weight: 600; margin: 0 2px 6px; }

/* Таблица прокручивается внутри карточки, как остальные таблицы: страница остаётся «одним окном» */
.edu-wrap {
  max-height: max(260px, calc(100vh - 470px - 110 * var(--tall))); overflow: auto;
  border: 1px solid #EEF2F7; border-radius: 12px;
}
.edu-table { width: 100%; border-collapse: collapse; }
.edu-table th {
  position: sticky; top: 0; z-index: 1;
  background: #F3F6FA; color: var(--ink-2); text-align: left;
  font-size: calc(12px + 0.5 * var(--tall)); font-weight: 700;
  padding: calc(9px + 2 * var(--tall)) 8px; border-bottom: 1px solid var(--line);
}
.edu-table td {
  padding: calc(8px + 2 * var(--tall)) 8px; vertical-align: top; text-align: left;
  font-size: calc(12.5px + 0.5 * var(--tall)); color: var(--ink-2); line-height: 1.4;
  border-bottom: 1px solid #EEF2F7;
}
.edu-table tbody tr:nth-child(even) td { background: #FAFCFE; }
.edu-table tbody tr:hover td { background: var(--blue-soft); }
.c-n { width: 40px; color: var(--muted); font-variant-numeric: tabular-nums; }
@media (min-width: 721px) { .edu-table .c-n { width: 34px; padding-right: 2px; } }
/* «№ 18423/01/08» может перенестись, дата — нет */
.c-agr { width: 92px; }
.c-date { display: block; color: var(--muted); white-space: nowrap; }
/* без процентов: проценты при автоматической раскладке раздували таблицу шире карточки */
th.c-name { min-width: 200px; }
td.c-name { color: var(--ink); }
.c-org { display: flex; align-items: flex-start; gap: 8px; }
.c-logo {
  flex: none; width: 30px; height: 30px; border-radius: 8px; object-fit: contain;
  background: #FFFFFF; border: 1px solid #E3EAF2;
}
.c-logo--none { display: flex; align-items: center; justify-content: center; background: var(--card-soft); color: #A7B3C3; }
.c-org-text { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.c-org-text b { font-weight: 700; }
.c-aka { color: var(--muted); font-size: 0.92em; }
.c-line { display: block; }
.c-line + .c-line { margin-top: 3px; }
th.c-addr { min-width: 140px; }
th.c-cont { min-width: 140px; }   /* телефон «+7 (727) 377-33-30» — в одну строку */
.c-cont .c-link, .c-site .c-link { display: block; }
.c-link { color: var(--blue); text-decoration: none; overflow-wrap: break-word; }
.c-link:hover { text-decoration: underline; }
.c-mail { font-size: 0.95em; }
/* «Сайт»: домены переносятся только по точкам (soft), поэтому столбец не уже самой длинной части домена */
th.c-site { min-width: 96px; }
.c-reg { width: 88px; }
.edu-table td.c-reg { font-size: 12px; }
.c-none { color: var(--muted); }
.edu-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 26px 12px; color: var(--muted); font-size: 14px; }
.edu-reset { height: 32px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: 999px; background: #FFFFFF; color: var(--ink); font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }

/* Телефон: строка таблицы — карточкой: «№ · соглашение · дата», название, адрес, контакты, сайт, область */
@media (max-width: 720px) {
  .card { padding: 12px; }
  .card-title { font-size: 16.5px; }
  .edu-chips { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; margin: 0 -12px 8px; padding: 0 12px; }
  /* раскрыто — весь список виден сразу, строками, а не лентой вбок */
  .edu-chips--all { flex-wrap: wrap; overflow-x: visible; }
  .edu-chips::-webkit-scrollbar { display: none; }
  .edu-chip { flex: none; }
  /* карточки с логотипом и контактами высокие — окно списка почти на весь экран */
  .edu-wrap { max-height: 72vh; max-height: 72svh; }
  .edu-table thead { display: none; }
  .edu-table, .edu-table tbody, .edu-table tr { display: block; }
  .edu-table tr { padding: 9px 11px; border-bottom: 1px solid #EEF2F7; }
  .edu-table tbody tr:nth-child(even) { background: #FAFCFE; }
  .edu-table tbody tr:nth-child(even) td, .edu-table tbody tr:hover td { background: transparent; }
  .edu-table td { display: block; width: auto; padding: 0; border: 0; font-size: 12px; }
  .edu-table td.c-n, .edu-table td.c-agr { display: inline; color: var(--muted); font-size: 11.5px; }
  .edu-table td.c-n::after { content: ' · '; }
  .edu-table td.c-n { padding: 0; }   /* перебивает узкий столбец № из @container ниже */
  .c-date { display: inline; }
  .c-date::before { content: ' · '; }
  .edu-table td.c-name { margin-top: 2px; font-size: 13.5px; line-height: 1.3; }
  .edu-table td.c-addr, .edu-table td.c-cont, .edu-table td.c-site { margin-top: 3px; }
  .edu-table td .c-none { display: none; }
  .edu-table td.c-reg { margin-top: 3px; color: var(--muted); font-size: 11.5px; }
}

/* Узкая карточка (окно ~1180–1400 px): все столбцы не помещаются — сайт уходит в «Контакты», область — под адрес.
   Данные те же, без прокрутки таблицы вбок. На широкой карточке эти строки скрыты. */
.edu-table .c-site-in, .edu-table .c-reg-in { display: none; }
@container edu (max-width: 880px) {
  .edu-table th.c-site, .edu-table td.c-site, .edu-table th.c-reg, .edu-table td.c-reg { display: none; }
  .edu-table .c-site-in { display: block; }
  .edu-table .c-reg-in { display: block; color: var(--muted); }
  .edu-table .c-none--site { display: none; }   /* «—» в контактах не нужен, если там теперь сайт */
}
@container edu (max-width: 700px) {
  .edu-table .c-n { width: 28px; padding-left: 6px; padding-right: 0; }
  .edu-table th.c-name { min-width: 168px; }
  .edu-table th.c-addr { min-width: 120px; }
}
</style>
