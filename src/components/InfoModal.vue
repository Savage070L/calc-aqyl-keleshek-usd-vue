<template>
  <Teleport to="body">
    <div v-if="open" class="overlay" @click.self="$emit('close')">
      <!-- «О программе» (02.12.2026, заказчик: «оформи красиво, живо и интересно»). Дисклеймера здесь
           нет — он на странице расчёта и в PDF. Картинки — те же, что в калькуляторе: обложка — баннер
           карточки программы, «цель» — книги и шапочка, «покрытие» — щит с монетами. -->
      <div class="modal" role="dialog" aria-modal="true" :aria-label="title">
        <header class="m-cover" :style="{ backgroundImage: `url(${banner})` }">
          <div class="m-cover__text">
            <span class="m-kicker">{{ t('productSubtitle') }}</span>
            <h2>{{ cfg.productTitle }}</h2>
            <p class="m-lead">{{ t('program.familyProtection') }}</p>
          </div>
          <button type="button" class="m-close" :aria-label="t('info.close')" @click="$emit('close')">
            <Icon name="close" :size="18" :stroke="2.2" />
          </button>
        </header>

        <div class="m-body">
          <p class="m-about">{{ t('info.about') }}</p>

          <!-- три цифры программы -->
          <div class="m-stats">
            <div class="m-stat m-stat--yield">
              <span class="m-stat__ic"><Icon name="briefcase" :size="19" :stroke="2" /></span>
              <b class="m-stat__big">{{ yieldText }}</b>
              <span class="m-stat__label">{{ t('program.yieldLabel') }}</span>
              <span class="m-stat__text">{{ incomeText }}</span>
            </div>
            <div class="m-stat m-stat--state">
              <span class="m-stat__ic"><Icon name="bank" :size="19" :stroke="2" /></span>
              <b class="m-stat__big">{{ stateText }}</b>
              <span class="m-stat__label">{{ t('program.stateLabel') }}</span>
              <span class="m-stat__text">{{ t('info.stateBonus') }}</span>
            </div>
            <div class="m-stat m-stat--sok">
              <span class="m-stat__ic"><Icon name="gift" :size="19" :stroke="2" /></span>
              <b class="m-stat__big">{{ sokText }}</b>
              <span class="m-stat__label">{{ t('info.sokLabel') }}</span>
              <span class="m-stat__text">{{ t('info.sok') }}</span>
            </div>
          </div>

          <!-- цель программы — с картинкой «книги, блокнот и выпускная шапочка» -->
          <section class="m-card m-card--edu">
            <p class="m-card__text">{{ t('info.goal') }}</p>
            <div class="m-art" :style="{ backgroundImage: `url(${imgEdu})` }" aria-hidden="true"></div>
          </section>

          <!-- покрытие — с картинкой «щит с монетами»; значки — как в КП -->
          <section class="m-card m-card--cover">
            <div class="m-card__text">
              <h3>{{ t('info.coverageTitle') }}</h3>
              <ul class="m-cov">
                <li v-for="c in COVER" :key="c.key" :class="`m-cov--${c.tone}`">
                  <span class="m-cov__ic"><Icon :name="c.icon" :size="16" :stroke="2" /></span>
                  <span>{{ t(`program.${c.key}`) }}</span>
                </li>
              </ul>
            </div>
            <div class="m-art" :style="{ backgroundImage: `url(${imgShield})` }" aria-hidden="true"></div>
          </section>

          <!-- Страховая сумма простыми словами (03.12.2026, заказчик: «легко и доступно для клиента, без
               показа полной методологии»): из чего складывается и когда выплачивается — без цифр расчёта -->
          <section class="m-block">
            <h3 class="m-h3"><span class="m-h3__ic m-h3__ic--blue"><Icon name="shield" :size="17" :stroke="2" /></span>{{ t('kp.saTitle') }}</h3>
            <p class="m-text">{{ t('kp.saText') }}</p>
            <div class="m-sa">
              <div class="m-sa__part">
                <span class="m-sa__ic m-sa__ic--prem"><Icon name="wallet" :size="17" :stroke="2" /></span>
                <span class="m-sa__txt"><b>{{ t('kp.saPrem') }}</b></span>
              </div>
              <span class="m-sa__op"><Icon name="op-plus" :size="16" :stroke="3" /></span>
              <div class="m-sa__part">
                <span class="m-sa__ic m-sa__ic--inc"><Icon name="percent" :size="17" :stroke="2" /></span>
                <span class="m-sa__txt"><b>{{ t('kp.saIncome') }}</b><small>{{ t('kp.saIncomeNote', { rate: yieldText }) }}</small></span>
              </div>
              <span class="m-sa__op"><Icon name="op-equals" :size="16" :stroke="3" /></span>
              <div class="m-sa__part m-sa__part--total">
                <span class="m-sa__ic m-sa__ic--total"><Icon name="shield" :size="17" :stroke="2" /></span>
                <span class="m-sa__txt"><b>{{ t('kp.saTotal') }}</b></span>
              </div>
            </div>
            <p class="m-sub">{{ t('kp.saWhenTitle') }}</p>
            <ul class="m-when">
              <li><span class="m-cov__ic m-cov--green"><Icon name="hourglass" :size="16" :stroke="2" /></span><span>{{ t('info.saWhen1') }}</span></li>
              <li><span class="m-cov__ic m-cov--blue"><Icon name="heart" :size="16" :stroke="2" /></span><span>{{ t('kp.saWhen2') }}</span></li>
              <li><span class="m-cov__ic m-cov--gold"><Icon name="wheelchair" :size="16" :stroke="2" /></span><span>{{ t('kp.saWhen3') }}</span></li>
            </ul>
          </section>

          <!-- Если ребёнок получит грант — условие заказчика, дословно (как в КП) -->
          <section class="m-block m-block--grant">
            <h3 class="m-h3"><span class="m-h3__ic m-h3__ic--green"><Icon name="award" :size="17" :stroke="2" /></span>{{ t('kp.grantTitle') }}</h3>
            <div class="m-grant">
              <p v-for="g in GRANT" :key="g.n"><span class="m-grant__ic"><Icon :name="g.icon" :size="18" :stroke="2" /></span><span>{{ t(`kp.grant${g.n}`) }}</span></p>
            </div>
          </section>

          <!-- Где можно учиться: списки вузов и колледжей с поиском — раскрываются прямо в окне -->
          <section class="m-block">
            <h3 class="m-h3"><span class="m-h3__ic m-h3__ic--blue"><Icon name="cap" :size="17" :stroke="2" /></span>{{ t('kp.eduEyebrow') }}</h3>
            <p class="m-text">{{ t('info.eduText') }}</p>
            <div class="m-edu-btns" role="group" :aria-label="t('kp.eduTitle')">
              <button v-for="k in ['vuz', 'college']" :key="k" type="button" class="m-edu-btn" :class="[`m-edu-btn--${k}`, { on: eduOpen === k }]"
                      :aria-expanded="eduOpen === k ? 'true' : 'false'" @click="eduOpen = eduOpen === k ? '' : k">
                <span class="m-edu-btn__ic"><Icon :name="k === 'vuz' ? 'cap' : 'briefcase'" :size="18" :stroke="2" /></span>
                <span class="m-edu-btn__text"><b>{{ t(`tabs.${k}`) }}</b><small>{{ eduCounts[k] }} {{ tn(k === 'vuz' ? 'kp.eduVuz' : 'kp.eduCollege', eduCounts[k]) }}</small></span>
                <Icon name="chevron" :size="16" :stroke="2.4" class="m-edu-btn__chev" />
              </button>
            </div>
            <EduTab v-if="eduOpen" :key="eduOpen" :kind="eduOpen" bare class="m-edu-list" />
          </section>

          <div class="m-notes">
            <p><span class="m-note__ic"><Icon name="cap" :size="18" :stroke="2" /></span><span>{{ t('info.payout') }}</span></p>
            <p><span class="m-note__ic"><Icon name="globe" :size="18" :stroke="2" /></span><span>{{ t('info.worldwide') }}</span></p>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import Icon from './Icon.vue';
import EduTab from './EduTab.vue';
import eduCounts from '../data/edu-counts.json';
import { useI18n } from '../i18n/index.js';
import { getProductConfig } from '../core/api.js';
// картинки — те же, что в калькуляторе (баннер программы и крупные карточки)
import banner from '../assets/program-banner-wide.jpg';
import imgEdu from '../assets/hero-education-v2.jpg';
import imgShield from '../assets/hero-sum-assured-wide.jpg';

const props = defineProps({ open: { type: Boolean, default: false } });
const emit = defineEmits(['close']);
const { t, tn } = useI18n();
// открытый список: '' | 'vuz' | 'college'; при следующем открытии окна — снова свёрнуты
const eduOpen = ref('');
watch(() => props.open, (v) => { if (!v) eduOpen.value = ''; });
// при гранте — те же значки, что в КП
const GRANT = [
  { n: 1, icon: 'cap' },
  { n: 2, icon: 'child' },
  { n: 3, icon: 'home' },
  { n: 4, icon: 'wallet' },
];
const cfg = getProductConfig();
const title = computed(() => t('info.title', { product: cfg.productTitle }));

const NB = ' ';   // узкий неразрывный пробел перед «%»
const pct = (v) => String(Math.round(v * 10000) / 100).replace('.', ',');
// KZT — одна ставка, USD — по сроку (диапазон)
const rates = cfg.interestRateByTerm ? Object.values(cfg.interestRateByTerm) : [cfg.interestRate];
const rMin = Math.min(...rates), rMax = Math.max(...rates);
const yieldText = rMin === rMax ? `${pct(rMin)}${NB}%` : `${pct(rMin)}–${pct(rMax)}${NB}%`;
const incomeText = computed(() => (rMin === rMax
  ? t('program.incomeFixed', { rate: pct(rMin) })
  : t('program.incomeRange', { min: pct(rMin), max: pct(rMax) })));
const stateText = `${pct(cfg.stateBonusRate.standard)}${NB}% / ${pct(cfg.stateBonusRate.benefit)}${NB}%`;
const sokText = computed(() => `${cfg.sokMrp.standard}${NB}${t('info.mrp')}`);
// покрытие — значки и цвета те же, что в КП (KpDocument, COVER)
const COVER = [
  { key: 'survival', icon: 'hourglass', tone: 'green' },
  { key: 'disability', icon: 'wheelchair', tone: 'gold' },
  { key: 'death', icon: 'heart', tone: 'blue' },
];

function onKey(e) { if (e.key === 'Escape') emit('close'); }
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 9000;
  display: flex; align-items: flex-start; justify-content: center;
  padding: 32px 16px;
  background: rgba(16, 41, 74, 0.5);
  overflow-y: auto;
  animation: m-fade 0.2s ease-out both;
}
.modal {
  width: min(700px, 100%);
  background: #FFFFFF; color: #13294B;
  border-radius: 22px;
  box-shadow: 0 28px 70px rgba(16, 41, 74, 0.38);
  overflow: hidden;
  animation: m-pop 0.32s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

/* Обложка — баннер программы: иллюстрация слева, название справа (как карточка программы) */
.m-cover {
  position: relative; display: flex; align-items: center; justify-content: flex-end;
  min-height: 156px; padding: 20px 58px 20px 0;
  background-color: #E6ECFD; background-repeat: no-repeat;
  background-size: cover; background-position: left center;
}
.m-cover__text { width: 60%; display: flex; flex-direction: column; gap: 5px; }
.m-kicker { font-size: 10.5px; font-weight: 800; letter-spacing: 0.07em; text-transform: uppercase; color: #3E8E2F; line-height: 1.35; }
.m-cover h2 { font-size: 27px; font-weight: 800; letter-spacing: 0.03em; color: #10294A; line-height: 1.1; }
.m-lead { font-size: 15px; font-weight: 700; color: #3B4A60; }
.m-close {
  position: absolute; top: 12px; right: 12px;
  display: flex; align-items: center; justify-content: center; width: 34px; height: 34px;
  border: none; border-radius: 50%; background: rgba(255, 255, 255, 0.88); color: #13294B; cursor: pointer;
  box-shadow: 0 2px 10px rgba(16, 41, 74, 0.16);
  transition: background 0.15s ease, transform 0.2s ease;
}
.m-close:hover { background: #FFFFFF; transform: rotate(90deg); }
.m-close:focus-visible { outline: 2px solid #2E6DB4; outline-offset: 2px; }

.m-body { padding: 18px 22px 22px; display: flex; flex-direction: column; gap: 14px; font-size: 14px; line-height: 1.5; }
.m-about { font-size: 14.5px; color: #3B4A60; }

/* Три цифры: доходность (цвет «Доплаты от компании»), господдержка (цвет «Доплаты от государства»),
   стартовый капитал — свой, фиолетовый */
.m-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.m-stat {
  display: flex; flex-direction: column; gap: 3px; padding: 12px 12px 13px;
  border-radius: 16px; background: var(--s-bg); border: 1px solid var(--s-line);
  animation: m-up 0.45s ease-out both;
}
.m-stat:nth-child(2) { animation-delay: 0.07s; }
.m-stat:nth-child(3) { animation-delay: 0.14s; }
.m-stat--yield { --s: #E0A21A; --s-bg: #FFF8E6; --s-line: #F6E3B0; --s-ink: #A87A08; }
.m-stat--state { --s: #4E9F34; --s-bg: #F1F8EC; --s-line: #D8EDCB; --s-ink: #3E8E2F; }
.m-stat--sok   { --s: #7E57C2; --s-bg: #F5F1FC; --s-line: #E4DAF5; --s-ink: #6A44B0; }
.m-stat__ic {
  display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; margin-bottom: 5px;
  border-radius: 10px; background: var(--s); color: #FFFFFF; box-shadow: 0 4px 10px rgba(20, 50, 90, 0.14);
}
.m-stat__big { font-size: 23px; font-weight: 800; color: var(--s-ink); line-height: 1.1; white-space: nowrap; }
.m-stat__label { font-size: 13px; font-weight: 800; color: #13294B; }
.m-stat__text { font-size: 12px; color: #5B6B82; line-height: 1.4; }

/* Карточки с картинкой справа: картинка — правый край широкого фото (там иллюстрация) */
.m-card { display: flex; align-items: stretch; gap: 14px; padding: 14px 14px 14px 18px; border-radius: 18px; }
.m-card--edu { background: linear-gradient(100deg, #F3F7FE 0%, #E9EFFC 100%); }
.m-card--cover { background: linear-gradient(100deg, #F1F8FE 0%, #E7F0FB 100%); }
.m-card__text { flex: 1 1 auto; min-width: 0; align-self: center; }
p.m-card__text { font-size: 14px; color: #24364F; }
.m-card h3 { font-size: 15px; font-weight: 800; margin-bottom: 8px; }
/* квадрат фиксированного размера: иллюстрация (≈ 0,8–0,9 высоты фото) видна целиком, не растягивается с текстом */
.m-art {
  flex: none; align-self: center; width: 124px; height: 124px; border-radius: 14px;
  background-repeat: no-repeat; background-size: cover; background-position: right center;
}
.m-cov { list-style: none; display: flex; flex-direction: column; gap: 7px; }
.m-cov li { display: flex; align-items: center; gap: 10px; font-size: 13.5px; line-height: 1.4; }
.m-cov__ic {
  flex: none; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px;
  border-radius: 50%; background: var(--cv-bg); color: var(--cv);
}
.m-cov--green { --cv: #3E8E2F; --cv-bg: #DDF0D0; }
.m-cov--gold  { --cv: #A87A08; --cv-bg: #FCEBC0; }
.m-cov--blue  { --cv: #1E6FD9; --cv-bg: #DCEBFC; }

/* Новые блоки (03.12.2026): страховая сумма, грант, где учиться — рамкой, как плашки ниже */
.m-block { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px 16px; border: 1px solid #E3EAF2; border-radius: 18px; }
.m-h3 { display: flex; align-items: center; gap: 10px; font-size: 15px; font-weight: 800; color: #13294B; line-height: 1.3; }
.m-h3__ic { flex: none; display: flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 9px; }
.m-h3__ic--blue { background: #E8F1FC; color: #1E5AA8; }
.m-h3__ic--green { background: #E8F5E1; color: #3E8E2F; }
.m-text { font-size: 13.5px; color: #3B4A60; line-height: 1.5; }
.m-sub { margin-top: 2px; font-size: 13px; font-weight: 800; color: #13294B; }
/* взносы + доход = страховая сумма */
.m-sa { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr); align-items: stretch; gap: 6px; }
.m-sa__part {
  display: flex; flex-direction: column; gap: 4px; padding: 10px 11px; border-radius: 14px;
  background: #F6F9FC; border: 1px solid #E3EAF2;
}
.m-sa__txt { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.m-sa__part b { font-size: 13px; font-weight: 800; color: #13294B; line-height: 1.3; }
.m-sa__part small { font-size: 11.5px; color: #5B6B82; line-height: 1.35; }
.m-sa__part--total { background: linear-gradient(135deg, #EAF2FC, #F7FAFE); border-color: #CFE0F5; }
.m-sa__part--total b { color: #1E5AA8; }
.m-sa__ic { flex: none; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 8px; margin-bottom: 2px; color: #FFFFFF; }
.m-sa__ic--prem { background: var(--seg-premium); }
.m-sa__ic--inc { background: #E0A21A; }
.m-sa__ic--total { background: #1E5AA8; }
.m-sa__op { display: flex; align-items: center; color: #8CA0B8; }
.m-when { list-style: none; display: flex; flex-direction: column; gap: 7px; }
.m-when li { display: flex; align-items: flex-start; gap: 10px; font-size: 13px; color: #3B4A60; line-height: 1.45; }
.m-when .m-cov__ic { margin-top: -2px; }
/* при гранте — четыре варианта */
.m-block--grant { background: linear-gradient(180deg, #F4FAF0 0%, #FFFFFF 70%); border-color: #D8EDCB; }
.m-grant { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.m-grant p {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 14px;
  background: #FFFFFF; border: 1px solid #E1EFD8; font-size: 13px; font-weight: 700; color: #24364F; line-height: 1.35;
}
.m-grant__ic { flex: none; display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 10px; background: #E8F5E1; color: #3E8E2F; }
/* кнопки «Вузы» / «Колледжи» — раскрывают список под собой */
.m-edu-btns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.m-edu-btn {
  display: flex; align-items: center; gap: 10px; padding: 9px 12px; text-align: left;
  border: 1px solid #D5DFEA; border-radius: 14px; background: #FFFFFF; color: #13294B;
  font-family: inherit; cursor: pointer; transition: border-color 0.15s, background 0.15s, box-shadow 0.15s;
}
.m-edu-btn:hover { border-color: #AFC4DC; background: #F8FBFE; }
.m-edu-btn:focus-visible { outline: 2px solid #2E6DB4; outline-offset: 2px; }
.m-edu-btn.on { border-color: #2E6DB4; background: #F2F7FD; box-shadow: 0 0 0 3px rgba(46, 109, 180, 0.12); }
.m-edu-btn__ic { flex: none; display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 10px; background: #E8F1FC; color: #1E5AA8; }
.m-edu-btn--college .m-edu-btn__ic { background: #E8F5E1; color: #3E8E2F; }
.m-edu-btn__text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; line-height: 1.25; }
.m-edu-btn__text b { font-size: 14.5px; font-weight: 800; }
.m-edu-btn__text small { font-size: 12px; color: #5B6B82; font-weight: 600; }
.m-edu-btn__chev { flex: none; color: #6B7A90; transition: transform 0.2s ease; }
.m-edu-btn.on .m-edu-btn__chev { transform: rotate(180deg); }
.m-edu-list { margin-top: 2px; }

/* Выплата и «по всему миру» — две плашки */
.m-notes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.m-notes p {
  display: flex; align-items: flex-start; gap: 10px; padding: 11px 12px;
  border-radius: 14px; background: #F6F9FC; border: 1px solid #E3EAF2;
  font-size: 12.5px; color: #3B4A60; line-height: 1.45;
}
.m-note__ic {
  flex: none; display: flex; align-items: center; justify-content: center; width: 30px; height: 30px;
  border-radius: 9px; background: #E8F1FC; color: #1E5AA8;
}

@keyframes m-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes m-pop { from { opacity: 0; transform: translateY(16px) scale(0.98); } to { opacity: 1; transform: none; } }
@keyframes m-up { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .overlay, .modal, .m-stat { animation: none; } }

/* Телефон: плитки — строками (значок слева), картинки меньше, плашки — друг под другом */
@media (max-width: 560px) {
  .overlay { padding: 12px 10px; }
  .modal { border-radius: 18px; }
  .m-cover { min-height: 132px; padding: 14px 48px 14px 0; }
  .m-cover__text { width: 62%; }
  .m-kicker { font-size: 8.5px; }
  .m-cover h2 { font-size: 20px; }
  .m-lead { font-size: 12.5px; }
  .m-body { padding: 14px; gap: 12px; font-size: 13.5px; }
  .m-about { font-size: 13.5px; }
  .m-stats { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .m-stat {
    display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center;
    grid-template-areas: 'ic big' 'ic label' 'text text'; column-gap: 12px; row-gap: 1px; padding: 11px 12px;
  }
  .m-stat__ic { grid-area: ic; margin: 0; }
  .m-stat__big { grid-area: big; font-size: 20px; }
  .m-stat__label { grid-area: label; }
  .m-stat__text { grid-area: text; margin-top: 6px; }
  .m-card { padding: 12px 12px 12px 14px; gap: 10px; }
  p.m-card__text { font-size: 13px; }
  .m-art { align-self: flex-start; width: 84px; height: 84px; }
  .m-cov li { font-size: 12.5px; }
  .m-notes { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .m-block { padding: 12px; }
  /* взносы + доход = сумма — столбиком, знаки между частями */
  .m-sa { grid-template-columns: minmax(0, 1fr); gap: 4px; }
  .m-sa__op { justify-content: center; }
  .m-sa__part { flex-direction: row; align-items: center; gap: 10px; }
  .m-sa__ic { margin: 0; }
  .m-grant { grid-template-columns: minmax(0, 1fr); }
  .m-edu-btn { padding: 8px 10px; }
}
</style>
