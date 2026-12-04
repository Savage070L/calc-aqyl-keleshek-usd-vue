<template>
  <!-- Вкладки «Вузы» / «Колледжи» (02.12.2026): организации, с которыми АО «Финансовый центр»
       заключил соглашение в сфере ГОНС. Данные: tools/edu/build-edu-lists.py → src/data/edu-*.json;
       логотипы и НОВЫЕ контакты с vipusknik.kz / univision.kz — добавлены к данным PDF, а не вместо них
       (tools/edu/README.md). Поиск — и по сокращениям / нынешним названиям (КБТУ, KBTU, СДУ, SDU…) и латиницей.
       04.12.2026, пользователь: «переделай вкладки колледжи и вузы» — как приложение к КП (KpEduAppendix.vue):
       сверху — блок «Где можно учиться» из КП (фото кампуса, число организаций), поиск и кнопки городов; ниже —
       города (по числу организаций, внутри — по алфавиту) с плашкой «41 организация» и своей таблицей: соглашение,
       логотип в круге и название, адрес, контакты, сайт. Раскладка по городам — общая с приложением
       (composables/eduAppendix.js): перезаключённое соглашение — одна организация с двумя соглашениями. -->
  <section class="card edu" :class="[`edu--${kind}`, { 'edu--bare': bare }]">
    <header v-if="!bare" class="edu-hero">
      <img class="edu-hero__photo" :src="photoCampus" alt="" width="440" height="299">
      <div class="edu-hero__text">
        <h3 class="edu-h">{{ t(`edu.${kind}Title`) }} <InfoTooltip v-bind="tip(kind)" /></h3>
        <p class="edu-sub">{{ t('edu.sub') }}</p>
      </div>
      <p v-if="total" class="edu-tile">
        <Icon :name="kind === 'vuz' ? 'cap' : 'school'" :size="26" :stroke="1.8" />
        <b>{{ total }}</b><span>{{ tn(kind === 'vuz' ? 'kp.eduVuz' : 'kp.eduCollege', total) }}</span>
      </p>
    </header>

    <div class="edu-tools">
      <label class="edu-search">
        <Icon name="search" :size="17" :stroke="2" />
        <input v-model="query" type="search" :placeholder="t('edu.search')" :aria-label="t('edu.search')" autocomplete="off" />
        <button v-if="query" type="button" class="edu-clear" :aria-label="t('edu.reset')" @click="query = ''">
          <Icon name="close" :size="14" :stroke="2.4" />
        </button>
      </label>
      <p v-if="query || city" class="edu-found">{{ t('edu.found', { n: found }) }}</p>
    </div>

    <!-- Кнопки городов (03.12.2026): первые 12 сразу, «Другие города ▾» раскрывает остальные (по алфавиту)
         в этом же ряду и становится «Свернуть ▴». Числа — организаций, как у городов ниже. -->
    <div v-if="chipsAll.length" class="edu-chips" :class="{ 'edu-chips--all': allChips }" role="group" :aria-label="t('edu.cities')">
      <button type="button" class="edu-chip" :class="{ on: !city }" :aria-pressed="!city ? 'true' : 'false'" @click="pick('')">
        {{ t('edu.all') }} <span>{{ total }}</span>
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

    <!-- Перечень прокручивается внутри карточки, как остальные таблицы: страница остаётся «одним окном».
         Название города и шапка его таблицы при прокрутке остаются наверху. -->
    <div class="edu-wrap">
      <div v-for="g in groups" :key="g.key" class="edu-city">
        <p class="edu-city__head">
          <Icon name="pin-fill" :size="20" class="edu-city__pin" />
          <b>{{ g.label }}</b>
          <span class="edu-badge">{{ g.count }} {{ tn('kp.appendixOrgs', g.count) }}</span>
        </p>
        <table class="edu-table">
          <thead>
            <tr>
              <th v-if="!bare" class="c-agr">{{ t('kp.appendixColAgr') }}</th>
              <th class="c-name">{{ t('kp.appendixColName') }}</th>
              <th class="c-addr">{{ t('edu.address') }}</th>
              <th class="c-cont">{{ t('edu.contacts') }}</th>
              <th class="c-site">{{ t('edu.site') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="x in g.items" :key="x.id">
              <!-- соглашение: значок документа, номер, под ним дата; у перезаключённого — оба -->
              <td v-if="!bare" class="c-agr" :class="{ 'is-empty': !x.agreements.length }">
                <div class="ic-row">
                  <span class="edu-doc"><Icon name="file" :size="13" :stroke="1.9" /></span>
                  <div>
                    <span v-for="a in x.agreements" :key="a.no + a.date" class="agr-one">
                      <b v-if="a.no">{{ a.no }}</b><span v-if="a.date" class="agr-date">{{ t('kp.appendixAgrDate', { date: a.date }) }}</span>
                    </span>
                    <span v-if="!x.agreements.length" class="c-none">—</span>
                  </div>
                </div>
              </td>
              <!-- логотип в круге; короткое название — по середине логотипа, длинное — логотип сверху -->
              <td class="c-name">
                <div class="c-org">
                  <span class="c-logo" :class="{ 'c-logo--none': !x.logo }">
                    <img v-if="x.logo" :src="`${BASE}${x.logo}`" alt="" loading="lazy" decoding="async" width="25" height="25" />
                    <Icon v-else :name="kind === 'vuz' ? 'cap' : 'briefcase'" :size="16" :stroke="1.9" />
                  </span>
                  <div class="c-org-text">
                    <b>{{ x.name }}</b>
                    <span v-if="x.sub" class="c-aka">{{ x.sub }}</span>
                  </div>
                </div>
              </td>
              <td class="c-addr" :class="{ 'is-empty': !x.address.length && !x.region }">
                <div v-if="x.address.length || x.region" class="ic-row">
                  <Icon name="pin" :size="13" :stroke="2" class="edu-ic" />
                  <div>
                    <span v-for="a in x.address" :key="a" class="c-line"><template v-for="(seg, i) in softAddr(a)" :key="i"><wbr v-if="i" />{{ seg }}</template></span>
                    <span v-if="x.region" class="c-line c-muted">{{ x.region }}</span>
                  </div>
                </div>
                <span v-else class="c-none">—</span>
              </td>
              <td class="c-cont" :class="{ 'is-empty': !x.phones.length && !x.emails.length && !x.sites.length }">
                <div v-if="x.phones.length" class="ic-row">
                  <Icon name="phone" :size="13" :stroke="2" class="edu-ic" />
                  <div><a v-for="ph in x.phones" :key="ph" :href="`tel:${telOf(ph)}`" class="c-line c-tel">{{ ph }}</a></div>
                </div>
                <div v-if="x.emails.length" class="ic-row">
                  <Icon name="mail" :size="13" :stroke="2" class="edu-ic" />
                  <div><a v-for="e in x.emails" :key="e" :href="`mailto:${e}`" class="c-line c-link"><template v-for="(seg, i) in soft(e)" :key="i"><wbr v-if="i" />{{ seg }}</template></a></div>
                </div>
                <!-- сайты — здесь же, когда отдельного столбца нет (узкая карточка, телефон) -->
                <div v-if="x.sites.length" class="ic-row c-site-in">
                  <span class="edu-ic edu-ic--blank" aria-hidden="true"></span>
                  <div><a v-for="w in x.sites" :key="w.href" :href="w.href" target="_blank" rel="noopener noreferrer" class="c-line c-link"><template v-for="(seg, i) in soft(w.text)" :key="i"><wbr v-if="i" />{{ seg }}</template></a></div>
                </div>
                <span v-if="!x.phones.length && !x.emails.length" class="c-none" :class="{ 'c-none--site': x.sites.length }">—</span>
              </td>
              <!-- сайты — ссылками на белом, без подложки и значка (как в приложении к КП) -->
              <td class="c-site">
                <a v-for="w in x.sites" :key="w.href" :href="w.href" target="_blank" rel="noopener noreferrer" class="c-line c-link"><template v-for="(seg, i) in soft(w.text)" :key="i"><wbr v-if="i" />{{ seg }}</template></a>
                <span v-if="!x.sites.length" class="c-none">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="list.length && !groups.length" class="edu-empty">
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
import { loadEduList } from '../composables/eduLists.js';
import { appendixParts } from '../composables/eduAppendix.js';
import { soft, softAddr, telOf } from '../composables/eduFormat.js';
// фото кампуса — как в блоке «Где можно учиться» КП; слева само уходит в фон блока (#F3F7FC, tools/kp-images.py)
import photoCampus from '../assets/kp/kp-p3-campus.jpg';

const props = defineProps({
  kind: { type: String, required: true },   // 'vuz' | 'college'
  bare: { type: Boolean, default: false },   // в окне «О продукте»: без своей карточки, шапки и соглашений
});
const { t, tn, tip } = useI18n();

// для поиска: строчные, ё и э → е («Әуезов» = «Ауэзов»), казахские буквы → русские (қ → к, ұ → у…);
// кавычки, дефис, точка, скобки — как пробел: «казахстанско британский» найдёт «Казахстанско-Британский», «им шакарима» — «им.Шакарима»
const KK = { ә: 'а', ғ: 'г', қ: 'к', ң: 'н', ө: 'о', ұ: 'у', ү: 'у', һ: 'х', і: 'и' };
const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/э/g, 'е').replace(/[әғқңөұүһі]/g, (ch) => KK[ch])
  .replace(/[«»"“”'\-–—.,;:()/\\№]/g, ' ').replace(/\s+/g, ' ').trim();   // кавычки — тоже пробел: «хозяйства"Туран» — два слова
const VILLAGE = '~village';   // ключ группы «Сёла и посёлки» (composables/eduAppendix.js)
const NO_CITY = '~none';      // ключ группы «Город не указан»
const BASE = import.meta.env.BASE_URL || '/';   // логотипы — в public/edu-logos

// Латиница для поиска: «kbtu», «satpaev» находят «КБТУ», «Сатпаев» (текст уже прошёл norm — казахских букв нет)
const LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n',
  о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '',
  э: 'e', ю: 'yu', я: 'ya' };
const translit = (s) => s.replace(/[а-я]/g, (ch) => LAT[ch] ?? ch);
// переносы почты, сайта и адреса, tel: — общие с приложением к КП (composables/eduFormat.js)

// Списки — отдельными файлами: грузятся, только когда вкладку открыли
const list = ref([]);
onMounted(async () => {
  const data = await loadEduList(props.kind);   // общий загрузчик: те же списки — в «О продукте» и приложении к КП
  list.value = data.map((x) => {
    const aka = x.aka || [];
    // akaSearch (то, что уже есть в названии, сокращения по первым буквам) и казахские названия — только для поиска
    const nameText = norm(`${x.name} ${aka.join(' ')} ${(x.akaSearch || []).join(' ')} ${(x.namesKk || []).join(' ')}`);
    const restText = norm(`${x.city} ${x.address} ${x.webAddress || ''} ${x.region || ''}`);
    return {
      ...x,
      // пробел впереди — чтобы искать с начала слова
      hayName: ` ${nameText} ${translit(nameText)}`,
      hayRest: ` ${restText} ${translit(restText)}`,
    };
  });
});

// Раскладка по городам — та же, что в приложении к КП (composables/eduAppendix.js): города по числу организаций,
// внутри — по алфавиту; перезаключённое соглашение — одна организация (адреса и контакты вместе)
const partOf = (arr) => appendixParts({ [props.kind]: arr }, { t, tn }, [props.kind])[0];
const partAll = computed(() => partOf(list.value));
const total = computed(() => (list.value.length ? partAll.value.total : 0));

// Кнопки городов — группы перечня в том же порядке; первые 12 — в ряду, остальные — «Другие города»
const CHIPS_FIRST = 12;
const chipsAll = computed(() => (list.value.length ? partAll.value.groups : []));
// остальные — по алфавиту (свой город так найти быстрее), сёла и «без города» — последними
const tail = (k) => (k === NO_CITY ? 2 : k === VILLAGE ? 1 : 0);
const hiddenChips = computed(() => chipsAll.value.slice(CHIPS_FIRST)
  .sort((a, b) => tail(a.key) - tail(b.key) || a.label.localeCompare(b.label, 'ru')));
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
// или по-казахски («мну» → MNU, «kbtu» → КБТУ, «Сүлейман Демирел атындағы» → СДУ) — в названии, сокращениях,
// городе или адресе. Найденное — по городам, как весь перечень.
const filtered = computed(() => {
  const words = norm(query.value).split(' ').filter(Boolean).map(variants);
  if (!words.length) return list.value;
  const hit = (hay, vs) => vs.some((v) => hay.includes(v));
  return list.value.filter((x) => words.every((w) => hit(x.hayName, w) || hit(x.hayRest, w)));
});
const groups = computed(() => {
  if (!list.value.length) return [];
  const gs = query.value.trim() ? partOf(filtered.value).groups : partAll.value.groups;
  return city.value ? gs.filter((g) => g.key === city.value) : gs;
});
const found = computed(() => groups.value.reduce((n, g) => n + g.count, 0));
</script>

<style scoped>
/* Палитра — приложения к КП (KpEduAppendix.vue): синий #1D3650, зелёный #3E8A2F, рамки #DFE7F0 */
.card {
  container: edu / inline-size;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: calc(12px + 4 * var(--tall)) calc(14px + 4 * var(--tall));
}
/* в окне «О продукте» (InfoModal): рамка и заголовок — у окна; перечень — ниже окна браузера */
.edu--bare { padding: 0; border: 0; border-radius: 0; box-shadow: none; background: transparent; }
.edu--bare .edu-wrap { max-height: min(62vh, 560px); }

/* ── Шапка — как блок «Где можно учиться» в КП: светлый блок, фото кампуса справа, число организаций ── */
.edu-hero {
  position: relative; overflow: hidden; display: flex; align-items: center; gap: 16px;
  min-height: calc(78px + 12 * var(--tall)); margin-bottom: calc(10px + 2 * var(--tall));
  padding: calc(10px + 3 * var(--tall)) 190px calc(10px + 3 * var(--tall)) calc(16px + 4 * var(--tall));
  border: 1px solid #E1E9F2; border-radius: 16px; background: #F3F7FC;
}
.edu-hero__photo { position: absolute; right: 0; top: 0; height: 100%; width: auto; max-width: none; display: block; }
.edu-hero__text { position: relative; flex: 1 1 auto; min-width: 0; }
.edu-h { display: flex; align-items: center; gap: 8px; color: #1D3650; font-size: calc(17px + 1.5 * var(--tall)); font-weight: 800; line-height: 1.2; letter-spacing: -0.01em; }
.edu-sub { margin-top: 3px; color: var(--ink-2); font-size: calc(12.5px + 0.5 * var(--tall)); line-height: 1.4; }
.edu-tile {
  position: relative; flex: none; display: flex; align-items: center; gap: 8px; padding: 8px 14px;
  border-radius: 14px; background: #E4EFFA; color: #2F6BB8;
}
.edu--college .edu-tile { background: #E1F1E4; color: #37742E; }
.edu-tile .ico { flex: none; }
.edu-tile b { font-size: calc(26px + 4 * var(--tall)); font-weight: 800; line-height: 1; letter-spacing: -0.03em; }
.edu-tile span { color: #1D3650; font-size: 13px; font-weight: 700; }

/* ── Поиск и кнопки городов ── */
.edu-tools { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
.edu-search {
  display: flex; align-items: center; gap: 8px; flex: 1 1 auto; min-width: 0;
  height: calc(38px + 4 * var(--tall)); padding: 0 10px 0 12px;
  border: 1px solid var(--line-strong); border-radius: 12px; background: #FFFFFF; color: var(--muted);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.edu-search:focus-within { border-color: var(--blue-2); box-shadow: 0 0 0 3px rgba(46, 109, 180, 0.15); }
.edu-search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--ink); font: inherit; font-size: 14px; }
.edu-search input::placeholder { color: #A7B3C3; }
.edu-search input::-webkit-search-cancel-button { display: none; }
.edu-clear { display: flex; align-items: center; justify-content: center; width: 24px; height: 24px; border: 0; border-radius: 50%; background: #EEF2F7; color: var(--ink-2); cursor: pointer; }
.edu-found { flex: none; color: var(--muted); font-size: 12.5px; font-weight: 600; white-space: nowrap; }

.edu-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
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

/* ── Перечень: прокрутка внутри карточки; города — с плашкой числа организаций и своей таблицей ── */
.edu-wrap { max-height: max(260px, calc(100vh - 500px - 130 * var(--tall))); overflow: auto; padding-right: 2px; }
.edu-city + .edu-city { margin-top: 16px; }
/* название города и шапка его таблицы при прокрутке остаются наверху (каждый — в пределах своего города) */
.edu-city__head {
  position: sticky; top: 0; z-index: 3; display: flex; align-items: center; gap: 2px;
  height: 36px; margin: 0; background: #FFFFFF; color: #1D3650;
}
.edu--bare .edu-city__head { background: #FFFFFF; }
.edu-city__pin { flex: none; color: #47903C; }
.edu-city__head b { font-size: 15.5px; font-weight: 800; line-height: 1.2; }
.edu-badge {
  display: flex; align-items: center; height: 22px; margin-left: 10px; padding: 0 10px; border-radius: 11px;
  background: #E4F2DA; color: #3E8A2F; font-size: 12px; font-weight: 600; white-space: nowrap;
}

.edu-table {
  width: 100%; border-collapse: separate; border-spacing: 0; table-layout: fixed;
  border: 1px solid #DFE7F0; border-radius: 12px;
}
/* столбцы — как в приложении к КП: соглашение | логотип и название | адрес | контакты | сайт */
.edu-table th.c-agr { width: 14%; }
.edu-table th.c-name { width: 33%; }
.edu-table th.c-addr { width: 19%; }
.edu-table th.c-cont { width: 20%; }
.edu-table th.c-site { width: 14%; }
.edu--bare .edu-table th.c-name { width: 38%; }
.edu--bare .edu-table th.c-addr { width: 22%; }
.edu--bare .edu-table th.c-cont { width: 24%; }
.edu--bare .edu-table th.c-site { width: 16%; }
.edu-table th {
  position: sticky; top: 36px; z-index: 2;
  height: 32px; padding: 0 8px 0 10px; background: #EEF3F9; color: #2E4560;
  text-align: left; font-size: 12px; font-weight: 600; line-height: 1.2;
  border-bottom: 1px solid #DFE7F0;
}
.edu-table th:first-child { border-top-left-radius: 11px; }
.edu-table th:last-child { border-top-right-radius: 11px; }
.edu-table td {
  padding: 9px 8px 9px 10px; vertical-align: top; text-align: left;
  border-top: 1px solid #EEF2F7; color: var(--ink-2); font-size: 12.5px; line-height: 1.4; overflow-wrap: break-word;
}
.edu-table tbody tr:first-child td { border-top: 0; }
.edu-table tbody tr:hover td { background: #F6F9FD; }

/* соглашение: значок документа, номер, под ним дата */
.edu-doc {
  display: flex; align-items: center; justify-content: center; flex: none;
  width: 22px; height: 22px; border-radius: 6px; background: #EEF3F9; color: #7A8CA3;
}
.agr-one { display: block; overflow-wrap: normal; }   /* номер не рвётся посередине («№ 18423/01/08») */
.agr-one + .agr-one { margin-top: 5px; }
.agr-one b { display: block; color: #213449; font-weight: 600; }
.agr-date { display: block; color: var(--muted); font-size: 12px; white-space: nowrap; }

/* логотип в круге; короткое название — по середине логотипа, длинное — логотип сверху */
.c-org { display: flex; align-items: flex-start; gap: 10px; }
.c-logo {
  display: flex; align-items: center; justify-content: center; flex: none;
  width: 36px; height: 36px; border: 1px solid #E3EAF2; border-radius: 50%; background: #FFFFFF;
}
.c-logo img { display: block; width: 25px; height: 25px; object-fit: contain; }
.c-logo--none { background: #F3F6FA; color: #9AA9BB; }
.c-org-text { align-self: center; min-width: 0; }
.c-org-text b { display: block; color: #1D3650; font-size: 13.5px; font-weight: 600; line-height: 1.3; }
.c-aka { display: block; margin-top: 2px; color: var(--muted); font-size: 12px; line-height: 1.3; }

/* адрес и контакты — значок у первой строки */
.ic-row { display: flex; align-items: flex-start; gap: 7px; }
.ic-row + .ic-row { margin-top: 6px; }
.edu-ic { flex: none; margin-top: 3px; color: #8A9BB0; }
.edu-ic--blank { width: 13px; }
.c-line { display: block; }
.c-line + .c-line { margin-top: 2px; }
.c-tel { color: #213449; text-decoration: none; white-space: nowrap; }
.c-link { color: #1E5AA8; text-decoration: none; }
.c-tel:hover, .c-link:hover { text-decoration: underline; }
.c-muted { color: var(--muted); }
.c-none { color: #A7B3C3; }
.edu-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 26px 12px; color: var(--muted); font-size: 14px; }
.edu-reset { height: 32px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: 999px; background: #FFFFFF; color: var(--ink); font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }

/* Узкая карточка (окно ~1180–1400 px, планшет): сайт — в «Контактах», без своего столбца */
.edu-table .c-site-in { display: none; }
@container edu (max-width: 860px) {
  .edu-table th.c-site, .edu-table td.c-site { display: none; }
  .edu-table .c-site-in { display: flex; }
  .edu-table .c-none--site { display: none; }   /* «—» в контактах не нужен, если там теперь сайт */
  .edu-hero { padding-right: 150px; }
}

/* Телефон и узкое окно (03.12.2026, «как-то странно оформил список вузов»): строка — карточкой контакта:
   логотип и название, под ними ровной колонкой — адрес, контакты, сайт (значки — под логотипом), последней
   строкой, мелко — соглашение. Пустые строки не показываются. */
@container edu (max-width: 620px) {
  .edu-hero { padding: 10px 12px; min-height: 0; flex-wrap: wrap; gap: 8px 12px; }
  .edu-hero__photo { opacity: 0.22; }
  .edu-h { font-size: 16px; }
  .edu-sub { font-size: 12px; }
  .edu-tile { padding: 6px 12px; }
  .edu-tile b { font-size: 22px; }
  .edu-tools { flex-wrap: wrap; gap: 6px 10px; }
  .edu-chips { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; margin: 0 -12px 8px; padding: 0 12px; }
  /* раскрыто — весь список виден сразу, строками, а не лентой вбок */
  .edu-chips--all { flex-wrap: wrap; overflow-x: visible; }
  .edu-chips::-webkit-scrollbar { display: none; }
  .edu-chip { flex: none; }
  .edu-table thead { display: none; }
  .edu-table, .edu-table tbody { display: block; }
  .edu-table tr { display: flex; flex-direction: column; gap: 6px; padding: 11px 12px; border-top: 1px solid #EEF2F7; }
  .edu-table tbody tr:first-child { border-top: 0; }
  .edu-table tbody tr:hover td { background: transparent; }
  .edu-table td { display: block; padding: 0; border: 0; font-size: 12.5px; }
  .edu-table td.is-empty, .edu-table td.c-site { display: none; }
  .edu-table td.c-agr { order: 1; color: var(--muted); font-size: 11.5px; }
  .edu-table td.c-agr .agr-one b { display: inline; font-weight: 500; color: var(--muted); }
  .edu-table td.c-agr .agr-date { display: inline; margin-left: 4px; font-size: 11.5px; }
  .edu-table td.c-agr .edu-doc { width: 36px; height: 18px; background: transparent; }
  .c-org-text b { font-size: 14px; }
  /* значки — в колонке логотипа (36 px), текст — ровно под названием */
  .ic-row { display: grid; grid-template-columns: 36px minmax(0, 1fr); column-gap: 10px; }
  .edu-ic { justify-self: center; margin-top: 2px; }
  .edu-ic--blank { width: auto; }
}
@media (max-width: 720px) {
  .card { padding: 12px; }
  /* карточки с логотипом и контактами высокие — окно перечня почти на весь экран */
  .edu-wrap { max-height: 72vh; max-height: 72svh; }
}
</style>
