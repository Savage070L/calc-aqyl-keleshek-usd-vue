<template>
  <!-- ══ Страница «Коммерческое предложение» — открывается кнопкой «Скачать в PDF» ══
       Просьба заказчика (30.11.2026): не печатать сразу, а сначала дать (необязательно)
       вписать ФИО страхователя и контакты менеджера; QR-коды на WhatsApp менеджера и на
       страницу продукта формируются сами. Справа — живой предпросмотр КП.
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
        <button type="button" class="kpb-btn primary" :disabled="busy" :aria-busy="busy ? 'true' : 'false'" @click="$emit('pdf')">
          <Icon v-if="busy" name="refresh" :size="18" :stroke="2" class="spin" />
          <Icon v-else name="download" :size="18" :stroke="2" />
          <span>{{ busy ? t('header.pdfBusy') : t('kpb.download') }}</span>
        </button>
      </div>
    </header>

    <div class="kpb-body">
      <form class="kpb-form" autocomplete="off" @submit.prevent>
        <p class="kpb-optional">{{ t('kpb.optional') }}</p>

        <section class="kpb-card">
          <h3><span class="kpb-num">1</span>{{ t('kpb.client') }}</h3>
          <label class="kpb-field">
            <span>{{ t('kpb.clientName') }}</span>
            <input v-model="kpInfo.client" type="text" :placeholder="t('kpb.clientPh')" maxlength="80">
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
          <p class="kpb-hint">{{ t('kpb.remember') }}</p>
        </section>

        <section class="kpb-card">
          <h3><span class="kpb-num">3</span>{{ t('kpb.qrTitle') }}</h3>
          <div class="kpb-qrs">
            <figure>
              <img v-if="kpQrWa" :src="kpQrWa" alt="">
              <span v-else class="kpb-qr-empty">{{ t('kpb.qrWaEmpty') }}</span>
              <figcaption>{{ t('kpb.qrWa') }}</figcaption>
            </figure>
            <figure v-if="kpQrProduct">
              <img :src="kpQrProduct" alt="">
              <figcaption>{{ t('kpb.qrProduct') }}</figcaption>
            </figure>
          </div>
        </section>

        <!-- 4. Приложение — перечни вузов и колледжей в конце PDF (03.12.2026); по умолчанию прикладываются -->
        <section class="kpb-card">
          <h3><span class="kpb-num">4</span>{{ t('kpb.appendix') }}</h3>
          <label class="kpb-check">
            <input v-model="kpInfo.eduList" type="checkbox">
            <span class="kpb-check__box"><Icon name="check" :size="16" :stroke="3" /></span>
            <span class="kpb-check__text"><b>{{ t('kpb.eduList') }}</b><small>{{ eduHint }}</small></span>
          </label>
        </section>
      </form>

      <!-- Предпросмотр — весь PDF (02.12.2026: «показывай КП полностью»): сверху тот же KpDocument,
           что уходит в файл (живой: меняется при вводе), ниже — листы расчёта картинками той же
           сборки, что и PDF. Всё уменьшено под ширину колонки. -->
      <section class="kpb-preview" :aria-label="t('kpb.preview')">
        <p class="kpb-preview__bar">{{ t('kpb.preview') }}</p>
        <div ref="stage" class="kpb-stage">
          <div class="kpb-paper" :style="{ zoom: scale }">
            <KpDocument :result="result" preview :appendix="kpInfo.eduList" />
          </div>
          <p class="kpb-after">{{ t('kpb.afterKp') }}</p>
          <p v-if="calcState === 'loading'" class="kpb-wait">
            <Icon name="refresh" :size="16" :stroke="2.2" class="kpb-spin" />{{ t('kpb.calcLoading') }}
          </p>
          <div v-if="calcPages.length" class="kpb-sheets" :style="{ zoom: scale }">
            <img v-for="(src, i) in calcPages" :key="i" :src="src" class="kpb-sheet" alt="" />
          </div>
          <!-- приложение — тот же компонент, что уходит в PDF (живой, как КП сверху) -->
          <template v-if="kpInfo.eduList">
            <p class="kpb-after">{{ t('kpb.afterCalc') }}</p>
            <div class="kpb-paper" :style="{ zoom: scale }">
              <KpEduAppendix preview />
            </div>
          </template>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import Icon from './Icon.vue';
import KpDocument from './KpDocument.vue';
import KpEduAppendix from './KpEduAppendix.vue';
import eduCounts from '../data/edu-counts.json';
import { useI18n } from '../i18n/index.js';
import { getProductConfig } from '../core/api.js';
import { kpInfo, kpQrWa, kpQrProduct } from '../composables/kpInfo.js';
import { renderCalcPages } from '../composables/exportPdf.js';

const props = defineProps({
  result: { type: Object, required: true },
  busy: { type: Boolean, default: false },   // PDF готовится
  frame: { type: Object, default: null },    // рамка калькулятора (.app-frame) — из неё листы расчёта
});
defineEmits(['close', 'pdf', 'print']);

const { t, tn } = useI18n();
const cfg = getProductConfig();
// «126 вузов и 582 колледжа — партнёры программы, по городам. В конце PDF.»
const eduHint = computed(() => t('kpb.eduListHint', {
  vuz: `${eduCounts.vuz} ${tn('kp.eduVuz', eduCounts.vuz)}`,
  college: `${eduCounts.college} ${tn('kp.eduCollege', eduCounts.college)}`,
}));

// Лист КП свёрстан на 1000 px — в колонке предпросмотра он уменьшается под её ширину
const DOC_W = 1000;
const stage = ref(null);
const scale = ref(0.6);
const ro = typeof ResizeObserver !== 'undefined'
  ? new ResizeObserver(([e]) => {
    const w = e.contentRect.width;
    if (w > 0) scale.value = Math.min(1, w / DOC_W);
  })
  : null;

// Листы расчёта — один раз при открытии (данные расчёта, пока открыта страница, не меняются).
// Чуть позже открытия: рисуются 1–2 с, страница КП не должна ждать.
const calcPages = ref([]);
const calcState = ref('idle');
let alive = true;
function loadCalcPages() {
  if (!props.frame) return;
  calcState.value = 'loading';
  renderCalcPages(props.frame)
    .then((pages) => { if (alive) { calcPages.value = pages; calcState.value = 'ready'; } })
    .catch((e) => { console.error('KP preview:', e); if (alive) calcState.value = 'error'; });
}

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
.kpb-optional { color: var(--muted); font-size: 13px; font-weight: 600; padding: 0 4px; }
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
.kpb-seg { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 3px; border: 1px solid var(--line-strong); border-radius: 12px; background: #FFFFFF; }
.kpb-seg button {
  height: 32px; border: 0; border-radius: 9px; background: transparent; color: var(--ink-2);
  font-family: inherit; font-size: 13.5px; font-weight: 700; cursor: pointer;
}
.kpb-seg button.on { background: var(--navy); color: #FFFFFF; }
.kpb-seg button:focus-visible { outline: 2px solid var(--blue-2); outline-offset: 1px; }
.kpb-hint { color: var(--muted); font-size: 12px; }
.kpb-qrs { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.kpb-qrs figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.kpb-qrs img { display: block; width: 100%; max-width: 132px; height: auto; border: 1px solid var(--line); border-radius: 12px; }
.kpb-qr-empty {
  display: flex; align-items: center; justify-content: center; width: 100%; max-width: 132px; aspect-ratio: 1;
  padding: 10px; border: 1px dashed var(--line-strong); border-radius: 12px;
  color: var(--muted); font-size: 12px; text-align: center; line-height: 1.35;
}
.kpb-qrs figcaption { color: var(--ink-2); font-size: 12.5px; font-weight: 700; text-align: center; }
/* галочка «Перечень вузов и колледжей» */
.kpb-check { position: relative; display: flex; align-items: flex-start; gap: 12px; cursor: pointer; }
.kpb-check input { position: absolute; left: 0; top: 0; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.kpb-check__box {
  display: flex; align-items: center; justify-content: center; flex: none; width: 24px; height: 24px; margin-top: 1px;
  border: 1.5px solid var(--line-strong); border-radius: 7px; background: #FFFFFF; color: transparent;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.kpb-check input:checked + .kpb-check__box { background: var(--green); border-color: var(--green); color: #FFFFFF; }
.kpb-check input:focus-visible + .kpb-check__box { outline: 2px solid var(--blue-2); outline-offset: 2px; }
.kpb-check__text { display: flex; flex-direction: column; gap: 2px; }
.kpb-check__text b { color: var(--ink); font-size: 14px; font-weight: 700; line-height: 1.35; }
.kpb-check__text small { color: var(--muted); font-size: 12px; line-height: 1.4; }

.kpb-preview { display: flex; flex-direction: column; gap: 8px; min-height: 0; min-width: 0; }
.kpb-preview__bar { color: var(--ink-2); font-size: 13px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; padding: 0 4px; }
.kpb-stage {
  flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden;
  padding: 0; border: 1px solid var(--line); border-radius: var(--radius); background: #FFFFFF; box-shadow: var(--shadow);
}
.kpb-paper { width: 1000px; padding: 24px; box-sizing: border-box; }
/* подпись перед листами расчёта — разделитель внутри предпросмотра */
.kpb-after {
  margin: 4px 14px 0; padding: 10px 12px; border-top: 1px dashed var(--line-strong);
  color: var(--muted); font-size: 12.5px; font-weight: 600; text-align: center;
}
.kpb-wait { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 18px 12px 24px; color: var(--ink-2); font-size: 13px; font-weight: 600; }
.kpb-spin { animation: kpb-spin 0.9s linear infinite; }
@keyframes kpb-spin { to { transform: rotate(360deg); } }
/* листы расчёта — как страницы PDF: белый лист с полями, тень, зазор между листами */
.kpb-sheets { width: 1000px; padding: 8px 24px 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 22px; }
.kpb-sheet {
  display: block; width: 100%; height: auto; padding: 26px; box-sizing: border-box; background: #FFFFFF;
  border: 1px solid #E3EAF2; border-radius: 6px; box-shadow: 0 8px 24px rgba(16, 41, 74, 0.10);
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
