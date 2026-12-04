<template>
  <!-- ══ Страница «Коммерческое предложение» — открывается кнопкой «Сформировать КП» (до 04.12.2026 — «Скачать в PDF») ══
       Просьба заказчика (30.11.2026): не печатать сразу, а сначала дать (необязательно)
       вписать ФИО страхователя и контакты менеджера; QR-коды на WhatsApp менеджера и на
       страницу продукта формируются сами (в форме не показываются — 04.12.2026). Слева ещё «Состав КП» —
       галочки блоков (конструктор). Справа — предпросмотр всего PDF листами.
       Раскладка — как у генератора КП «Пенсионный аннуитет»: форма слева, лист справа. -->
  <div class="kpb" role="dialog" aria-modal="true" :aria-label="t('kpb.title')" @keydown.esc="$emit('close')">
    <header class="kpb-top">
      <button ref="backBtn" type="button" class="kpb-back" @click="$emit('close')">
        <Icon name="chevron" :size="18" :stroke="2.2" class="kpb-back__chev" />
        <span>{{ t('kpb.back') }}</span>
      </button>
      <div class="kpb-title">
        <b>{{ t('kpb.title') }}</b>
        <span>{{ cfg.productTitle }}</span>
      </div>
      <div class="kpb-actions">
        <button type="button" class="kpb-btn" @click="$emit('print')">
          <Icon name="printer" :size="18" :stroke="2" /><span>{{ t('kpb.print') }}</span>
        </button>
        <button type="button" class="kpb-btn primary" :disabled="busy || !kpHasContent" :aria-busy="busy ? 'true' : 'false'" @click="$emit('pdf')">
          <Icon v-if="busy" name="refresh" :size="18" :stroke="2" class="spin" />
          <Icon v-else name="download" :size="18" :stroke="2" />
          <span>{{ busy ? t('header.pdfBusy') : t('kpb.download') }}</span>
        </button>
      </div>
    </header>

    <div class="kpb-body">
      <form class="kpb-form" autocomplete="off" @submit.prevent>
        <section class="kpb-card">
          <h3><span class="kpb-num">1</span>{{ t('kpb.client') }}</h3>
          <label class="kpb-field">
            <span>{{ t('kpb.clientName') }}</span>
            <input v-model="kpInfo.client" type="text" :placeholder="t('kpb.clientPh')" maxlength="80">
          </label>
          <!-- обращение к клиенту — на обложке КП (04.12.2026); пусто — по умолчанию, оно и видно в поле серым -->
          <label class="kpb-field">
            <span>{{ t('kpb.greet') }}</span>
            <textarea v-model="kpInfo.greetText" rows="4" maxlength="260" :placeholder="greetDefault"></textarea>
          </label>
        </section>

        <section class="kpb-card">
          <h3><span class="kpb-num">2</span>{{ t('kpb.manager') }}</h3>
          <label class="kpb-field">
            <span>{{ t('kpb.managerName') }}</span>
            <input v-model="kpInfo.managerName" type="text" :placeholder="t('kpb.managerPh')" maxlength="80">
          </label>
          <label class="kpb-field">
            <span>{{ t('kpb.phone') }}</span>
            <input v-model="kpInfo.managerPhone" type="tel" inputmode="tel" placeholder="+7 700 000 00 00" maxlength="24">
          </label>
          <div class="kpb-field">
            <span>{{ t('kpb.wa') }}</span>
            <div class="kpb-seg" role="radiogroup" :aria-label="t('kpb.wa')">
              <button type="button" role="radio" :aria-checked="kpInfo.waSame" :class="{ on: kpInfo.waSame }" @click="kpInfo.waSame = true">{{ t('kpb.waSame') }}</button>
              <button type="button" role="radio" :aria-checked="!kpInfo.waSame" :class="{ on: !kpInfo.waSame }" @click="kpInfo.waSame = false">{{ t('kpb.waOther') }}</button>
            </div>
          </div>
          <label v-if="!kpInfo.waSame" class="kpb-field">
            <span>{{ t('kpb.waNumber') }}</span>
            <input v-model="kpInfo.managerWa" type="tel" inputmode="tel" placeholder="+7 700 000 00 00" maxlength="24">
          </label>
          <label class="kpb-field">
            <span>{{ t('kpb.email') }}</span>
            <input v-model="kpInfo.managerEmail" type="email" inputmode="email" placeholder="name@standardlife.kz" maxlength="80">
          </label>
        </section>

        <!-- 3. Состав КП — конструктор (04.12.2026, пользователь: «пусть КП будет как конструктор: каждый блок можно
             добавить или исключить, так же как вузы и колледжи»). Группы — по листам; галочка группы — все её блоки.
             Всё включено при каждом открытии (не запоминается, как и вузы с колледжами). -->
        <section class="kpb-card">
          <h3><span class="kpb-num">3</span>{{ t('kpb.blocks') }}</h3>
          <div v-for="g in groups" :key="g.key" class="kpb-group">
            <button type="button" class="kpb-check kpb-group__head" :aria-pressed="g.all ? 'true' : 'false'" @click="setGroup(g, !g.all)">
              <span class="kpb-check__box" :class="{ on: g.all, part: g.some && !g.all }">
                <Icon v-if="g.all" name="check" :size="14" :stroke="3" /><i v-else-if="g.some" class="kpb-check__dash"></i>
              </span>
              <b>{{ t(`kpb.groups.${g.key}`) }}</b>
            </button>
            <label v-for="item in g.items" :key="item.key" class="kpb-check kpb-check--sm">
              <input v-model="item.model[item.field]" type="checkbox">
              <span class="kpb-check__box"><Icon name="check" :size="14" :stroke="3" /></span>
              <span class="kpb-check__text">{{ t(`kpb.block.${item.key}`) }}</span>
            </label>
          </div>
        </section>
      </form>

      <!-- Предпросмотр — весь PDF листами, как в файле (04.12.2026, пользователь: «показывать, что и как уйдёт на
           какую страницу»): КП — живой KpDocument (меняется при вводе), расчёт — картинками той же сборки, что PDF,
           приложение — по раскладке PDF. Внизу каждого листа — «Стр. N из X», как в файле. Ширина — по колонке. -->
      <section class="kpb-preview" :aria-label="t('kpb.preview')">
        <!-- масштаб предпросмотра — кнопками − / + (04.12.2026, пользователь: «слишком близко к нам»); число — «по ширине» -->
        <div class="kpb-preview__bar">
          <p>{{ t('kpb.preview') }}<span v-if="pageTotal"> · {{ pageTotal }} {{ tn('kpb.pages', pageTotal) }}</span></p>
          <div class="kpb-zoom" role="group" :aria-label="t('kpb.zoom')">
            <button type="button" :disabled="scale <= ZOOMS[0] + 0.001" :aria-label="t('kpb.zoomOut')" :title="t('kpb.zoomOut')" @click="zoomBy(-1)">
              <Icon name="op-minus" :size="16" :stroke="2.4" />
            </button>
            <button type="button" class="kpb-zoom__val" :title="t('kpb.zoomFit')" @click="setZoom(null)">{{ Math.round(scale * 100) }}%</button>
            <button type="button" :disabled="scale >= ZOOMS[ZOOMS.length - 1] - 0.001" :aria-label="t('kpb.zoomIn')" :title="t('kpb.zoomIn')" @click="zoomBy(1)">
              <Icon name="op-plus" :size="16" :stroke="2.4" />
            </button>
          </div>
        </div>
        <div ref="stage" class="kpb-stage">
          <div class="kpb-doc" :style="{ zoom: scale }">
            <KpDocument :result="result" preview :appendix="kpEduKinds.length > 0" :first-page="1" :page-total="pageTotal"
                        @pages="kpPages = $event" />
            <p v-if="calcState === 'loading'" class="kpb-wait">
              <Icon name="refresh" :size="16" :stroke="2.2" class="kpb-spin" />{{ t('kpb.calcLoading') }}
            </p>
            <div v-for="(src, i) in calcPages" :key="`${calcKey}-${i}`" class="kpb-sheet">
              <img :src="src" alt="" width="1000" height="1437" />
              <span class="kpb-pno">{{ pageLabel(kpPages + i + 1) }}</span>
            </div>
            <!-- приложение — тот же компонент, что уходит в печать; листы — по раскладке PDF -->
            <KpEduAppendix v-if="kpEduKinds.length" preview :kinds="kpEduKinds" :first-page="kpPages + calcPages.length + 1"
                           :page-total="pageTotal" @pages="appxPages = $event" />
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import Icon from './Icon.vue';
import KpDocument from './KpDocument.vue';
import KpEduAppendix from './KpEduAppendix.vue';
import { useI18n } from '../i18n/index.js';
import { getProductConfig } from '../core/api.js';
import { kpInfo, kpEduKinds, KP_GROUPS, kpCalcOff, kpHasContent, kpGreeting } from '../composables/kpInfo.js';
import { renderCalcPages, SHEET } from '../composables/exportPdf.js';

const props = defineProps({
  result: { type: Object, required: true },
  busy: { type: Boolean, default: false },   // PDF готовится
  frame: { type: Object, default: null },    // рамка калькулятора (.app-frame) — из неё листы расчёта
});
defineEmits(['close', 'pdf', 'print']);

const { t, tn } = useI18n();
const cfg = getProductConfig();

// обращение по умолчанию — подсказкой в пустом поле (по ФИО страхователя и полу родителя)
const greetDefault = computed(() => {
  const g = kpGreeting(t, { gender: props.result.gender, product: cfg.productTitle, own: false });
  return `${g.head} ${g.body}`;
});

// ── Состав КП: группы по листам; последняя — приложение (перечни вузов и колледжей, kpInfo.edu) ──
const groups = computed(() => [
  ...KP_GROUPS.map((g) => ({ key: g.key, items: g.blocks.map((k) => ({ key: k, model: kpInfo.blocks, field: k })) })),
  { key: 'appendix', items: ['vuz', 'college'].map((k) => ({ key: k, model: kpInfo.edu, field: k })) },
].map((g) => ({ ...g, all: g.items.every((i) => i.model[i.field]), some: g.items.some((i) => i.model[i.field]) })));
function setGroup(g, on) { g.items.forEach((i) => { i.model[i.field] = on; }); }

// ── Предпросмотр: листы PDF — 1000 × 1437 px с полями 28 px; масштаб — по ширине колонки (04.12.2026, пользователь:
//    «КП только на какую-то часть, справа всё пусто»: раньше масштаб был не больше 1 — на широком экране лист
//    оставался 1000 px). Лист + отступы колонки — 1104 px. ──
const DOC_W = SHEET.W + SHEET.MARGIN * 2 + 48;
const stage = ref(null);
const fit = ref(0.6);                                        // по ширине колонки
const ro = typeof ResizeObserver !== 'undefined'
  ? new ResizeObserver(([e]) => {
    const w = e.contentRect.width;
    if (w > 0) fit.value = w / DOC_W;
  })
  : null;
// Масштаб — кнопками − / + (04.12.2026, пользователь: «сделай +-, а то слишком близко»): шаги как в просмотре PDF;
// по умолчанию — по ширине колонки, но не крупнее 100 %. Выбранный запоминается в этом браузере.
const ZOOMS = [0.25, 0.33, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
const ZOOM_KEY = 'aqyl-kp-zoom';
function readZoom() {
  try { const v = parseFloat(localStorage.getItem(ZOOM_KEY)); return ZOOMS.includes(v) ? v : null; } catch { return null; }
}
const userZoom = ref(readZoom());                            // null — по ширине (не больше 100 %)
const scale = computed(() => userZoom.value ?? Math.min(1, fit.value));
function setZoom(z) {
  userZoom.value = z;
  try { if (z == null) localStorage.removeItem(ZOOM_KEY); else localStorage.setItem(ZOOM_KEY, String(z)); } catch { /* без запоминания */ }
}
function zoomBy(dir) {
  const cur = scale.value;
  const next = dir > 0 ? ZOOMS.find((z) => z > cur + 0.005) : [...ZOOMS].reverse().find((z) => z < cur - 0.005);
  if (next) setZoom(next);
}

// Листы расчёта — картинками той же сборки, что PDF; заново — когда меняются галочки блоков расчёта
const calcPages = ref([]);
const calcState = ref('idle');
const calcKey = ref(0);
let alive = true;
let calcSeq = 0;
function loadCalcPages() {
  if (!props.frame) return;
  const my = ++calcSeq;
  calcState.value = 'loading';
  renderCalcPages(props.frame, { calcOff: kpCalcOff.value })
    .then((pages) => {
      if (!alive || my !== calcSeq) return;
      calcPages.value = pages;
      calcKey.value += 1;
      calcState.value = 'ready';
    })
    .catch((e) => { console.error('KP preview:', e); if (alive && my === calcSeq) calcState.value = 'error'; });
}
let calcTimer = 0;
watch(() => kpCalcOff.value.join(), () => {
  clearTimeout(calcTimer);
  calcTimer = setTimeout(loadCalcPages, 300);
});

// Нумерация: листы КП (KpDocument — с учётом выключенных листов и переполнения), расчёта, приложения
const kpPages = ref(3);
const appxPages = ref(null);   // null — раскладка приложения ещё считается
watch(() => kpEduKinds.value.join(), () => { appxPages.value = null; });
const pageTotal = computed(() => {
  if (calcState.value !== 'ready') return 0;
  if (kpEduKinds.value.length && appxPages.value == null) return 0;
  return kpPages.value + calcPages.value.length + (kpEduKinds.value.length ? appxPages.value : 0);
});
const pageLabel = (n) => (pageTotal.value ? t('kp.pageOf', { n, total: pageTotal.value }) : t('kp.pageN', { n }));

const backBtn = ref(null);
onMounted(() => {
  if (stage.value) ro?.observe(stage.value);
  setTimeout(loadCalcPages, 200);
  // страница под окном не прокручивается, пока открыт КП
  document.documentElement.classList.add('kpb-open');
  backBtn.value?.focus();
});
onBeforeUnmount(() => {
  alive = false;
  clearTimeout(calcTimer);
  ro?.disconnect();
  document.documentElement.classList.remove('kpb-open');
});
</script>

<style>
/* пока открыт КП — страница под ним не прокручивается */
html.kpb-open, html.kpb-open body { overflow: hidden; }
/* при печати (Ctrl+P или кнопка «Печать») — только документ, без этой страницы */
@media print {
  .kpb { display: none !important; }
  html.kpb-open, html.kpb-open body { overflow: visible; }
}
</style>

<style scoped>
.kpb {
  position: fixed; inset: 0; z-index: 1000;
  display: flex; flex-direction: column;
  background: var(--page);
  color: var(--ink);
}
/* ── Верхняя полоса — как шапка калькулятора ── */
.kpb-top {
  display: flex; align-items: center; gap: 16px; flex: none;
  padding: 10px 20px;
  background:
    radial-gradient(120% 140% at 78% 0%, rgba(124, 192, 75, 0.22) 0%, rgba(124, 192, 75, 0) 38%),
    linear-gradient(100deg, #10294A 0%, #16385F 55%, #1E4A73 100%);
  color: #FFFFFF;
}
.kpb-back {
  display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px 0 10px;
  border: 1px solid rgba(255, 255, 255, 0.28); border-radius: 999px; background: rgba(255, 255, 255, 0.08);
  color: #FFFFFF; font-family: inherit; font-size: 13.5px; font-weight: 700; cursor: pointer; white-space: nowrap;
}
.kpb-back:hover { background: rgba(255, 255, 255, 0.16); }
.kpb-back__chev { transform: rotate(90deg); }
.kpb-title { display: flex; flex-direction: column; min-width: 0; flex: 1 1 auto; }
.kpb-title b { font-size: 18px; font-weight: 800; line-height: 1.2; }
.kpb-title span { font-size: 12.5px; color: rgba(255, 255, 255, 0.78); letter-spacing: 0.04em; }
.kpb-actions { display: flex; gap: 10px; flex: none; }
.kpb-btn {
  display: inline-flex; align-items: center; gap: 8px; height: 38px; padding: 0 16px; border-radius: 999px;
  border: 1px solid #D5DFEA; background: #FFFFFF; color: var(--ink);
  font-family: inherit; font-size: 14px; font-weight: 700; cursor: pointer; white-space: nowrap;
}
.kpb-btn:hover:not(:disabled) { background: #EEF4FB; }
.kpb-btn.primary { border-color: rgba(255, 255, 255, 0.24); background: #2E6DB4; color: #FFFFFF; }
.kpb-btn.primary:hover:not(:disabled) { background: #3A7BC4; }
.kpb-btn:disabled { opacity: 0.6; cursor: default; }
.kpb-back:focus-visible, .kpb-btn:focus-visible { outline: 2px solid #8ED15A; outline-offset: 2px; }
.spin { animation: kpb-spin 0.9s linear infinite; }
@keyframes kpb-spin { to { transform: rotate(360deg); } }

/* ── Тело: форма слева, предпросмотр справа ── */
.kpb-body {
  flex: 1 1 auto; min-height: 0;
  display: grid; grid-template-columns: minmax(300px, 380px) minmax(0, 1fr); gap: 16px;
  padding: 16px; overflow: hidden;
}
.kpb-form { display: flex; flex-direction: column; gap: 12px; min-height: 0; overflow-y: auto; padding: 2px 4px 2px 2px; }
.kpb-card {
  display: flex; flex-direction: column; gap: 10px; padding: 14px 16px 16px;
  border: 1px solid var(--line); border-radius: var(--radius); background: var(--card); box-shadow: var(--shadow);
}
.kpb-card h3 { display: flex; align-items: center; gap: 10px; color: var(--ink); font-size: 16px; font-weight: 800; }
.kpb-num {
  display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 8px;
  background: var(--green-soft); color: var(--green); font-size: 13px; font-weight: 800;
}
.kpb-field { display: flex; flex-direction: column; gap: 5px; }
.kpb-field > span { color: var(--ink-2); font-size: 13px; font-weight: 700; }
.kpb-field input {
  height: 40px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: 12px; background: #FFFFFF;
  color: var(--ink); font-family: inherit; font-size: 15px;
}
.kpb-field input:focus { outline: none; border-color: var(--blue-2); box-shadow: 0 0 0 3px rgba(46, 109, 180, 0.15); }
.kpb-field textarea {
  min-height: 92px; padding: 9px 12px; border: 1px solid var(--line-strong); border-radius: 12px; background: #FFFFFF;
  color: var(--ink); font-family: inherit; font-size: 14px; line-height: 1.45; resize: vertical;
}
.kpb-field textarea:focus { outline: none; border-color: var(--blue-2); box-shadow: 0 0 0 3px rgba(46, 109, 180, 0.15); }
.kpb-seg { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 3px; border: 1px solid var(--line-strong); border-radius: 12px; background: #FFFFFF; }
.kpb-seg button {
  height: 32px; border: 0; border-radius: 9px; background: transparent; color: var(--ink-2);
  font-family: inherit; font-size: 13.5px; font-weight: 700; cursor: pointer;
}
.kpb-seg button.on { background: var(--navy); color: #FFFFFF; }
.kpb-seg button:focus-visible { outline: 2px solid var(--blue-2); outline-offset: 1px; }
/* «Состав КП» — галочки блоков по группам (листам); галочка группы — все её блоки сразу */
.kpb-group { display: flex; flex-direction: column; gap: 6px; }
.kpb-group + .kpb-group { margin-top: 6px; padding-top: 10px; border-top: 1px solid var(--line); }
.kpb-group__head {
  align-items: center; padding: 0; border: 0; background: none; font-family: inherit; text-align: left;
  color: var(--ink); font-size: 14px;
}
.kpb-group__head b { font-weight: 800; }
.kpb-group__head:focus-visible { outline: 2px solid var(--blue-2); outline-offset: 3px; border-radius: 6px; }
.kpb-check { position: relative; display: flex; align-items: flex-start; gap: 12px; cursor: pointer; }
.kpb-check input { position: absolute; left: 0; top: 0; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.kpb-check__box {
  display: flex; align-items: center; justify-content: center; flex: none; width: 24px; height: 24px; margin-top: 1px;
  border: 1.5px solid var(--line-strong); border-radius: 7px; background: #FFFFFF; color: transparent;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.kpb-check input:checked + .kpb-check__box,
.kpb-check__box.on, .kpb-check__box.part { background: var(--green); border-color: var(--green); color: #FFFFFF; }
.kpb-check__dash { display: block; width: 10px; height: 2.5px; border-radius: 2px; background: #FFFFFF; }   /* группа включена частично */
/* блок внутри группы — мельче и с отступом под галочкой группы */
.kpb-check--sm { gap: 10px; padding-left: 34px; }
.kpb-check--sm .kpb-check__box { width: 20px; height: 20px; border-radius: 6px; margin-top: 0; }
.kpb-check--sm .kpb-check__text { color: var(--ink); font-size: 13.5px; line-height: 1.45; }
.kpb-check input:focus-visible + .kpb-check__box { outline: 2px solid var(--blue-2); outline-offset: 2px; }
.kpb-check__text { display: flex; flex-direction: column; gap: 2px; }

.kpb-preview { display: flex; flex-direction: column; gap: 8px; min-height: 0; min-width: 0; }
.kpb-preview__bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 4px; }
.kpb-preview__bar p { color: var(--ink-2); font-size: 13px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; }
/* масштаб: − 100 % + */
.kpb-zoom { display: flex; align-items: center; gap: 2px; flex: none; padding: 2px; border: 1px solid var(--line-strong); border-radius: 10px; background: #FFFFFF; }
.kpb-zoom button {
  display: flex; align-items: center; justify-content: center; min-width: 30px; height: 28px; padding: 0 6px;
  border: 0; border-radius: 8px; background: transparent; color: var(--ink); font-family: inherit; font-size: 13px; font-weight: 700; cursor: pointer;
}
.kpb-zoom button:hover:not(:disabled) { background: #EEF4FB; }
.kpb-zoom button:disabled { opacity: 0.4; cursor: default; }
.kpb-zoom button:focus-visible { outline: 2px solid var(--blue-2); outline-offset: 1px; }
.kpb-zoom__val { min-width: 54px !important; font-variant-numeric: tabular-nums; }
/* предпросмотр — как просмотр PDF: серый фон, листы во всю ширину колонки */
.kpb-stage {
  flex: 1 1 auto; min-height: 0; overflow: auto;   /* крупнее колонки (кнопка +) — прокрутка и вбок */
  padding: 0; border: 1px solid var(--line); border-radius: var(--radius); background: #E6ECF2; box-shadow: var(--shadow);
}
.kpb-doc { width: 1056px; margin: 0 auto; padding: 24px; display: flex; flex-direction: column; gap: 28px; }   /* мельче колонки — по центру */
.kpb-wait { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 18px 12px 24px; color: var(--ink-2); font-size: 13px; font-weight: 600; }
.kpb-spin { animation: kpb-spin 0.9s linear infinite; }
@keyframes kpb-spin { to { transform: rotate(360deg); } }
/* листы расчёта — как страницы PDF (и листы КП, KpDocument.vue): содержимое 1000 × 1437, поля 28, номер внизу */
.kpb-sheet {
  position: relative; box-sizing: border-box; width: 1056px; min-height: 1493px; padding: 28px;
  background: #FFFFFF; border-radius: 4px; box-shadow: 0 6px 22px rgba(16, 41, 74, 0.14);
}
.kpb-sheet img { display: block; width: 1000px; height: auto; }
.kpb-pno {
  position: absolute; right: 28px; bottom: 7px; color: #000000; line-height: 1; white-space: nowrap;
  font-family: 'NeoSansPro', Arial, sans-serif; font-size: 8.7px;
}

/* Узкий экран: всё одной колонкой, прокручивается вся страница */
@media (max-width: 900px) {
  .kpb-body { grid-template-columns: minmax(0, 1fr); overflow-y: auto; }
  /* ряды — по содержимому: с min-height: 0 (для колонок на компьютере) сетка делила высоту экрана
     пополам, и форма наезжала на предпросмотр (03.12.2026) */
  .kpb-form, .kpb-preview { min-height: auto; }
  .kpb-form { overflow: visible; }
  .kpb-stage { overflow: visible; flex: none; }
  .kpb-title span { display: none; }
}
@media (max-width: 560px) {
  .kpb-top { flex-wrap: wrap; padding: 10px 12px; gap: 10px; }
  .kpb-title { order: -1; flex-basis: 100%; }
  .kpb-actions { margin-left: auto; }
  .kpb-btn { padding: 0 12px; }
  .kpb-body { padding: 10px; }
}
</style>
