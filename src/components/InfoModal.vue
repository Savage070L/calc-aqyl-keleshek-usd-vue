<template>
  <Teleport to="body">
    <div v-if="open" class="overlay" @click.self="$emit('close')">
      <!-- «О продукте» (04.12.2026, пользователь: «переделай теперь при нажатии на кнопку «О продукте»») — в оформлении
           КП: те же блоки, картинки, палитра и шрифт Neo Sans Pro (KpDocument.vue), но без цифр расчёта — окно
           открывается и до расчёта. Дисклеймера здесь нет (02.12.2026) — он на странице расчёта и в PDF.
           Перечни вузов и колледжей раскрываются прямо в окне (03.12.2026). -->
      <div class="modal" role="dialog" aria-modal="true" :aria-label="title" :lang="locale">
        <button type="button" class="m-close" :aria-label="t('info.close')" @click="$emit('close')">
          <Icon name="close" :size="18" :stroke="2.2" />
        </button>

        <!-- 1. Обложка — как первый лист КП: фото школьников справа (само уходит в белый слева и сверху), волна и шапочка -->
        <header class="im-head">
          <img class="im-head__photo" :src="photoKids" alt="" width="1614" height="952">
          <img class="im-head__swoosh" :src="swoosh" alt="" width="540" height="108">
          <img class="im-head__cap" :src="capBadge" alt="" width="86" height="61">
          <div class="im-head__body">
            <img class="im-head__logo" :src="slDark" alt="Standard Life" width="132" height="34">
            <p class="im-badge">{{ t('header.info') }}</p>
            <h2 class="im-h1">{{ t('productSubtitle') }} <em>{{ cfg.productTitle }}</em></h2>
            <p class="im-lead">{{ t('info.about') }}</p>
          </div>
        </header>

        <!-- 2. Факты программы — белая полоса поверх низа обложки (как на втором листе КП) -->
        <div class="im-facts">
          <div class="im-fact"><span class="im-fact__ic"><Icon name="users" :size="24" :stroke="1.8" /></span><p><b>{{ t('kp.f2Kids') }}</b><strong>{{ t('kp.f2KidsVal', { range: ageRange }) }}</strong></p></div>
          <div class="im-fact"><span class="im-fact__ic"><Icon name="percent" :size="24" :stroke="1.8" /></span><p><b>{{ t('kp.factIncome') }}</b><strong>{{ t('kp.factIncomeVal', { rate: yieldText }) }}</strong>{{ t('kp.f2IncomeNote') }}</p></div>
          <div class="im-fact"><span class="im-fact__ic"><Icon name="bank" :size="24" :stroke="1.8" /></span><p><b>{{ t('kp.factState') }}</b><strong>{{ stateText }}</strong>{{ t('kp.f2StateNote') }}</p></div>
          <div class="im-fact"><span class="im-fact__ic"><Icon name="layers" :size="24" :stroke="1.8" /></span><p><b>{{ t('kp.factSok') }}</b><strong>{{ t('kp.sokValue', { mrp: cfg.sokMrp.standard }) }}</strong>{{ t('kp.f2SokNote', sokVars) }}</p></div>
        </div>

        <div class="m-body">
          <!-- 3. О программе (кампус университета) и главная цель (книги) -->
          <div class="im-duo">
            <section class="im-prog">
              <span class="im-prog__img" aria-hidden="true"></span>
              <div class="im-prog__box">
                <h3 class="im-card-title"><Icon name="book-open" :size="24" :stroke="1.8" />{{ t('kp.programEyebrow') }}</h3>
                <p>{{ t('kp.allows') }}</p>
              </div>
            </section>
            <section class="im-goal">
              <img class="im-goal__img" :src="photoBooks" alt="" width="215" height="200">
              <h3 class="im-card-title"><Icon name="target" :size="24" :stroke="1.8" />{{ t('kp.goalTitle') }}</h3>
              <p class="im-goal__text">{{ t('kp.goalText') }}</p>
            </section>
          </div>

          <!-- 4. Страховая защита: дожитие, инвалидность, смерть; полис действует везде и всегда -->
          <section>
            <h3 class="im-sec">{{ t('kp.coverEyebrow') }}</h3>
            <p class="im-intro">{{ t('kp.coverIntro') }}</p>
            <div class="im-risks">
              <article v-for="c in COVER" :key="c.key" class="im-risk" :class="`im-risk--${c.tone}`">
                <span class="im-risk__ic"><Icon :name="c.icon" :size="24" :stroke="1.8" /></span>
                <div><b>{{ t(`kp.${c.key}Title`) }}</b><span>{{ t(`kp.${c.key}`) }}</span></div>
              </article>
            </div>
            <p class="im-world"><Icon name="clock" :size="19" :stroke="1.9" />{{ t('kp.worldwide') }}</p>
          </section>

          <!-- 5. Страховая сумма простыми словами (03.12.2026, заказчик: «легко и доступно, без методологии»):
               взносы + доход = страховая сумма (без цифр расчёта); когда выплачивается -->
          <section>
            <h3 class="im-sec">{{ t('kp.saTitle') }}</h3>
            <p class="im-intro">{{ t('kp.saText') }}</p>
            <div class="im-sa">
              <div class="im-sa__part im-sa__part--prem">
                <Icon name="coins" :size="30" :stroke="1.7" />
                <div><b>{{ t('kp.saPrem') }}</b></div>
              </div>
              <span class="im-sa__op">+</span>
              <div class="im-sa__part im-sa__part--income">
                <Icon name="bars" :size="30" :stroke="1.7" />
                <div><b>{{ t('kp.saIncome') }}</b><small>{{ t('kp.saIncomeNote', { rate: yieldText }) }}</small></div>
              </div>
              <span class="im-sa__op">=</span>
              <!-- как «Сумма на образование» в КП: тёмно-синий градиент и линии (kp-wave.svg) -->
              <div class="im-sa__part im-sa__part--total">
                <img class="im-sa__wave" :src="wave" alt="" width="340" height="64">
                <Icon name="shield" :size="32" :stroke="1.7" />
                <div><b>{{ t('kp.saTotal') }}</b></div>
              </div>
            </div>
            <div class="im-when">
              <p class="im-when__head"><Icon name="calendar" :size="28" :stroke="1.7" /><b>{{ t('kp.saWhenTitle') }}</b></p>
              <p><Icon name="hourglass" :size="22" :stroke="1.8" /><span>{{ t('info.saWhen1') }}</span></p>
              <p><Icon name="heart" :size="22" :stroke="1.8" /><span>{{ t('kp.saWhen2') }}</span></p>
              <p><Icon name="wheelchair" :size="22" :stroke="1.8" /><span>{{ t('kp.saWhen3') }}</span></p>
            </div>
          </section>

          <!-- 6. Если ребёнок получит грант — условие заказчика, дословно; 3D-иконки — как в КП -->
          <section class="im-grant">
            <p class="im-badge im-badge--green">{{ t('kp.grantEyebrow') }}</p>
            <h3 class="im-grant__title">{{ t('kp.grantTitle') }}</h3>
            <div class="im-grant__row">
              <div v-for="g in GRANT" :key="g.n" class="im-grant__card" :class="`im-grant__card--${g.tone}`">
                <img :src="g.img" alt="" class="im-grant__img" :width="g.w" height="92">
                <p><b>{{ grantText(g.n).main }}</b><span v-if="grantText(g.n).note">{{ ` ${grantText(g.n).note}` }}</span></p>
              </div>
            </div>
          </section>

          <!-- 7. Где можно учиться: кнопки «Вузы» / «Колледжи» раскрывают перечень с поиском прямо в окне -->
          <section class="im-edu">
            <img class="im-edu__img" :src="photoCampus3" alt="" width="440" height="299">
            <div class="im-edu__main">
              <p class="im-badge im-badge--green">{{ t('kp.eduEyebrow') }}</p>
              <h3 class="im-edu__title">{{ t('kp.eduTitle') }}</h3>
              <p class="im-edu__text">{{ t('info.eduText') }}</p>
              <div class="im-edu__btns" role="group" :aria-label="t('kp.eduTitle')">
                <button v-for="k in ['vuz', 'college']" :key="k" type="button" class="im-edu__btn" :class="[`im-edu__btn--${k}`, { on: eduOpen === k }]"
                        :aria-expanded="eduOpen === k ? 'true' : 'false'" @click="eduOpen = eduOpen === k ? '' : k">
                  <Icon :name="k === 'vuz' ? 'cap' : 'school'" :size="26" :stroke="1.8" />
                  <span class="im-edu__num"><b>{{ eduCounts[k] }}</b><small>{{ tn(k === 'vuz' ? 'kp.eduVuz' : 'kp.eduCollege', eduCounts[k]) }}</small></span>
                  <Icon name="chevron" :size="16" :stroke="2.4" class="im-edu__chev" />
                </button>
              </div>
            </div>
          </section>
          <EduTab v-if="eduOpen" :key="eduOpen" :kind="eduOpen" bare class="m-edu-list" />

          <!-- 8. Как получить выплату — три шага с картинками, как в КП -->
          <section>
            <h3 class="im-sec">{{ t('kp.payHow') }}</h3>
            <div class="im-steps">
              <div v-for="s in STEPS" :key="s.n" class="im-step">
                <img :src="s.img" alt="" width="92" height="61">
                <div>
                  <b><i>{{ s.n }}</i>{{ t(`kp.payStep${s.n}Title`) }}</b>
                  <span>{{ t(`kp.payStep${s.n}`) }}</span>
                </div>
              </div>
            </div>
          </section>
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
import { formatMoney } from '../composables/useInsuranceCalc.js';
import { loadKpFonts } from '../composables/kpFonts.js';
import { getProductConfig } from '../core/api.js';
// картинки и значки — те же, что в КП (KpDocument.vue)
import slDark from '../assets/kp/sl-logo-dark.svg';
import swoosh from '../assets/kp/kp-swoosh.svg';
import capBadge from '../assets/kp/kp-cap-badge.svg';
import wave from '../assets/kp/kp-wave.svg';
import photoKids from '../assets/kp/kp-cover-kids.jpg';
import photoBooks from '../assets/kp/kp-goal-books.jpg';
import photoCampus3 from '../assets/kp/kp-p3-campus.jpg';   // слева само уходит в фон блока (#F3F7FC, tools/kp-images.py)
import grantIcon1 from '../assets/kp/kp-grant-1.png';
import grantIcon2 from '../assets/kp/kp-grant-2.png';
import grantIcon3 from '../assets/kp/kp-grant-3.png';
import grantIcon4 from '../assets/kp/kp-grant-4.png';
import paySign from '../assets/kp/kp-pay-sign.jpg';
import payOffice from '../assets/kp/kp-pay-office.jpg';
import payCoins from '../assets/kp/kp-pay-coins.jpg';

const props = defineProps({ open: { type: Boolean, default: false } });
const emit = defineEmits(['close']);
const { t, tn, locale, dict } = useI18n();
// открытый список: '' | 'vuz' | 'college'; при следующем открытии окна — снова свёрнуты
const eduOpen = ref('');
watch(() => props.open, (v) => {
  if (!v) eduOpen.value = '';
  else loadKpFonts().catch(() => {});   // шрифт КП — заранее, чтобы окно не перерисовывалось при его загрузке
});
const cfg = getProductConfig();
const title = computed(() => t('info.title', { product: cfg.productTitle }));

// страховая защита и грант — как в КП (KpDocument: COVER, GRANT)
const COVER = [
  { key: 'coverSurvival', icon: 'shield', tone: 'green' },
  { key: 'coverDisability', icon: 'wheelchair', tone: 'gold' },
  { key: 'coverDeath', icon: 'heart', tone: 'blue' },
];
const GRANT = [
  { n: 1, img: grantIcon1, w: 117, tone: 'blue' },
  { n: 2, img: grantIcon2, w: 118, tone: 'green' },
  { n: 3, img: grantIcon3, w: 136, tone: 'gold' },
  { n: 4, img: grantIcon4, w: 110, tone: 'sky' },
];
// «Улучшение жилищных условий (согласно условиям программы)» → жирным до скобки, скобка — обычным
const grantText = (n) => {
  const s = t(`kp.grant${n}`);
  const i = s.indexOf(' (');
  return i > 0 ? { main: s.slice(0, i), note: s.slice(i + 1) } : { main: s, note: '' };
};
const STEPS = [
  { n: 1, img: paySign },
  { n: 2, img: payOffice },
  { n: 3, img: payCoins },
];

const NB = ' ';   // узкий неразрывный пробел перед «%»
const pct = (v) => String(Math.round(v * 10000) / 100).replace('.', ',');
// KZT — одна ставка, USD — по сроку (диапазон)
const rates = cfg.interestRateByTerm ? Object.values(cfg.interestRateByTerm) : [cfg.interestRate];
const rMin = Math.min(...rates), rMax = Math.max(...rates);
const yieldText = rMin === rMax ? `${pct(rMin)}${NB}%` : `${pct(rMin)}–${pct(rMax)}${NB}%`;
const stateText = `${pct(cfg.stateBonusRate.standard)}${NB}% / ${pct(cfg.stateBonusRate.benefit)}${NB}%`;
// участники — возраст, как в КП; стартовый капитал — в тенге, МРП года × 60
const ageRange = computed(() => {
  const a = cfg.kpParticipantsAge || { from: 1, to: 18 };
  return dict.value.kpAgeRange(a.from, a.to);
});
const sokVars = computed(() => ({ year: cfg.mrpYear, amount: formatMoney(cfg.mrp * cfg.sokMrp.standard, '₸') }));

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
/* Палитра и шрифт — КП (KpDocument.vue): синий #1D3650, зелёный #47903C, лайм #BBD034 */
.modal {
  --kp-blue-dark: #1D3650; --kp-green: #47903C; --kp-green-dark: #37742E; --kp-lime: #BBD034;
  --kp-navy-1: #16305E; --kp-navy-2: #142A52; --kp-navy-3: #101F3E;
  --kp-text: #213449; --kp-muted: #6E7E8E; --kp-frame: #DDE4EC;
  container: im / inline-size;
  position: relative; width: min(900px, 100%);
  background: #FFFFFF; color: var(--kp-text);
  font-family: 'NeoSansPro', 'TengeSign', -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
  font-size: 14px; line-height: 1.5; -webkit-font-smoothing: antialiased;
  border-radius: 24px;
  box-shadow: 0 28px 70px rgba(16, 41, 74, 0.38);
  overflow: hidden;
  animation: m-pop 0.32s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.modal b { font-weight: 800; }
.m-close {
  position: absolute; top: 14px; right: 14px; z-index: 3;
  display: flex; align-items: center; justify-content: center; width: 36px; height: 36px;
  border: none; border-radius: 50%; background: rgba(255, 255, 255, 0.92); color: var(--kp-blue-dark); cursor: pointer;
  box-shadow: 0 2px 10px rgba(16, 41, 74, 0.18);
  transition: background 0.15s ease, transform 0.2s ease;
}
.m-close:hover { background: #FFFFFF; transform: rotate(90deg); }
.m-close:focus-visible { outline: 2px solid #2E6DB4; outline-offset: 2px; }

/* ── 1. Обложка ── */
.im-head { position: relative; min-height: 330px; overflow: hidden; background: #FFFFFF; }
/* фото — целиком, по нижнему правому углу (слева и сверху само уходит в белый); дети — правее колонки текста */
.im-head__photo { position: absolute; right: 0; bottom: 0; height: 330px; width: auto; max-width: none; display: block; }
.im-head__swoosh { position: absolute; right: -30px; bottom: 22px; width: 440px; height: auto; max-width: none; display: block; }
.im-head__cap { position: absolute; right: 16px; top: 206px; width: 72px; height: auto; display: block; }
/* текст — слева, на белом краю фото: дети начинаются правее колонки (≈ 460 px от края окна) */
.im-head__body { position: relative; z-index: 1; max-width: 430px; padding: 24px 0 54px 32px; }
.im-head__logo { display: block; width: 132px; height: auto; margin-bottom: 18px; }
.im-badge {
  display: inline-block; padding: 6px 15px; border-radius: 10px;
  background: #2F527F; color: #FFFFFF; font-size: 13.5px; font-weight: 700; line-height: 1.25;
}
.im-badge--green { padding: 6px 20px; border-radius: 999px; background: linear-gradient(90deg, #9ED551, #7CC243); color: var(--kp-blue-dark); font-size: 14.5px; font-weight: 800; }
.im-h1 { margin: 14px 0 0; color: var(--kp-blue-dark); font-size: 27px; font-weight: 800; line-height: 1.12; letter-spacing: -0.02em; }
.im-h1 em { display: block; margin-top: 3px; color: var(--kp-green); font-style: italic; letter-spacing: -0.01em; }
.im-lead { margin-top: 12px; color: var(--kp-text); font-size: 14px; line-height: 1.5; }

/* ── 2. Факты — белая полоса поверх низа обложки ── */
.im-facts {
  position: relative; z-index: 2; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: -34px 18px 0; padding: 12px 4px;
  border: 1px solid #E1E9F2; border-radius: 20px; background: #FFFFFF;
  box-shadow: 0 8px 24px rgba(16, 41, 74, 0.06);
}
.im-fact { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 2px 12px; }
.im-fact + .im-fact { border-left: 1px solid #E1E9F2; }
.im-fact__ic { display: flex; align-items: center; justify-content: center; flex: none; width: 42px; height: 42px; border-radius: 50%; background: #E8F3E2; color: var(--kp-green); }
.im-fact p { min-width: 0; color: var(--kp-text); font-size: 12px; line-height: 1.35; }
.im-fact p b { display: block; color: var(--kp-blue-dark); font-size: 13.5px; }
.im-fact p strong { display: block; color: var(--kp-blue-dark); font-size: 16px; font-weight: 800; line-height: 1.25; }

.m-body { display: flex; flex-direction: column; gap: 22px; padding: 22px 24px 26px; }
/* заголовок раздела — как в КП: синий, справа — зелёная черта */
.im-sec { display: flex; align-items: center; gap: 14px; margin: 0 0 8px; color: var(--kp-blue-dark); font-size: 21px; font-weight: 800; line-height: 1.2; letter-spacing: -0.015em; }
.im-sec::after { content: ''; flex: none; width: 56px; height: 3px; border-radius: 2px; background: linear-gradient(90deg, #8CC63F, #47903C); }
.im-intro { margin: 0 0 12px; color: var(--kp-text); font-size: 13.5px; line-height: 1.5; }
.im-card-title { display: flex; align-items: center; gap: 10px; margin: 0 0 8px; color: var(--kp-blue-dark); font-size: 18px; font-weight: 800; line-height: 1.2; }
.im-card-title .ico { color: var(--kp-green); flex: none; }

/* ── 3. О программе и главная цель ── */
.im-duo { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 14px; }
.im-prog { position: relative; overflow: hidden; min-height: 190px; border-radius: 22px; background: #EEF5F1; }
.im-prog__img { position: absolute; inset: 0 0 0 auto; width: 78%; background: url('../assets/kp/kp-p2-campus.jpg') right center / cover no-repeat; }
.im-prog__box {
  position: relative; width: min(270px, 72%); margin: 16px 0 16px 16px; padding: 14px 18px 16px;
  border: 1px solid #DCE8DF; border-radius: 18px; background: rgba(255, 255, 255, 0.93);
}
.im-prog__box p { color: var(--kp-text); font-size: 13.5px; line-height: 1.5; }
.im-goal {
  position: relative; overflow: hidden; min-height: 190px; padding: 20px 22px;
  border: 1px solid #DCEBD5; border-radius: 22px; background: linear-gradient(100deg, #F2F8EF 0%, #EDF5EA 100%);
}
.im-goal__img { position: absolute; right: 0; bottom: 0; width: 170px; height: auto; display: block; }
.im-goal .im-card-title, .im-goal__text { position: relative; }
.im-goal__text { margin-top: 10px; max-width: 58%; color: var(--kp-text); font-size: 13.5px; line-height: 1.5; }

/* ── 4. Страховая защита ── */
.im-risks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.im-risk { display: flex; align-items: flex-start; gap: 12px; padding: 12px 14px; border: 1px solid; border-radius: 18px; }
.im-risk__ic { display: flex; align-items: center; justify-content: center; flex: none; width: 44px; height: 44px; border-radius: 50%; }
.im-risk b { display: block; margin: 2px 0 3px; color: var(--kp-blue-dark); font-size: 16px; line-height: 1.2; }
.im-risk > div > span { display: block; color: var(--kp-text); font-size: 12.5px; line-height: 1.4; }
.im-risk--green { border-color: #DCEBD5; background: linear-gradient(135deg, #F3F9F1, #FFFFFF); }
.im-risk--green .im-risk__ic { background: #E3F0DD; color: var(--kp-green); }
.im-risk--gold { border-color: #F0E1C0; background: linear-gradient(135deg, #FDF5E6, #FFFFFF); }
.im-risk--gold .im-risk__ic { background: #FAEBCF; color: #B8862B; }
.im-risk--blue { border-color: #D6E2EF; background: linear-gradient(135deg, #EEF4FB, #FFFFFF); }
.im-risk--blue .im-risk__ic { background: #DEE8F5; color: #2F6BB8; }
.im-world {
  display: flex; align-items: center; gap: 12px; margin-top: 10px; padding: 9px 16px;
  border-radius: 14px; background: #E8F1FB; color: var(--kp-blue-dark); font-size: 13.5px; font-weight: 700; line-height: 1.35;
}
.im-world .ico { flex: none; }

/* ── 5. Страховая сумма: взносы + доход = страховая сумма; когда выплачивается ── */
.im-sa { display: grid; align-items: stretch; grid-template-columns: minmax(0, 1fr) 30px minmax(0, 1.15fr) 30px minmax(0, 1fr); }
.im-sa__op { display: flex; align-items: center; justify-content: center; color: var(--kp-blue-dark); font-size: 26px; font-weight: 800; }
.im-sa__part {
  position: relative; overflow: hidden; display: flex; align-items: center; gap: 12px; padding: 12px 16px;
  border-radius: 18px; border: 1px solid;
}
.im-sa__part > div { position: relative; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.im-sa__part .ico { position: relative; flex: none; }
.im-sa__part b { color: var(--kp-blue-dark); font-size: 14.5px; line-height: 1.3; }
.im-sa__part small { color: var(--kp-text); font-size: 11.5px; line-height: 1.35; }
.im-sa__part--prem { border-color: #D3E2F3; background: linear-gradient(135deg, #EDF4FD, #E3EEFA); }
.im-sa__part--prem .ico { color: #2F6BB8; }
.im-sa__part--income { border-color: #D5E8C9; background: linear-gradient(135deg, #F1F8EC, #E6F3DC); }
.im-sa__part--income .ico { color: var(--kp-green); }
.im-sa__part--total { border-color: var(--kp-navy-1); background: linear-gradient(243deg, var(--kp-navy-1) 0%, var(--kp-navy-2) 52%, var(--kp-navy-3) 100%); }
.im-sa__part--total .ico { color: var(--kp-lime); }
.im-sa__part--total b { color: #FFFFFF; font-size: 17px; }
.im-sa__wave { position: absolute; left: -40px; bottom: -18px; width: 320px; height: 60px; max-width: none; display: block; }
.im-when {
  display: grid; grid-template-columns: minmax(0, 0.72fr) repeat(3, minmax(0, 1fr)); align-items: center;
  margin-top: 12px; padding: 12px 6px; border: 1px solid #E1E9F2; border-radius: 20px; background: linear-gradient(135deg, #F4F8FC, #FFFFFF);
}
.im-when p { display: flex; align-items: center; gap: 10px; padding: 2px 12px; color: var(--kp-text); font-size: 12px; line-height: 1.42; }
.im-when p + p { border-left: 1px solid #E1E9F2; }
.im-when .ico { color: var(--kp-green); flex: none; }
.im-when__head b { color: var(--kp-blue-dark); font-size: 15px; line-height: 1.25; }

/* ── 6. Грант: четыре карточки с 3D-иконками ── */
.im-grant {
  padding: 20px 20px 22px;
  border: 1px solid #E1E9F2; border-radius: 24px; background: linear-gradient(135deg, #F5F9FD 0%, #FFFFFF 55%, #F3F9EF 100%);
}
.im-grant__title { margin: 10px 0 14px; color: var(--kp-blue-dark); font-size: 23px; font-weight: 800; line-height: 1.15; letter-spacing: -0.02em; }
.im-grant__row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.im-grant__card { display: flex; flex-direction: column; gap: 10px; padding: 14px 14px 16px; border: 1px solid; border-radius: 18px; }
/* в своих пропорциях, по центру карточки (как в КП) */
.im-grant__img { display: block; align-self: center; height: 78px; width: auto; max-width: 100%; object-fit: contain; }
.im-grant__card p { color: var(--kp-blue-dark); font-size: 13.5px; line-height: 1.3; }
.im-grant__card p span { font-weight: 400; }
.im-grant__card--blue { border-color: #D6E5F5; background: linear-gradient(135deg, #EEF5FD, #F8FBFE); }
.im-grant__card--green { border-color: #D7EACB; background: linear-gradient(135deg, #EFF8EA, #F9FCF7); }
.im-grant__card--gold { border-color: #F1E3C3; background: linear-gradient(135deg, #FDF5E4, #FEFBF4); }
.im-grant__card--sky { border-color: #D6E3F2; background: linear-gradient(135deg, #EAF2FC, #F7FAFE); }

/* ── 7. Где можно учиться: текст и кнопки слева, фото кампуса справа ── */
.im-edu {
  position: relative; overflow: hidden; padding: 20px 210px 20px 22px;
  border: 1px solid #E1E9F2; border-radius: 24px; background: #F3F7FC;
}
/* фото — во всю высоту блока, ширина — по пропорциям; левая треть уходит в фон (под ней может быть текст) */
.im-edu__img { position: absolute; right: 0; top: 0; height: 100%; width: auto; max-width: none; display: block; }
.im-edu__main { position: relative; }
.im-edu__title { margin: 10px 0 6px; color: var(--kp-blue-dark); font-size: 21px; font-weight: 800; line-height: 1.15; letter-spacing: -0.02em; }
.im-edu__text { color: var(--kp-text); font-size: 13px; line-height: 1.5; }
.im-edu__btns { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
.im-edu__btn {
  display: flex; align-items: center; gap: 10px; min-width: 170px; padding: 9px 14px;
  border: 1px solid transparent; border-radius: 16px; background: #E4EFFA; color: #2F6BB8;
  font-family: inherit; text-align: left; cursor: pointer; transition: box-shadow 0.15s, border-color 0.15s, transform 0.15s;
}
.im-edu__btn--college { background: #E1F1E4; color: var(--kp-green-dark); }
.im-edu__btn:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(16, 41, 74, 0.1); }
.im-edu__btn:focus-visible { outline: 2px solid #2E6DB4; outline-offset: 2px; }
.im-edu__btn.on { border-color: currentColor; box-shadow: 0 0 0 3px rgba(46, 109, 180, 0.12); }
.im-edu__num { display: flex; align-items: baseline; gap: 6px; flex: 1 1 auto; min-width: 0; }
.im-edu__num b { font-size: 26px; line-height: 1.05; letter-spacing: -0.03em; }
.im-edu__num small { color: var(--kp-blue-dark); font-size: 13px; font-weight: 700; }
.im-edu__chev { flex: none; transition: transform 0.2s ease; }
.im-edu__btn.on .im-edu__chev { transform: rotate(180deg); }
.m-edu-list { margin-top: -10px; font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }

/* ── 8. Как получить выплату ── */
.im-steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.im-step {
  display: grid; grid-template-columns: 86px minmax(0, 1fr); gap: 12px; align-items: center;
  padding: 10px; border: 1px solid var(--kp-frame); border-radius: 16px; background: #FFFFFF;
}
.im-step img { display: block; width: 86px; height: auto; border-radius: 10px; }
.im-step b { display: flex; align-items: center; gap: 7px; color: var(--kp-blue-dark); font-size: 13.5px; line-height: 1.2; }
.im-step b i {
  display: flex; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 50%;
  background: var(--kp-green); color: #FFFFFF; font-size: 11px; font-style: normal; font-weight: 800; flex: none;
}
.im-step span { display: block; margin-top: 4px; color: var(--kp-muted); font-size: 12px; line-height: 1.4; }

@keyframes m-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes m-pop { from { opacity: 0; transform: translateY(16px) scale(0.98); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .overlay, .modal { animation: none; } }

/* ── Узкое окно (планшет вертикально, телефон): блоки друг под другом ── */
@container im (max-width: 760px) {
  .im-facts { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 10px; }
  .im-fact:nth-child(3) { border-left: 0; }
  .im-duo { grid-template-columns: minmax(0, 1fr); }
  .im-risks { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .im-sa { grid-template-columns: minmax(0, 1fr); gap: 2px; }
  .im-sa__op { font-size: 22px; line-height: 1; padding: 2px 0; }
  .im-when { grid-template-columns: minmax(0, 1fr); gap: 8px; padding: 12px 8px; }
  .im-when p + p { border-left: 0; border-top: 1px solid #E1E9F2; padding-top: 8px; }
  .im-grant__row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .im-steps { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .im-edu { padding-right: 22px; }
  .im-edu__img { display: none; }
}
/* Телефон: фото обложки — сверху во всю ширину, текст под ним */
@container im (max-width: 560px) {
  .im-head { min-height: 0; }
  .im-head__photo { position: relative; right: auto; bottom: auto; width: 100%; height: auto; }
  .im-head__swoosh { top: 128px; bottom: auto; right: -40px; width: 300px; }
  .im-head__cap { display: none; }
  .im-head__body { max-width: none; padding: 4px 18px 46px; }
  .im-head__logo { position: absolute; top: -150px; left: 14px; width: 104px; }
  .im-h1 { font-size: 22px; margin-top: 12px; }
  .im-lead { font-size: 13.5px; }
  .im-facts { margin: -30px 10px 0; padding: 10px 2px; }
  .im-fact { padding: 2px 8px; gap: 8px; }
  .im-fact__ic { width: 34px; height: 34px; }
  .im-fact__ic .ico { width: 19px; height: 19px; }
  .im-fact p { font-size: 11px; }
  .im-fact p b { font-size: 12px; }
  .im-fact p strong { font-size: 14px; }
  .m-body { gap: 18px; padding: 18px 12px 18px; }
  .im-sec { font-size: 18px; gap: 10px; }
  .im-sec::after { width: 36px; }
  .im-intro { font-size: 13px; }
  .im-prog__box { width: auto; margin: 110px 12px 12px; }
  .im-prog__img { width: 100%; height: 140px; inset: 0 0 auto 0; }
  .im-goal { padding: 16px; }
  .im-goal__img { width: 120px; }
  .im-goal__text { max-width: 62%; font-size: 13px; }
  .im-grant { padding: 16px 12px; }
  .im-grant__title { font-size: 19px; }
  .im-grant__row { gap: 8px; }
  .im-grant__card { padding: 10px 10px 12px; gap: 8px; }
  .im-grant__img { height: 58px; }
  .im-grant__card p { font-size: 12px; }
  .im-edu { padding: 16px 14px; }
  .im-edu__title { font-size: 18px; }
  .im-edu__btns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .im-edu__btn { min-width: 0; padding: 8px 10px; gap: 8px; }
  .im-edu__num { flex-direction: column; gap: 0; }
  .im-edu__num b { font-size: 22px; }
  .im-edu__num small { font-size: 12px; }
  .im-step { grid-template-columns: 72px minmax(0, 1fr); }
  .im-step img { width: 72px; }
}
@media (max-width: 560px) {
  .overlay { padding: 10px 8px; }
  .modal { border-radius: 20px; }
}
</style>
