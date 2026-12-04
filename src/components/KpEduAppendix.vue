<template>
  <!-- ══ Приложение к КП: перечни вузов и колледжей — партнёров программы ══
       03.12.2026, заказчик: «про вузы нужно добавить списки и колледжи», затем «в КП также с логотипами,
       контактами, адресами, со всеми данными. Также как в калькуляторе», «где номер соглашения и от?», «города
       перечислять в порядке, сколько вузов или колледжей там есть». В PDF и при печати — после листов
       расчёта, каждый перечень с нового листа; на экране скрыто (в предпросмотре страницы КП — видно, prop preview).
       Какие перечни прикладывать — галочки «Вузы» / «Колледжи» на странице КП (kpEduKinds, prop kinds).
       04.12.2026, макет пользователя: шапка с фото, заголовком и плитками с числом вузов и колледжей; у города —
       значок и плашка «41 организация», под ним — своя таблица в рамке: соглашение (значок документа, № и дата),
       круглый логотип и название, адрес, контакты (со значками), сайты — ссылками на белом (пользователь: «убери
       подложку на ссылках и иконку ссылки»). Фильтров макета (город, поиск, тип) нет — в файле и на бумаге их нельзя
       нажать. Города — сначала, где организаций больше; внутри — по алфавиту.
       Раскладка и данные — composables/eduAppendix.js.
       В PDF перечни рисуются не этим компонентом, а текстом (composables/pdfAppendix.js), с той же раскладкой:
       картинкой листы весили бы десятки мегабайт. Этот — для страницы КП и печати браузера: при печати строка
       не разрывается, шапка таблицы повторяется на каждом листе. -->
  <!-- Листы: при печати — перечень целиком (вуз и колледж — каждый с нового листа, строки не рвутся, шапка таблицы
       повторяется); в предпросмотре — ровно листы PDF: раскладку считает тот же расчёт, что рисует файл
       (exportPdf.js → planAppendix), город на следующем листе — с плашкой «продолжение», внизу — «Стр. N из X». -->
  <div class="kp-appx" :class="{ 'kp-appx--preview': preview }" :lang="locale" :data-ready="pages.length ? '1' : null">
    <p v-if="preview && !pages.length" class="appx-wait">{{ t('kpb.appxLoading') }}</p>
    <section v-for="(pg, i) in pages" :key="i" class="appx-part" :class="{ 'appx-sheet': preview }">
      <header v-if="pg.hero" class="appx-hero">
        <img class="appx-hero__photo" :src="photo" alt="" width="450" height="305">
        <p class="appx-eyebrow">{{ t('kp.appendixEyebrow') }}</p>
        <h2 class="appx-h2">{{ pg.part.title }}<i class="appx-h2__dash" aria-hidden="true"></i></h2>
        <p class="appx-note">{{ t('kp.appendixNote') }}</p>
        <!-- число вузов и колледжей, что приложены к КП -->
        <div class="appx-tiles">
          <p v-for="s in allParts" :key="s.kind" class="appx-tile">
            <Icon :name="s.kind === 'vuz' ? 'cap' : 'bank'" :size="28" :stroke="1.8" />
            <b>{{ s.total }}</b><span>{{ s.word }}</span>
          </p>
        </div>
      </header>

      <div v-for="blk in pg.blocks" :key="`${blk.group.key}-${blk.cont}`" class="appx-city">
        <p class="appx-city__head">
          <Icon name="pin-fill" :size="22" class="appx-city__pin" />
          <b>{{ blk.group.label }}</b>
          <span v-if="blk.cont" class="appx-badge appx-badge--cont">{{ t('kp.appendixCont') }}</span>
          <span v-else class="appx-badge">{{ blk.group.count }} {{ tn('kp.appendixOrgs', blk.group.count) }}</span>
        </p>
        <table class="appx-table">
          <colgroup><col class="appx-c0"><col class="appx-c1"><col class="appx-c2"><col class="appx-c3"><col class="appx-c4"></colgroup>
          <thead>
            <tr>
              <th>{{ t('kp.appendixColAgr') }}</th>
              <th>{{ t('kp.appendixColName') }}</th>
              <th>{{ t('edu.address') }}</th>
              <th>{{ t('edu.contacts') }}</th>
              <th>{{ t('edu.site') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="x in blk.items" :key="x.id" class="appx-tr">
              <td>
                <div class="appx-agr">
                  <span class="appx-doc"><Icon name="file" :size="13" :stroke="1.9" /></span>
                  <div class="appx-agr__list">
                    <span v-for="a in x.agreements" :key="a.no + a.date" class="appx-agr__one">
                      <b v-if="a.no">{{ a.no }}</b><span v-if="a.date" class="appx-date">{{ t('kp.appendixAgrDate', { date: a.date }) }}</span>
                    </span>
                    <span v-if="!x.agreements.length" class="appx-none">—</span>
                  </div>
                </div>
              </td>
              <td>
                <div class="appx-org">
                  <span class="appx-logo" :class="{ 'appx-logo--none': !x.logo }">
                    <img v-if="x.logo" :src="`${BASE}${x.logo}`" alt="" width="25" height="25" decoding="async">
                    <Icon v-else :name="pg.part.kind === 'vuz' ? 'cap' : 'briefcase'" :size="16" :stroke="1.9" />
                  </span>
                  <div class="appx-org__text">
                    <b>{{ x.name }}</b>
                    <span v-if="x.sub" class="appx-sub">{{ x.sub }}</span>
                  </div>
                </div>
              </td>
              <td>
                <div v-if="x.address.length || x.region" class="appx-ic-row">
                  <Icon name="pin" :size="12" :stroke="2" class="appx-ic" />
                  <div>
                    <span v-for="a in x.address" :key="a" class="appx-line"><template v-for="(seg, i) in softAddr(a)" :key="i"><wbr v-if="i">{{ seg }}</template></span>
                    <span v-if="x.region" class="appx-line appx-muted">{{ x.region }}</span>
                  </div>
                </div>
                <span v-else class="appx-none">—</span>
              </td>
              <td>
                <div v-if="x.phones.length" class="appx-ic-row">
                  <Icon name="phone" :size="12" :stroke="2" class="appx-ic" />
                  <div><a v-for="p in x.phones" :key="p" :href="`tel:${telOf(p)}`" class="appx-line appx-tel">{{ p }}</a></div>
                </div>
                <div v-if="x.emails.length" class="appx-ic-row">
                  <Icon name="mail" :size="12" :stroke="2" class="appx-ic" />
                  <div><a v-for="e in x.emails" :key="e" :href="`mailto:${e}`" class="appx-line appx-link"><template v-for="(seg, i) in soft(e)" :key="i"><wbr v-if="i">{{ seg }}</template></a></div>
                </div>
                <span v-if="!x.phones.length && !x.emails.length" class="appx-none">—</span>
              </td>
              <td>
                <a v-for="w in x.sites" :key="w.href" :href="w.href" target="_blank" rel="noopener noreferrer" class="appx-line appx-link"><template v-for="(seg, i) in soft(w.text)" :key="i"><wbr v-if="i">{{ seg }}</template></a>
                <span v-if="!x.sites.length" class="appx-none">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <span v-if="preview" class="appx-pno">{{ pageLabel(i) }}</span>
    </section>
  </div>
</template>

<script setup>
import { ref, shallowRef, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import Icon from './Icon.vue';
import { useI18n } from '../i18n/index.js';
import { loadEduLists } from '../composables/eduLists.js';
import { appendixParts } from '../composables/eduAppendix.js';
import { planAppendix } from '../composables/exportPdf.js';
import { soft, softAddr, telOf } from '../composables/eduFormat.js';
import photo from '../assets/kp/kp-appx-hero.jpg';

const props = defineProps({
  preview: { type: Boolean, default: false },   // показать на экране (страница КП) — листами, как в PDF
  kinds: { type: Array, default: () => ['vuz', 'college'] },   // какие перечни: галочки на странице КП
  // предпросмотр: номер первого листа приложения и число листов всего файла (0 — ещё неизвестно)
  firstPage: { type: Number, default: 1 },
  pageTotal: { type: Number, default: 0 },
});
const emit = defineEmits(['pages']);   // предпросмотр: сколько листов занимает приложение

const { t, tn, locale } = useI18n();
const BASE = import.meta.env.BASE_URL || '/';   // логотипы — в public/edu-logos

const lists = ref(null);
let alive = true;
onMounted(() => {
  loadEduLists().then((v) => { if (alive) lists.value = v; }).catch((e) => console.error('edu lists:', e));
});
onBeforeUnmount(() => { alive = false; });

// раскладка — общая с PDF (composables/eduAppendix.js)
const parts = computed(() => (lists.value ? appendixParts(lists.value, { t, tn }, props.kinds) : []));

// Предпросмотр: листы PDF — тем же расчётом, что рисует файл (мерки текста — шрифтом PDF)
const plan = shallowRef(null);
let seq = 0;
watch([lists, () => props.kinds.join(), locale], async () => {
  if (!props.preview || !lists.value) return;
  const my = ++seq;
  plan.value = null;
  try {
    const r = await planAppendix(lists.value, { t, tn }, props.kinds);
    if (alive && my === seq) { plan.value = r; emit('pages', r.plan.length); }
  } catch (e) { console.error('appendix plan:', e); }
}, { immediate: true });

const allParts = computed(() => (props.preview ? plan.value?.parts ?? [] : parts.value));
// листы: при печати — каждый перечень одним «листом» (браузер сам делит), в предпросмотре — по плану PDF
const pages = computed(() => {
  if (!props.preview) {
    return parts.value.map((part) => ({ part, hero: true, blocks: part.groups.map((group) => ({ group, cont: false, items: group.items })) }));
  }
  if (!plan.value) return [];
  const { parts: ps, plan: pl } = plan.value;
  return pl.map((pg) => {
    const part = ps.find((x) => x.kind === pg.kind);
    return {
      part,
      hero: pg.hero,
      blocks: pg.blocks.map((bl) => {
        const group = part.groups.find((g) => g.key === bl.key);
        const byId = new Map(group.items.map((x) => [x.id, x]));
        return { group, cont: bl.cont, items: bl.ids.map((id) => byId.get(id)).filter(Boolean) };
      }),
    };
  });
});
const pageLabel = (i) => (props.pageTotal
  ? t('kp.pageOf', { n: props.firstPage + i, total: props.pageTotal })
  : t('kp.pageN', { n: props.firstPage + i }));
</script>

<style scoped>
/* Палитра и шрифт — как у КП (KpDocument.vue); ширина вёрстки 1000 px, при печати — тот же zoom.
   Размеры — те же, что в PDF (composables/pdfAppendix.js, объекты L и C): меняя здесь, поменяйте и там. */
.kp-appx {
  --kp-navy: #1D3650; --kp-green: #3E8A2F; --kp-ink: #213449; --kp-text: #3B4A60; --kp-muted: #6E7E8E;
  display: none;
  background: #FFFFFF;
  color: var(--kp-text);
  font-family: 'NeoSansPro', 'TengeSign', -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
  font-size: 14px; line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.kp-appx--preview { display: block; width: 1056px; background: transparent; }
/* предпросмотр: каждый лист PDF — отдельной страницей, как КП (KpDocument.vue, .kp-page) */
.appx-sheet {
  box-sizing: border-box; width: 1056px; min-height: 1493px; padding: 28px;
  background: #FFFFFF; border-radius: 4px; box-shadow: 0 6px 22px rgba(16, 41, 74, 0.14);
}
.appx-part.appx-sheet + .appx-part.appx-sheet { margin-top: 28px; }
.appx-pno { position: absolute; right: 28px; bottom: 7px; color: #000000; font-size: 8.7px; line-height: 1; white-space: nowrap; }
.appx-wait { margin: 0; padding: 24px; color: #6E7E8E; font-size: 14px; text-align: center; }
.appx-badge--cont { background: #EEF2F7; color: var(--kp-muted); }
@media print {
  .kp-appx { display: block; zoom: 0.72; }
  .appx-part { break-before: page; }
  .appx-tr { break-inside: avoid; }
  .appx-city__head { break-after: avoid; }
}
/* isolation — свой слой: фото шапки (z-index −1) лежит ПОД городом и таблицей, но над белым фоном перечня
   (04.12.2026, снимок пользователя: низ фото закрывал шапку таблицы) */
.appx-part { position: relative; isolation: isolate; }
.appx-part + .appx-part { margin-top: 40px; }

/* ── шапка: фото справа (уходит в белый); слева надпись, заголовок с зелёной чертой, пояснение, плитки.
      Высота — не меньше 268 px: шапка таблицы первого города начинается ниже фото (305 px) ── */
.appx-hero { position: relative; min-height: 268px; padding-bottom: 30px; box-sizing: border-box; }
.appx-hero__photo { position: absolute; top: 0; right: 0; z-index: -1; display: block; width: 450px; height: auto; }
.appx-eyebrow { margin: 0; color: var(--kp-muted); font-size: 12.5px; font-weight: 500; line-height: 1.35; }
.appx-h2 {
  display: flex; align-items: center; gap: 16px; margin: 11px 0 0;
  color: var(--kp-navy); font-size: 30px; font-weight: 800; line-height: 1.15; letter-spacing: -0.02em;
}
.appx-h2__dash { flex: none; width: 48px; height: 3px; border-radius: 2px; background: #8CC63F; }
.appx-note { margin: 10px 0 0; max-width: 520px; color: var(--kp-text); font-size: 12.5px; line-height: 1.5; }
.appx-tiles { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 20px; }
.appx-tile {
  display: flex; align-items: center; box-sizing: border-box; height: 56px; margin: 0; padding: 0 18px 0 16px;
  border: 1px solid #DCE6F2; border-radius: 12px; background: #FFFFFF; color: var(--kp-navy);
}
.appx-tile .ico { flex: none; margin-right: 12px; }
.appx-tile b { color: var(--kp-green); font-size: 28px; font-weight: 800; line-height: 1; }
.appx-tile span { margin-left: 9px; font-size: 13px; font-weight: 500; line-height: 1.2; }

/* ── город: значок, название, плашка с числом организаций ── */
.appx-city + .appx-city { margin-top: 22px; }
.appx-city__head { display: flex; align-items: center; height: 28px; margin: 0 0 10px; color: var(--kp-navy); }
.appx-city__pin { flex: none; margin-right: 2px; color: #47903C; }
.appx-city__head b { font-size: 17px; font-weight: 800; line-height: 1.2; }
.appx-badge {
  display: flex; align-items: center; height: 22px; margin-left: 12px; padding: 0 10px; border-radius: 11px;
  background: #E4F2DA; color: var(--kp-green); font-size: 11.5px; font-weight: 500; white-space: nowrap;
}

/* ── таблица города: рамка со скруглёнными углами; соглашение | логотип и название | адрес | контакты | сайт
      (в PDF — 140 | 330 | 188 | 202 | 140 px из 1000) ── */
.appx-table {
  width: 100%; border-collapse: separate; border-spacing: 0; table-layout: fixed;
  border: 1px solid #DFE7F0; border-radius: 12px;
}
.appx-c0 { width: 14%; }
.appx-c1 { width: 33%; }
.appx-c2 { width: 18.8%; }
.appx-c3 { width: 20.2%; }
.appx-c4 { width: 14%; }
.appx-table th {
  height: 30px; padding: 0 8px 0 10px; background: #EEF3F9;
  color: #2E4560; text-align: left; font-size: 11.5px; font-weight: 500; line-height: 1.2; white-space: nowrap;
}
.appx-table th:first-child { border-top-left-radius: 11px; }
.appx-table th:last-child { border-top-right-radius: 11px; }
.appx-tr td {
  padding: 8px 8px 8px 10px; vertical-align: top; border-top: 1px solid #EEF2F7;
  color: var(--kp-text); font-size: 11.5px; line-height: 1.38; overflow-wrap: break-word;
}
.appx-tr:first-child td { border-top: 0; }

/* соглашение: значок документа, номер, под ним дата */
.appx-agr { display: flex; align-items: flex-start; gap: 8px; }
.appx-doc {
  display: flex; align-items: center; justify-content: center; flex: none;
  width: 22px; height: 22px; margin-top: 4px; border-radius: 6px; background: #EEF3F9; color: #7A8CA3;
}
.appx-agr__list { min-width: 0; }
.appx-agr__one { display: block; overflow-wrap: normal; }   /* номер не рвётся посередине («№ 18423/01/08») */
.appx-agr__one + .appx-agr__one { margin-top: 5px; }        /* повторная строка перечня — второе соглашение */
.appx-agr__one b { display: block; color: var(--kp-ink); font-size: 11.5px; font-weight: 500; line-height: 1.35; }
.appx-date { display: block; color: var(--kp-muted); font-size: 11px; line-height: 1.35; white-space: nowrap; }

/* логотип в круге; короткое название — по середине логотипа, длинное — логотип сверху */
.appx-org { display: flex; align-items: flex-start; gap: 10px; }
.appx-logo {
  display: flex; align-items: center; justify-content: center; flex: none; box-sizing: border-box;
  width: 36px; height: 36px; border: 1px solid #E3EAF2; border-radius: 50%; background: #FFFFFF;
}
.appx-logo img { display: block; width: 25px; height: 25px; object-fit: contain; }
.appx-logo--none { background: #F3F6FA; color: #9AA9BB; }
.appx-org__text { align-self: center; min-width: 0; }
.appx-org__text b { display: block; color: var(--kp-navy); font-size: 12.5px; font-weight: 500; line-height: 1.3; }
.appx-sub { display: block; margin-top: 2px; color: var(--kp-muted); font-size: 11px; line-height: 1.3; }

/* адрес и контакты — значок у первой строки */
.appx-ic-row { display: flex; align-items: flex-start; gap: 6px; }
.appx-ic-row + .appx-ic-row { margin-top: 5px; }
.appx-ic { flex: none; margin-top: 2px; color: #8A9BB0; }
.appx-line { display: block; }
.appx-line + .appx-line { margin-top: 2px; }
.appx-tel { color: var(--kp-ink); text-decoration: none; }
.appx-link { color: #1E5AA8; text-decoration: none; }
.appx-muted { color: var(--kp-muted); }
.appx-none { color: #A7B3C3; }

</style>
