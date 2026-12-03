<template>
  <!-- ══ Приложение к КП: перечни вузов и колледжей — партнёров программы ══
       03.12.2026, заказчик: «про вузы нужно добавить списки и колледжи», затем «в КП также с логотипами,
       контактами, адресами, со всеми данными. Также как в калькуляторе». В PDF и при печати — после листов
       расчёта, каждый перечень с нового листа; на экране скрыто (в предпросмотре страницы КП — видно, prop preview).
       Прикладывать или нет — галочка на странице КП (kpInfo.eduList).
       Таблица — как на вкладках «Вузы» / «Колледжи»: логотип и название, адрес, контакты, сайт; по городам
       (по алфавиту), внутри города — по алфавиту. Раскладка и данные — composables/eduAppendix.js.
       В PDF перечни рисуются не этим компонентом, а текстом (composables/pdfAppendix.js), с той же раскладкой:
       картинкой листы весили бы десятки мегабайт. Этот — для страницы КП и печати браузера: при печати строка
       не разрывается, шапка таблицы повторяется на каждом листе. -->
  <div class="kp-appx" :class="{ 'kp-appx--preview': preview }" :lang="locale" :data-ready="parts.length ? '1' : null">
    <section v-for="part in parts" :key="part.kind" class="appx-part">
      <div class="appx-top">
        <img class="appx-top__logo" :src="slDark" alt="Standard Life">
        <p class="appx-top__crumb">{{ t('kp.appendixEyebrow') }}</p>
      </div>
      <div class="appx-head">
        <h2 class="appx-h2">{{ part.title }}</h2>
        <span class="appx-total">{{ part.total }} {{ part.word }}</span>
      </div>
      <p class="appx-note">{{ t('kp.appendixNote') }}</p>

      <table class="appx-table">
        <colgroup><col class="appx-c1"><col class="appx-c2"><col class="appx-c3"><col class="appx-c4"></colgroup>
        <thead>
          <tr>
            <th>{{ t('edu.name') }}</th>
            <th>{{ t('edu.address') }}</th>
            <th>{{ t('edu.contacts') }}</th>
            <th>{{ t('edu.site') }}</th>
          </tr>
        </thead>
        <tbody v-for="g in part.groups" :key="g.key">
          <tr class="appx-city-row">
            <td colspan="4"><p class="appx-city"><b>{{ g.label }}</b><span>{{ g.count }}</span></p></td>
          </tr>
          <tr v-for="x in g.items" :key="x.id" class="appx-tr">
            <td>
              <div class="appx-org">
                <img v-if="x.logo" :src="`${BASE}${x.logo}`" class="appx-logo" alt="" width="32" height="32" decoding="async">
                <span v-else class="appx-logo appx-logo--none"><Icon :name="part.kind === 'vuz' ? 'cap' : 'briefcase'" :size="16" :stroke="2" /></span>
                <div class="appx-org__text">
                  <b>{{ x.name }}</b>
                  <span v-if="x.sub" class="appx-sub">{{ x.sub }}</span>
                </div>
              </div>
            </td>
            <td>
              <span v-for="a in x.address" :key="a" class="appx-line"><template v-for="(seg, i) in softAddr(a)" :key="i"><wbr v-if="i">{{ seg }}</template></span>
              <span v-if="x.region" class="appx-line appx-muted">{{ x.region }}</span>
              <span v-if="!x.address.length && !x.region" class="appx-none">—</span>
            </td>
            <td>
              <a v-for="p in x.phones" :key="p" :href="`tel:${telOf(p)}`" class="appx-line appx-link">{{ p }}</a>
              <a v-for="e in x.emails" :key="e" :href="`mailto:${e}`" class="appx-line appx-link"><template v-for="(seg, i) in soft(e)" :key="i"><wbr v-if="i">{{ seg }}</template></a>
              <span v-if="!x.phones.length && !x.emails.length" class="appx-none">—</span>
            </td>
            <td>
              <a v-for="w in x.sites" :key="w.href" :href="w.href" target="_blank" rel="noopener noreferrer" class="appx-line appx-link"><template v-for="(seg, i) in soft(w.text)" :key="i"><wbr v-if="i">{{ seg }}</template></a>
              <span v-if="!x.sites.length" class="appx-none">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import Icon from './Icon.vue';
import { useI18n } from '../i18n/index.js';
import { loadEduLists } from '../composables/eduLists.js';
import { appendixParts } from '../composables/eduAppendix.js';
import { soft, softAddr, telOf } from '../composables/eduFormat.js';
import slDark from '../assets/kp/sl-logo-dark.svg';

defineProps({
  preview: { type: Boolean, default: false },   // показать на экране (страница КП)
});

const { t, tn, locale } = useI18n();
const BASE = import.meta.env.BASE_URL || '/';   // логотипы — в public/edu-logos

const lists = ref(null);
let alive = true;
onMounted(() => {
  loadEduLists().then((v) => { if (alive) lists.value = v; }).catch((e) => console.error('edu lists:', e));
});
onBeforeUnmount(() => { alive = false; });

// раскладка — общая с PDF (composables/eduAppendix.js)
const parts = computed(() => (lists.value ? appendixParts(lists.value, { t, tn }) : []));
</script>

<style scoped>
/* Палитра и шрифт — как у КП (KpDocument.vue); ширина вёрстки 1000 px, при печати — тот же zoom.
   Размеры — те же, что в PDF (composables/pdfAppendix.js, объект L): меняя здесь, поменяйте и там. */
.kp-appx {
  --kp-blue-dark: #1D3650; --kp-green: #47903C;
  --kp-text: #213449; --kp-muted: #6E7E8E; --kp-frame: #DDE4EC;
  display: none;
  background: #FFFFFF;
  color: var(--kp-text);
  font-family: 'NeoSansPro', 'TengeSign', -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
  font-size: 14px; line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.kp-appx--preview { display: block; }
@media print {
  .kp-appx { display: block; zoom: 0.72; }
  .appx-part { break-before: page; }
  .appx-tr { break-inside: avoid; }
  .appx-city-row { break-inside: avoid; break-after: avoid; }
}
.appx-part + .appx-part { margin-top: 28px; }

.appx-top {
  display: flex; align-items: center; justify-content: space-between; gap: 18px;
  padding: 2px 4px 14px; margin-bottom: 16px; border-bottom: 1px solid var(--kp-frame);
}
.appx-top__logo { display: block; width: 140px; height: auto; }
.appx-top__crumb { margin: 0; color: var(--kp-muted); font-size: 12.5px; font-weight: 700; text-align: right; line-height: 1.35; }

.appx-head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; }
.appx-h2 { margin: 0; color: var(--kp-blue-dark); font-size: 25px; font-weight: 800; line-height: 1.15; letter-spacing: -0.02em; }
.appx-total { flex: none; color: var(--kp-green); font-size: 15px; font-weight: 800; white-space: nowrap; }
.appx-note { margin: 6px 0 0; max-width: 760px; color: var(--kp-muted); font-size: 12.5px; line-height: 1.45; }

/* Таблица — как на вкладках калькулятора: логотип и название | адрес | контакты | сайт */
.appx-table { width: 100%; margin-top: 14px; border-collapse: collapse; table-layout: fixed; }
.appx-c1 { width: 38%; }
.appx-c2 { width: 23%; }
.appx-c3 { width: 22.5%; }
.appx-c4 { width: 16.5%; }
.appx-table th {
  padding: 7px 8px; background: #F3F6FA; border-bottom: 1px solid #E3EAF2;
  color: #3B4A60; text-align: left; font-size: 11.5px; font-weight: 700; line-height: 1.3;
}
/* город: строка таблицы во всю ширину */
.appx-city-row td { padding: 12px 0 0; }
.appx-city {
  display: flex; align-items: baseline; gap: 8px;
  margin: 0; padding-bottom: 5px; border-bottom: 2px solid #E6F1E3;
  color: var(--kp-blue-dark); font-size: 14.5px; line-height: 1.3;
}
.appx-city b { font-weight: 800; }
.appx-city span { color: var(--kp-green); font-size: 12.5px; font-weight: 800; }
.appx-tr td {
  padding: 7px 8px; vertical-align: top; border-bottom: 1px solid #EEF2F7;
  color: #3B4A60; font-size: 11.5px; line-height: 1.35; overflow-wrap: break-word;
}
.appx-org { display: flex; align-items: flex-start; gap: 10px; }
.appx-logo {
  flex: none; box-sizing: border-box; width: 32px; height: 32px; border-radius: 8px;
  border: 1px solid #E3EAF2; background: #FFFFFF; object-fit: contain;
}
.appx-logo--none { display: flex; align-items: center; justify-content: center; background: #F6F9FC; color: #A7B3C3; }
.appx-org__text { min-width: 0; }
.appx-org__text b { display: block; color: var(--kp-text); font-size: 12.5px; font-weight: 700; line-height: 1.3; }
.appx-sub { display: block; margin-top: 1px; color: var(--kp-muted); font-size: 11px; line-height: 1.3; }
.appx-line { display: block; }
.appx-line + .appx-line { margin-top: 2px; }
.appx-muted { color: var(--kp-muted); }
.appx-link { color: #1E5AA8; text-decoration: none; }
.appx-none { color: #A7B3C3; }
</style>
