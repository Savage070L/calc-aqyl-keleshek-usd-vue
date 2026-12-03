<template>
  <!-- ══ Коммерческое предложение — первые страницы PDF и печати; на экране скрыто ══
       Тексты — лист «Информация» книги актуариев (просьба заказчика 30.11.2026).
       Оформление, логотипы, фото, волна и шрифт Neo Sans Pro — из генератора КП
       «Пенсионный аннуитет» (savage070l.github.io/kp-annuity).
       Суммы, ставки и срок — из расчёта; тенге / доллары — как на экране (useMoney).
       ⚠️ Картинки — только <img> в естественных пропорциях (без object-fit и фонов):
          так их одинаково рисуют и печать, и html2canvas («Скачать в PDF»). -->
  <section class="kp" :class="{ 'kp--preview': preview }" :lang="locale">
    <!-- 1. Верхняя полоса -->
    <div class="kp-top">
      <img class="kp-top__logo" :src="slDark" alt="Standard Life">
      <p class="kp-top__crumb">{{ t('kp.docTitle') }}<b>{{ t('kp.calcFrom', { date: formatDate(result.calcDate) }) }}</b></p>
    </div>

    <!-- 2. Герой: фирменная волна, программа, итоговая сумма -->
    <header class="kp-hero kp-avoid">
      <img class="kp-hero__wave" :src="wave" alt="">
      <div class="kp-hero__top">
        <p class="kp-eyebrow">{{ t('productSubtitle') }}</p>
        <img class="kp-hero__logo" :src="slWhite" alt="Standard Life">
      </div>
      <div class="kp-hero__grid">
        <div>
          <p v-if="client" class="kp-client"><span class="kp-client__av">{{ initials }}</span>{{ t('kp.clientLabel') }}: <b>{{ client }}</b></p>
          <h1 class="kp-h1"><small>{{ t('kp.heroKicker') }}</small>{{ cfg.productTitle }}</h1>
          <p class="kp-hero__lead">{{ t('kp.heroLead', { product: cfg.productTitle }) }}</p>
          <div class="kp-chips">
            <span class="kp-chip"><i></i>{{ t('kp.chipIncome', { rate: pct(result.interestRate) }) }}</span>
            <span class="kp-chip"><i></i>{{ t('kp.chipState', { rate: pct(result.stateBonusRate) }) }}</span>
            <span v-if="result.sok && result.sok.participates" class="kp-chip"><i></i>{{ t('kp.chipSok', { mrp: sokMrpOwn }) }}</span>
            <span class="kp-chip"><i></i>{{ t('kp.chipTerm', { term }) }}</span>
          </div>
        </div>
        <aside class="kp-outcome">
          <p class="kp-outcome__label"><Icon name="cap" :size="18" :stroke="2" />{{ t('results.totalPayout') }}</p>
          <p class="kp-outcome__amount"><span v-if="payout.pre" class="cur cur--pre">{{ payout.pre }}</span>{{ payout.num }}<span v-if="payout.post" class="cur">{{ payout.post }}</span></p>
          <p v-if="payoutAlt" class="kp-outcome__alt">{{ payoutAlt }}</p>
          <p class="kp-outcome__sub">{{ t('kp.outcomeSub', { date: formatDate(result.contractEnd) }) }}</p>
          <div class="kp-outcome__facts">
            <div><b>{{ single ? money(result.premium) : money(result.annualPremium) }}</b><span>{{ single ? t('kp.factSingle') : t('kp.factAnnual') }}</span></div>
            <div><b>{{ term }}</b><span>{{ t('kp.factTerm') }}</span></div>
          </div>
        </aside>
      </div>
    </header>

    <!-- 3. Обращение и миссия -->
    <section class="kp-letter kp-avoid">
      <div class="kp-letter__main">
        <p class="kp-letter__hi">{{ greeting }}</p>
        <p class="kp-text">{{ t('kp.letter') }}</p>
        <p class="kp-text kp-letter__present">{{ t('kp.present', { product: cfg.productTitle }) }}</p>
      </div>
      <figure class="kp-mission">
        <span class="kp-mission__q" aria-hidden="true">“</span>
        <blockquote>{{ t('kp.mission') }}</blockquote>
        <figcaption>— {{ t('kp.company') }}</figcaption>
      </figure>
    </section>

    <!-- 4. Немного о нас: лицензия, фото офиса, преимущества -->
    <section class="kp-card kp-avoid">
      <div class="kp-company">
        <div>
          <p class="kp-eyebrow kp-eyebrow--line">{{ t('kp.aboutEyebrow') }}</p>
          <h2 class="kp-h2">{{ t('kp.company') }}</h2>
          <p class="kp-text">{{ t('kp.license') }}</p>
          <div class="kp-license">
            <img :src="logoArrfr" alt="АРРФР">
            <div><b>{{ t('kp.licenseNo') }}</b><span>{{ t('kp.licenseDate') }}</span></div>
          </div>
        </div>
        <img class="kp-photo" :src="photoOffice" alt="">
      </div>
      <h3 class="kp-h3">{{ t('kp.advTitle') }}</h3>
      <div class="kp-adv">
        <article class="kp-adv__card">
          <span class="kp-adv__mark kp-adv__mark--logo"><img :src="logoFitch" alt="Fitch Ratings"></span>
          <b>{{ t('kp.advFitchTitle') }}</b>
          <p>{{ t('kp.advFitch') }}</p>
        </article>
        <article class="kp-adv__card">
          <span class="kp-adv__mark kp-adv__mark--logo"><img :src="logoHannover" alt="Hannover Re"></span>
          <b>{{ t('kp.advReTitle') }}</b>
          <p>{{ t('kp.advRe') }}</p>
        </article>
        <article class="kp-adv__card">
          <span class="kp-adv__mark kp-adv__mark--ic"><Icon name="award" :size="24" :stroke="1.9" /></span>
          <b>{{ t('kp.advProTitle') }}</b>
          <p>{{ t('kp.advPro') }}</p>
        </article>
        <article class="kp-adv__card">
          <span class="kp-adv__mark kp-adv__mark--logo"><img :src="logoFgsv" alt="Фонд гарантирования страховых выплат"></span>
          <b>{{ t('kp.advSafeTitle') }}</b>
          <p>{{ t('kp.advSafe') }}</p>
        </article>
      </div>
    </section>

    <!-- 5. О программе: цель, доход, премия государства, стартовый капитал -->
    <section class="kp-card kp-avoid">
      <div class="kp-program">
        <div>
          <p class="kp-eyebrow kp-eyebrow--line">{{ t('kp.programEyebrow') }}</p>
          <h2 class="kp-h2">{{ t('kp.programTitle') }} «{{ cfg.productTitle }}»</h2>
          <!-- v-html: строки словаря со своей разметкой <b>, без ввода пользователя -->
          <p class="kp-text" v-html="t('kp.goal')"></p>
          <p class="kp-text">{{ t('kp.allows') }}</p>
        </div>
        <img class="kp-photo" :src="photoFamily" alt="">
      </div>
      <div class="kp-metrics">
        <div class="kp-metric kp-metric--green">
          <span class="kp-metric__ic"><Icon name="percent" :size="20" :stroke="2" /></span>
          <b>{{ pct(result.interestRate) }}</b>
          <p>{{ t('kp.incomeText') }}</p>
        </div>
        <div class="kp-metric kp-metric--blue">
          <span class="kp-metric__ic"><Icon name="gift" :size="20" :stroke="2" /></span>
          <!-- 03.12.2026, заказчик: одна цифра — по расчёту (льгота — 7 %, без льготы — 5 %), не «5 % и 7 %» -->
          <b>{{ pct(result.stateBonusRate) }}{{ hasBenefit ? '*' : '' }}</b>
          <p>{{ t('kp.stateText') }}</p>
        </div>
        <div class="kp-metric kp-metric--gold">
          <span class="kp-metric__ic"><Icon name="cap" :size="20" :stroke="2" /></span>
          <!-- и СОК — одна сумма: детям-сиротам 120 МРП, остальным 60 (раньше крупно всегда 60, в тексте — обе) -->
          <b>{{ t('kp.sokValue', { mrp: sokMrpOwn }) }}</b>
          <p>{{ t(isOrphan ? 'kp.sokTextOrphan' : 'kp.sokText', sokVars) }}</p>
        </div>
      </div>
      <p class="kp-participants">
        <span class="kp-participants__ic"><Icon name="child" :size="20" :stroke="2" /></span>
        <span v-html="t('kp.participants', { range: ageRange })"></span>
      </p>
      <p v-if="hasBenefit" class="kp-footnote">{{ t('kp.footnote', { rate: pct(result.stateBonusRate) }) }}</p>
    </section>

    <!-- 6. Основное покрытие -->
    <section class="kp-card kp-avoid">
      <p class="kp-eyebrow kp-eyebrow--line">{{ t('kp.coverEyebrow') }}</p>
      <h2 class="kp-h2">{{ t('kp.coverTitle') }}</h2>
      <div class="kp-cover">
        <article v-for="c in COVER" :key="c.n" class="kp-lv" :class="`kp-lv--${c.tone}`">
          <div class="kp-lv__top">
            <span class="kp-lv__n">{{ c.n }}</span>
            <span class="kp-lv__ic"><Icon :name="c.icon" :size="22" :stroke="1.9" /></span>
          </div>
          <b>{{ t(`kp.${c.key}Title`) }}</b>
          <span>{{ t(`kp.${c.key}`) }}</span>
        </article>
      </div>
      <p class="kp-world"><Icon name="globe" :size="20" :stroke="1.9" />{{ t('kp.worldwide') }}</p>
    </section>

    <!-- 6а. Страховая сумма простыми словами (03.12.2026, заказчик: «легко и доступно для клиента, без показа
         методологии»): из чего складывается — цифрами этого расчёта; когда выплачивается -->
    <section class="kp-card kp-avoid">
      <p class="kp-eyebrow kp-eyebrow--line">{{ t('kp.saEyebrow') }}</p>
      <h2 class="kp-h2">{{ t('kp.saTitle') }}</h2>
      <p class="kp-text">{{ t('kp.saText') }}</p>
      <div v-if="saIncome > 0" class="kp-sa">
        <div class="kp-sa__part">
          <span class="kp-sa__label">{{ t('kp.saPrem') }}</span>
          <b>{{ money(result.totalPremiums) }}</b>
        </div>
        <span class="kp-sa__op"><Icon name="op-plus" :size="18" :stroke="3" /></span>
        <div class="kp-sa__part">
          <span class="kp-sa__label">{{ t('kp.saIncome') }}</span>
          <b>{{ money(saIncome) }}</b>
          <small>{{ t('kp.saIncomeNote', { rate: pct(result.interestRate) }) }}</small>
        </div>
        <span class="kp-sa__op"><Icon name="op-equals" :size="18" :stroke="3" /></span>
        <div class="kp-sa__part kp-sa__part--total">
          <span class="kp-sa__label">{{ t('kp.saTotal') }}</span>
          <b>{{ money(result.sumAssured) }}</b>
        </div>
      </div>
      <p class="kp-h3 kp-h3--sa">{{ t('kp.saWhenTitle') }}</p>
      <ul class="kp-sa__when">
        <li><span class="kp-sa__ic kp-sa__ic--green"><Icon name="hourglass" :size="18" :stroke="2" /></span><span>{{ t('kp.saWhen1', { total: money(result.totalPayout) }) }}</span></li>
        <li><span class="kp-sa__ic kp-sa__ic--blue"><Icon name="heart" :size="18" :stroke="2" /></span><span>{{ t('kp.saWhen2') }}</span></li>
        <li><span class="kp-sa__ic kp-sa__ic--gold"><Icon name="wheelchair" :size="18" :stroke="2" /></span><span>{{ t('kp.saWhen3') }}</span></li>
      </ul>
    </section>

    <!-- 7. Результат и как получить выплату -->
    <section class="kp-result kp-avoid">
      <div class="kp-result__top">
        <div>
          <p class="kp-eyebrow">{{ t('kp.resultEyebrow') }}</p>
          <p class="kp-result__lead">{{ t('kp.resultLead') }}</p>
          <p class="kp-result__amount">{{ money(result.totalPayout) }}</p>
          <p v-if="payoutAlt" class="kp-result__alt">{{ payoutAlt }}</p>
        </div>
        <!-- v-html: строка словаря с <b>; подставлены только суммы и срок из расчёта -->
        <p class="kp-result__premiums" v-html="premiumsLine"></p>
      </div>
      <p class="kp-h3 kp-h3--pay">{{ t('kp.payHow') }}</p>
      <div class="kp-steps">
        <div v-for="s in STEPS" :key="s.n" class="kp-step">
          <img :src="s.img" alt="">
          <div>
            <b><i>{{ s.n }}</i>{{ t(`kp.payStep${s.n}Title`) }}</b>
            <span>{{ t(`kp.payStep${s.n}`) }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 7а. Если ребёнок получит грант — условие заказчика, дословно (03.12.2026) -->
    <section class="kp-card kp-avoid">
      <p class="kp-eyebrow kp-eyebrow--line">{{ t('kp.grantEyebrow') }}</p>
      <h2 class="kp-h2">{{ t('kp.grantTitle') }}</h2>
      <div class="kp-grant">
        <div v-for="g in GRANT" :key="g.n" class="kp-grant__item">
          <span class="kp-grant__ic"><Icon :name="g.icon" :size="22" :stroke="1.9" /></span>
          <span>{{ t(`kp.grant${g.n}`) }}</span>
        </div>
      </div>
    </section>

    <!-- 7б. Где можно учиться: число вузов и колледжей; сами перечни — приложением в конце PDF (KpEduAppendix) -->
    <section class="kp-card kp-avoid kp-edu">
      <div>
        <p class="kp-eyebrow kp-eyebrow--line">{{ t('kp.eduEyebrow') }}</p>
        <h2 class="kp-h2">{{ t('kp.eduTitle') }}</h2>
        <p class="kp-text">{{ appendix ? `${t('kp.eduText')} ${t('kp.eduMore')}` : t('kp.eduText') }}</p>
      </div>
      <div class="kp-edu__stats">
        <div class="kp-edu__stat">
          <span class="kp-edu__ic"><Icon name="cap" :size="20" :stroke="1.9" /></span>
          <b>{{ eduCounts.vuz }}</b><span>{{ tn('kp.eduVuz', eduCounts.vuz) }}</span>
        </div>
        <div class="kp-edu__stat kp-edu__stat--green">
          <span class="kp-edu__ic"><Icon name="briefcase" :size="20" :stroke="1.9" /></span>
          <b>{{ eduCounts.college }}</b><span>{{ tn('kp.eduCollege', eduCounts.college) }}</span>
        </div>
      </div>
    </section>

    <!-- 8. Страховой консультант: контакты менеджера со страницы «Коммерческое предложение»;
         если их не ввели — строки для ФИО и телефона, заполняются от руки.
         Справа QR: WhatsApp менеджера (если есть номер) и страница продукта. -->
    <section class="kp-contact kp-avoid">
      <img class="kp-contact__wave" :src="wave" alt="">
      <div class="kp-contact__main">
        <p class="kp-eyebrow">{{ t('kp.consultantEyebrow') }}</p>
        <template v-if="hasManager">
          <p v-if="kpInfo.managerName.trim()" class="kp-contact__name">{{ kpInfo.managerName.trim() }}</p>
          <p class="kp-contact__text kp-contact__text--sm">{{ t('kp.consultantText') }}</p>
          <div class="kp-contact__facts">
            <div v-if="phone"><span>{{ t('kp.consultantPhone') }}</span><b>{{ phone }}</b></div>
            <div v-if="waPhone && waPhone !== phone"><span>WhatsApp</span><b>{{ waPhone }}</b></div>
            <div v-if="email"><span>{{ t('kp.consultantEmail') }}</span><b>{{ email }}</b></div>
          </div>
        </template>
        <template v-else>
          <p class="kp-contact__text">{{ t('kp.consultantText') }}</p>
          <div class="kp-contact__lines">
            <div class="kp-line"><span>{{ t('kp.consultantName') }}</span></div>
            <div class="kp-line"><span>{{ t('kp.consultantPhone') }}</span></div>
          </div>
        </template>
      </div>
      <div v-if="kpQrWa || kpQrProduct" class="kp-qrs">
        <figure v-if="kpQrWa" class="kp-qr">
          <img :src="kpQrWa" alt="">
          <figcaption><b>{{ t('kp.qrWaTitle') }}</b>{{ waPhone }}</figcaption>
        </figure>
        <figure v-if="kpQrProduct" class="kp-qr">
          <img :src="kpQrProduct" alt="">
          <figcaption><b>{{ t('kp.qrProductTitle') }}</b>{{ kpProductUrlText }}</figcaption>
        </figure>
      </div>
    </section>

    <!-- 9. Оговорка -->
    <p class="kp-note kp-avoid"><Icon name="info" :size="18" :stroke="2" />{{ t('kp.disclaimer') }}</p>
  </section>
</template>

<script setup>
import { computed, onMounted } from 'vue';
import Icon from './Icon.vue';
import { useI18n } from '../i18n/index.js';
import { useMoney } from '../composables/useMoney.js';
import { formatMoney, formatDate } from '../composables/useInsuranceCalc.js';
import { loadKpFonts } from '../composables/kpFonts.js';
import { kpInfo, kpQrWa, kpQrProduct, kpProductUrlText, phoneText, phoneDigits } from '../composables/kpInfo.js';
import { getProductConfig } from '../core/api.js';
import slDark from '../assets/kp/sl-logo-dark.svg';
import slWhite from '../assets/kp/sl-logo-white.svg';
import wave from '../assets/kp/kp-wave.svg';
import photoOffice from '../assets/kp/kp-office.jpg';
import photoFamily from '../assets/kp/kp-family.jpg';
import logoArrfr from '../assets/kp/kp-logo-arrfr.png';
import logoFitch from '../assets/kp/kp-logo-fitch.png';
import logoHannover from '../assets/kp/kp-logo-hannover.png';
import logoFgsv from '../assets/kp/kp-logo-fgsv.png';
import paySign from '../assets/kp/kp-pay-sign.jpg';
import eduCounts from '../data/edu-counts.json';   // число вузов и колледжей (tools/edu/web/enrich.py)
import payOffice from '../assets/kp/kp-pay-office.jpg';
import payCoins from '../assets/kp/kp-pay-coins.jpg';

const props = defineProps({
  result: { type: Object, required: true },
  preview: { type: Boolean, default: false },   // предпросмотр на странице «Коммерческое предложение» — виден на экране
  appendix: { type: Boolean, default: false },  // приложены перечни вузов и колледжей (KpEduAppendix) — сослаться на них
});
const { t, tn, termText, locale, dict } = useI18n();
const { money, alt } = useMoney();
const cfg = getProductConfig();

const COVER = [
  { n: 1, key: 'coverSurvival', icon: 'hourglass', tone: 'green' },
  { n: 2, key: 'coverDisability', icon: 'wheelchair', tone: 'gold' },
  { n: 3, key: 'coverDeath', icon: 'heart', tone: 'blue' },
];
// при гранте: значки — уровень образования, другой ребёнок, жильё, снятие
const GRANT = [
  { n: 1, icon: 'cap' },
  { n: 2, icon: 'child' },
  { n: 3, icon: 'home' },
  { n: 4, icon: 'wallet' },
];
// Страховая сумма = ваши взносы + доход компании (за вычетом стоимости защиты) — та же разбивка, что
// «Доплата компании → начисленные проценты на ваши взносы» в «Из чего складывается сумма»
const saIncome = computed(() => (Number(props.result.sumAssured) || 0) - (Number(props.result.totalPremiums) || 0));
const STEPS = [
  { n: 1, img: paySign },
  { n: 2, img: payOffice },
  { n: 3, img: payCoins },
];

const NB = ' ';   // узкий неразрывный пробел перед «%» — как в баннере программы (ProgramCard.vue)
const pct = (v) => `${String(Math.round(Number(v) * 10000) / 100).replace('.', ',')}${NB}%`;

const single = computed(() => props.result.frequency === 'single');
const term = computed(() => termText(props.result.termYears, props.result.termMonths));

// Крупная сумма: знак валюты мельче цифр (как «35 596 ₸» в генераторе КП)
const payout = computed(() => {
  const s = money(props.result.totalPayout);
  if (s.startsWith('$ ')) return { pre: '$', num: s.slice(2), post: '' };
  if (s.endsWith(' ₸')) return { pre: '', num: s.slice(0, -2), post: '₸' };
  return { pre: '', num: s, post: '' };
});
const payoutAlt = computed(() => alt(props.result.totalPayout));

// Льгота выбрана — премия государства 7 % (любая льготная категория); сироте — и СОК 120 МРП, остальным — 60
const hasBenefit = computed(() => !!props.result.benefitCategory && props.result.benefitCategory !== 'none');
const isOrphan = computed(() => props.result.benefitCategory === 'orphan');
const sokMrpOwn = computed(() => (isOrphan.value ? cfg.sokMrp.orphan : cfg.sokMrp.standard));
// Сумма СОК — в тенге всегда (её задаёт государство): МРП года × число МРП этого ребёнка
const sokVars = computed(() => ({
  year: cfg.mrpYear,
  amount: formatMoney(cfg.mrp * sokMrpOwn.value, '₸'),
}));
const ageRange = computed(() => {
  const a = cfg.kpParticipantsAge || { from: 1, to: 18 };
  return dict.value.kpAgeRange(a.from, a.to);
});

// «Размер взносов … в год (… ежемесячно), всего … за весь срок. Период страхования — …»
// ⚠️ В книге ('Информация'!A41) сумма G22 подписана «в год», но G22 — взносы за ВЕСЬ
//    срок (300 000 × 16 лет = 4 800 000). Здесь годовой взнос и итог — раздельно.
const premiumsLine = computed(() => {
  const r = props.result;
  if (single.value) return t('kp.premiumsSingle', { premium: money(r.premium), term: term.value });
  const per = r.frequency === 'annual' ? ''
    : t('kp.premiumsPer', { premium: money(r.premium), frequency: t(`frequency.${r.frequency}`) });
  return t('kp.premiums', { annual: money(r.annualPremium), per, total: money(r.totalPremiums), term: term.value });
});

// ── Страхователь и менеджер (страница «Коммерческое предложение», всё необязательно) ──
// Страхователь — он же застрахованный родитель: «Уважаемый / Уважаемая» — по полу из формы.
const client = computed(() => kpInfo.client.trim());
const initials = computed(() => client.value.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase());
const greeting = computed(() => (client.value
  ? t(props.result.gender === 'female' ? 'kp.greetingF' : 'kp.greetingM', { name: client.value })
  : t('kp.greeting')));
const phone = computed(() => (kpInfo.managerPhone.trim() ? phoneText(kpInfo.managerPhone) : ''));
const waPhone = computed(() => {
  const raw = kpInfo.waSame ? kpInfo.managerPhone : kpInfo.managerWa;
  return phoneDigits(raw) ? phoneText(raw) : '';
});
const email = computed(() => kpInfo.managerEmail.trim());
const hasManager = computed(() => !!(kpInfo.managerName.trim() || phone.value || waPhone.value || email.value));

// Шрифт — заранее: при печати (Ctrl+P) ждать его загрузку уже поздно
onMounted(() => { loadKpFonts(); });
</script>

<!-- Шрифты — глобально (@font-face не бывает «scoped») -->
<style>
@font-face { font-family: 'NeoSansPro'; font-style: normal; font-weight: 400; font-display: swap; src: url('../assets/kp/fonts/neosans-400.woff2') format('woff2'); }
@font-face { font-family: 'NeoSansPro'; font-style: normal; font-weight: 500 600; font-display: swap; src: url('../assets/kp/fonts/neosans-500.woff2') format('woff2'); }
@font-face { font-family: 'NeoSansPro'; font-style: normal; font-weight: 700; font-display: swap; src: url('../assets/kp/fonts/neosans-700.woff2') format('woff2'); }
@font-face { font-family: 'NeoSansPro'; font-style: normal; font-weight: 800 900; font-display: swap; src: url('../assets/kp/fonts/neosans-800.woff2') format('woff2'); }
/* ₸ — свой маленький шрифт. Высота строки у него была 1,069 / 0,293 высоты буквы против 0,765 / 0,235
   у Neo Sans, и Chrome пользователя мерил по нему всю строку «10 038 768 ₸»: в PDF сумма вставала
   на 12 px выше своего места и наезжала на подпись (03.12.2026). В файле v2 высота строки — как у
   Neo Sans (знак ₸ высотой 0,714 в неё помещается); то же — переопределением ниже, на случай кеша. */
@font-face {
  font-family: 'TengeSign'; font-style: normal; font-weight: 100 900; font-display: swap;
  src: url('../assets/kp/fonts/tenge-sign-v2.woff2') format('woff2');
  ascent-override: 76.5%; descent-override: 23.5%; line-gap-override: 0%;
}
</style>

<style scoped>
/* Палитра и размеры — генератора КП «Пенсионный аннуитет» (фирменные: синий #1D3650,
   зелёный #47903C, лайм #BBD034). Ширина вёрстки — 1000 px (страница PDF); при печати
   из браузера то же самое масштабом (zoom), чтобы листы совпадали с PDF. */
.kp {
  --kp-blue: #294A69; --kp-blue-dark: #1D3650; --kp-blue-light: #4A709A;
  --kp-navy-1: #16305E; --kp-navy-2: #142A52; --kp-navy-3: #101F3E;
  --kp-green: #47903C; --kp-green-dark: #37742E; --kp-green-light: #6FA85F; --kp-lime: #BBD034;
  --kp-text: #213449; --kp-muted: #6E7E8E; --kp-card: #F3F5F8; --kp-frame: #DDE4EC;
  display: none;
  container: kp / inline-size;
  background: #FFFFFF;
  color: var(--kp-text);
  font-family: 'NeoSansPro', 'TengeSign', -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
  font-size: 14px; line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
/* предпросмотр на странице «Коммерческое предложение» */
.kp--preview { display: block; }
@media print {
  .kp { display: block; zoom: 0.72; break-after: page; }
  .kp-avoid, .kp-adv__card, .kp-lv, .kp-step, .kp-metric { break-inside: avoid; }
}
.kp b { font-weight: 800; }

.kp-eyebrow { color: var(--kp-green); font-size: 11px; font-weight: 800; letter-spacing: 0.17em; text-transform: uppercase; line-height: 1.4; }
.kp-eyebrow--line { display: flex; align-items: center; gap: 12px; }
.kp-eyebrow--line::after { content: ''; width: 64px; height: 2px; border-radius: 2px; background: var(--kp-green); }
.kp-h2 { margin: 4px 0 8px; color: var(--kp-blue-dark); font-size: 25px; font-weight: 800; line-height: 1.15; letter-spacing: -0.02em; }
.kp-h3 { margin: 18px 0 10px; color: var(--kp-blue-dark); font-size: 17px; font-weight: 800; line-height: 1.25; letter-spacing: -0.01em; }
.kp-text { color: var(--kp-text); font-size: 13.5px; line-height: 1.55; }
.kp-text + .kp-text { margin-top: 8px; }
.kp-text :deep(b) { color: var(--kp-blue-dark); }
.kp-photo { display: block; width: 100%; height: auto; border-radius: 16px; }
.kp-card {
  margin-top: 12px; padding: 18px 24px 18px;
  border: 1px solid var(--kp-frame); border-radius: 22px; background: #FFFFFF;
}

/* ── 1. Верхняя полоса ── */
.kp-top {
  display: flex; align-items: center; justify-content: space-between; gap: 18px;
  padding: 2px 4px 14px; margin-bottom: 14px; border-bottom: 1px solid var(--kp-frame);
}
.kp-top__logo { display: block; width: 140px; height: auto; }
.kp-top__crumb { color: var(--kp-muted); font-size: 12.5px; font-weight: 700; text-align: right; line-height: 1.35; }
.kp-top__crumb b { display: block; color: var(--kp-blue); font-size: 13px; }

/* ── 2. Герой ── */
.kp-hero {
  position: relative; overflow: hidden;
  padding: 30px 36px 104px;
  border-radius: 26px; color: #EEF3FB;
  background: linear-gradient(243deg, var(--kp-navy-1) 0%, var(--kp-navy-2) 52%, var(--kp-navy-3) 100%);
}
.kp-hero__wave { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 190px; display: block; }
.kp-hero > *:not(.kp-hero__wave) { position: relative; }
.kp-hero__top { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; }
.kp-hero .kp-eyebrow { color: var(--kp-lime); padding-top: 6px; }
.kp-hero__logo { display: block; width: 150px; height: auto; flex: none; }
.kp-hero__grid {
  display: grid; grid-template-columns: minmax(0, 1.14fr) minmax(0, 0.86fr);
  gap: 32px; align-items: start; margin-top: 6px;
}
.kp-client {
  display: inline-flex; align-items: center; gap: 10px; margin-bottom: 14px; padding: 5px 16px 5px 5px;
  border: 1px solid rgba(255, 255, 255, 0.26); border-radius: 999px; background: rgba(255, 255, 255, 0.08);
  color: #DCE7F3; font-size: 13px; font-weight: 700; line-height: 1.2;
}
.kp-client b { color: #FFFFFF; }
.kp-client__av {
  display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%;
  background: var(--kp-lime); color: var(--kp-navy-3); font-size: 11.5px; font-weight: 800; flex: none;
}
.kp-h1 { margin: 0; color: #FFFFFF; font-size: 46px; font-weight: 800; line-height: 1; letter-spacing: -0.03em; }
.kp-h1 small { display: block; margin-bottom: 10px; color: #BCD0E6; font-size: 16px; font-weight: 500; letter-spacing: -0.01em; line-height: 1.3; }
.kp-hero__lead { margin-top: 14px; color: #D6E2F0; font-size: 14.5px; line-height: 1.5; }
.kp-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.kp-chip {
  display: inline-flex; align-items: center; gap: 8px; padding: 7px 13px; border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.26); background: rgba(23, 45, 84, 0.62);
  color: #E7EEF7; font-size: 12.5px; font-weight: 700; line-height: 1.2; white-space: nowrap;
}
.kp-chip i { width: 7px; height: 7px; border-radius: 50%; background: var(--kp-lime); flex: none; }
.kp-outcome {
  margin-top: 10px; padding: 22px 24px;
  border: 1px solid rgba(255, 255, 255, 0.24); border-radius: 22px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.19), rgba(255, 255, 255, 0.055));
}
.kp-outcome__label { display: flex; align-items: center; gap: 8px; color: #C4D6E8; font-size: 12.5px; font-weight: 700; }
.kp-outcome__label .ico { color: var(--kp-lime); }
.kp-outcome__amount {
  margin: 10px 0 2px; color: #FFFFFF; font-size: 46px; font-weight: 800; line-height: 1;
  letter-spacing: -0.04em; white-space: nowrap; font-variant-numeric: tabular-nums;
}
.kp-outcome__amount .cur { font-size: 0.45em; letter-spacing: 0; margin-left: 6px; }
.kp-outcome__amount .cur--pre { margin: 0 6px 0 0; }
.kp-outcome__alt { color: #DCE7F3; font-size: 13.5px; font-weight: 700; }
.kp-outcome__sub { margin-top: 4px; color: #C8D8E8; font-size: 13px; }
.kp-outcome__facts {
  display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
  margin-top: 16px; padding-top: 14px; border-top: 1px solid rgba(255, 255, 255, 0.18);
}
.kp-outcome__facts b { display: block; color: var(--kp-lime); font-size: 19px; line-height: 1.15; letter-spacing: -0.02em; white-space: nowrap; }
.kp-outcome__facts span { display: block; margin-top: 3px; color: #BDCFE1; font-size: 11.5px; line-height: 1.35; }

/* ── 3. Обращение ── */
.kp-letter { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 14px; margin-top: 14px; }
.kp-letter__main { padding: 20px 24px; border: 1px solid var(--kp-frame); border-radius: 22px; background: #FFFFFF; }
.kp-letter__hi { margin-bottom: 8px; color: var(--kp-blue-dark); font-size: 19px; font-weight: 800; letter-spacing: -0.01em; }
.kp-letter__present { color: var(--kp-blue-dark); font-weight: 700; }
.kp-mission {
  position: relative; margin: 0; padding: 20px 22px;
  display: flex; flex-direction: column; justify-content: center;
  border: 1px solid #CFE3CB; border-radius: 22px;
  background: linear-gradient(135deg, #EEF6EC 0%, #FFFFFF 100%);
}
.kp-mission__q { position: absolute; top: 4px; left: 16px; color: #CFE3CB; font-size: 64px; font-weight: 800; line-height: 1; }
.kp-mission blockquote { position: relative; margin: 0; color: var(--kp-green-dark); font-size: 14.5px; font-weight: 700; line-height: 1.5; }
.kp-mission figcaption { margin-top: 10px; color: var(--kp-muted); font-size: 12px; font-weight: 700; }

/* ── 4. О компании ── */
.kp-company { display: grid; grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr); gap: 24px; align-items: center; }
.kp-license {
  display: flex; align-items: center; gap: 16px; margin-top: 14px; padding: 10px 16px;
  border: 1px solid #EADFBF; border-radius: 14px; background: #FFFCF3;
}
.kp-license img { display: block; height: 42px; width: auto; flex: none; }
.kp-license b { display: block; color: var(--kp-blue-dark); font-size: 15px; line-height: 1.2; }
.kp-license span { display: block; color: var(--kp-muted); font-size: 12px; }
.kp-adv { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.kp-adv__card {
  display: flex; flex-direction: column; gap: 6px; padding: 14px 14px 16px;
  border: 1px solid var(--kp-frame); border-radius: 16px; background: var(--kp-card);
}
.kp-adv__mark { display: flex; align-items: center; height: 46px; margin-bottom: 4px; }
.kp-adv__mark--logo { align-self: flex-start; padding: 0 10px; border: 1px solid var(--kp-frame); border-radius: 12px; background: #FFFFFF; }
.kp-adv__mark--logo img { display: block; height: 30px; width: auto; max-width: 150px; }
.kp-adv__mark--ic { justify-content: center; width: 46px; border-radius: 13px; background: #E6F1E3; color: var(--kp-green); }
.kp-adv__card b { color: var(--kp-blue-dark); font-size: 14px; line-height: 1.25; }
.kp-adv__card p { color: var(--kp-muted); font-size: 12px; line-height: 1.45; }

/* ── 5. О программе ── */
.kp-program { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr); gap: 24px; align-items: center; }
.kp-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 12px; }
.kp-metric { padding: 12px 16px 14px; border: 1px solid; border-radius: 18px; }
/* ⚠️ flex, а не inline-flex: строчный блок html2canvas рисует ПОСЛЕ его же значка —
      белый фон закрывал значок в PDF (внутри flex-родителя это не важно: там блоки) */
.kp-metric__ic { display: flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 12px; background: #FFFFFF; }
.kp-metric b { display: block; margin-top: 8px; font-size: 27px; line-height: 1.05; letter-spacing: -0.03em; white-space: nowrap; }
.kp-metric p { margin-top: 6px; color: var(--kp-text); font-size: 12.5px; line-height: 1.45; }
.kp-metric--green { border-color: #CFE3CB; background: linear-gradient(135deg, #EEF6EC, #FFFFFF); }
.kp-metric--green b, .kp-metric--green .kp-metric__ic { color: var(--kp-green-dark); }
.kp-metric--blue { border-color: #CFDCEB; background: linear-gradient(135deg, #EAF1F9, #FFFFFF); }
.kp-metric--blue b, .kp-metric--blue .kp-metric__ic { color: #2F6BB8; }
.kp-metric--gold { border-color: #EADFBF; background: linear-gradient(135deg, #FBF3DF, #FFFFFF); }
.kp-metric--gold b, .kp-metric--gold .kp-metric__ic { color: #9A7420; }
.kp-participants {
  display: flex; align-items: center; gap: 12px; margin-top: 10px; padding: 8px 14px;
  border-radius: 14px; background: var(--kp-card); color: var(--kp-text); font-size: 13.5px;
}
.kp-participants :deep(b) { color: var(--kp-blue-dark); }
.kp-participants__ic { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 50%; background: #FFFFFF; color: var(--kp-blue); flex: none; }
.kp-footnote { margin-top: 6px; color: var(--kp-muted); font-size: 11.5px; line-height: 1.45; }

/* ── 6. Покрытие ── */
.kp-cover { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.kp-lv { display: flex; flex-direction: column; gap: 5px; padding: 12px 16px 14px; border: 1px solid; border-radius: 18px; background: #FFFFFF; }
.kp-lv__top { display: flex; align-items: center; gap: 10px; margin-bottom: 2px; }
.kp-lv__n {
  display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%;
  color: #FFFFFF; font-size: 15px; font-weight: 800;
}
.kp-lv__ic { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 12px; }
.kp-lv b { color: var(--kp-blue-dark); font-size: 16px; line-height: 1.2; }
.kp-lv > span { color: var(--kp-muted); font-size: 12.5px; line-height: 1.45; }
.kp-lv--green { border-color: #CFE3CB; }
.kp-lv--green .kp-lv__n { background: linear-gradient(135deg, var(--kp-green-light), var(--kp-green-dark)); }
.kp-lv--green .kp-lv__ic { background: #E6F1E3; color: var(--kp-green-dark); }
.kp-lv--gold { border-color: #EADFBF; }
.kp-lv--gold .kp-lv__n { background: linear-gradient(135deg, #E2B95A, #B8862B); }
.kp-lv--gold .kp-lv__ic { background: #FBF3DF; color: #9A7420; }
.kp-lv--blue { border-color: #CFDCEB; background: linear-gradient(180deg, #F4F8FD, #FFFFFF); }
.kp-lv--blue .kp-lv__n { background: linear-gradient(135deg, #5B8FD0, #2F5E9E); }
.kp-lv--blue .kp-lv__ic { background: #E6EEF8; color: #2F6BB8; }
.kp-world {
  display: flex; align-items: center; gap: 10px; margin-top: 10px; padding: 8px 14px;
  border-radius: 14px; background: #EAF1F9; color: var(--kp-blue); font-size: 13px; font-weight: 700;
}

/* ── 6а. Страховая сумма: взносы + доход = страховая сумма; когда выплачивается ── */
.kp-sa {
  display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: stretch; gap: 10px; margin-top: 12px;
}
.kp-sa__part { display: flex; flex-direction: column; gap: 4px; padding: 12px 16px; border: 1px solid var(--kp-frame); border-radius: 16px; background: var(--kp-card); }
.kp-sa__label { color: var(--kp-text); font-size: 12.5px; font-weight: 700; line-height: 1.35; }
.kp-sa__part b { color: var(--kp-blue-dark); font-size: 22px; line-height: 1.1; letter-spacing: -0.02em; white-space: nowrap; }
.kp-sa__part small { color: var(--kp-muted); font-size: 11.5px; line-height: 1.35; }
.kp-sa__part--total { border-color: #CFDCEB; background: linear-gradient(135deg, #EAF1F9, #FFFFFF); }
.kp-sa__part--total b { color: #2F6BB8; }
.kp-sa__op { display: flex; align-items: center; color: var(--kp-blue-light); }
.kp-h3--sa { margin: 14px 0 8px; }
.kp-sa__when { list-style: none; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.kp-sa__when li { display: flex; align-items: flex-start; gap: 10px; color: var(--kp-text); font-size: 12.5px; line-height: 1.45; }
/* flex, не inline-flex: строчный блок html2canvas рисует поверх своего значка */
.kp-sa__ic { display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 11px; flex: none; }
.kp-sa__ic--green { background: #E6F1E3; color: var(--kp-green-dark); }
.kp-sa__ic--blue { background: #E6EEF8; color: #2F6BB8; }
.kp-sa__ic--gold { background: #FBF3DF; color: #9A7420; }

/* ── 7а. Грант: четыре варианта ── */
.kp-grant { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-top: 6px; }
.kp-grant__item {
  display: flex; flex-direction: column; gap: 10px; padding: 14px 16px;
  border: 1px solid #CFE3CB; border-radius: 16px; background: linear-gradient(180deg, #F3F9F1, #FFFFFF);
  color: var(--kp-blue-dark); font-size: 13px; font-weight: 700; line-height: 1.4;
}
.kp-grant__ic { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 12px; background: #E6F1E3; color: var(--kp-green-dark); }

/* ── 7б. Где можно учиться ── */
.kp-edu { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 22px; align-items: center; }
.kp-edu__stats { display: flex; gap: 12px; }
.kp-edu__stat {
  display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-width: 138px; padding: 12px 16px;
  border: 1px solid #CFDCEB; border-radius: 16px; background: linear-gradient(135deg, #EAF1F9, #FFFFFF); color: #2F6BB8;
}
.kp-edu__stat b { margin-top: 6px; font-size: 32px; line-height: 1.05; letter-spacing: -0.03em; }
.kp-edu__stat > span:last-child { color: var(--kp-text); font-size: 13px; font-weight: 700; }
.kp-edu__ic { display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 11px; background: #FFFFFF; }
.kp-edu__stat--green { border-color: #CFE3CB; background: linear-gradient(135deg, #EEF6EC, #FFFFFF); color: var(--kp-green-dark); }

/* ── 7. Результат ── */
.kp-result {
  margin-top: 12px; padding: 18px 24px 18px;
  border: 1px solid #CFE3CB; border-radius: 22px;
  background: linear-gradient(135deg, #EEF6EC 0%, #FFFFFF 62%);
}
.kp-result__top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 24px; align-items: end; }
.kp-result__lead { margin-top: 6px; color: var(--kp-blue-dark); font-size: 15px; font-weight: 700; }
.kp-result__amount { margin-top: 4px; color: var(--kp-green-dark); font-size: 42px; font-weight: 800; line-height: 1.05; letter-spacing: -0.035em; white-space: nowrap; font-variant-numeric: tabular-nums; }
.kp-result__alt { color: var(--kp-muted); font-size: 13px; font-weight: 700; }
.kp-result__premiums {
  padding: 12px 16px; border: 1px solid var(--kp-frame); border-radius: 14px; background: #FFFFFF;
  color: var(--kp-text); font-size: 13.5px; line-height: 1.55;
}
.kp-result__premiums :deep(b) { color: var(--kp-blue-dark); white-space: nowrap; }
.kp-h3--pay { margin: 12px 0 8px; }
.kp-steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.kp-step {
  display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 12px; align-items: center;
  padding: 10px; border: 1px solid var(--kp-frame); border-radius: 16px; background: #FFFFFF;
}
.kp-step img { display: block; width: 92px; height: auto; border-radius: 10px; }
.kp-step b { display: flex; align-items: center; gap: 7px; color: var(--kp-blue-dark); font-size: 13.5px; line-height: 1.2; }
.kp-step b i {
  display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 50%;
  background: var(--kp-green); color: #FFFFFF; font-size: 11px; font-style: normal; font-weight: 800; flex: none;
}
.kp-step span { display: block; margin-top: 4px; color: var(--kp-muted); font-size: 11.8px; line-height: 1.4; }

/* ── 8. Консультант ── */
.kp-contact {
  position: relative; overflow: hidden;
  display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 28px; align-items: center;
  margin-top: 12px; padding: 18px 28px 20px;
  border-radius: 22px; color: #FFFFFF;
  background: linear-gradient(243deg, var(--kp-navy-1) 0%, var(--kp-navy-2) 52%, var(--kp-navy-3) 100%);
}
.kp-contact > *:not(.kp-contact__wave) { position: relative; }
.kp-contact__wave { position: absolute; left: 0; bottom: -36px; width: 100%; height: 130px; opacity: 0.4; display: block; }
.kp-contact .kp-eyebrow { color: var(--kp-lime); }
.kp-contact__text { margin-top: 8px; color: #FFFFFF; font-size: 18px; font-weight: 800; line-height: 1.3; letter-spacing: -0.01em; }
.kp-contact__name { margin-top: 6px; color: #FFFFFF; font-size: 24px; font-weight: 800; line-height: 1.15; letter-spacing: -0.02em; }
.kp-contact__text--sm { margin-top: 6px; color: #D1DFEB; font-size: 14px; font-weight: 500; }
.kp-contact__facts { display: flex; flex-wrap: wrap; gap: 8px 28px; margin-top: 10px; }
.kp-contact__facts span {
  display: block; color: #BCD0E6; font-size: 10.5px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;
}
.kp-contact__facts b { display: block; margin-top: 2px; color: #FFFFFF; font-size: 15px; white-space: nowrap; }
.kp-contact__lines { display: flex; flex-direction: column; gap: 26px; max-width: 440px; margin-top: 10px; padding-bottom: 16px; }
.kp-qrs { display: flex; gap: 16px; align-items: flex-start; }
.kp-qr { margin: 0; width: 120px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.kp-qr img { display: block; width: 104px; height: 104px; border-radius: 12px; background: #FFFFFF; }
.kp-qr figcaption { color: #BCD0E6; font-size: 10.5px; line-height: 1.3; text-align: center; }
.kp-qr figcaption b { display: block; margin-bottom: 2px; color: #FFFFFF; font-size: 12px; }
.kp-line { position: relative; height: 30px; border-bottom: 1.5px solid rgba(255, 255, 255, 0.6); }
.kp-line span {
  position: absolute; left: 0; top: calc(100% + 5px);
  color: #BCD0E6; font-size: 10.5px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; white-space: nowrap;
}

/* ── 9. Оговорка ── */
.kp-note {
  display: flex; align-items: flex-start; gap: 10px; margin-top: 10px; padding: 10px 16px;
  border: 1px dashed #B7C1CB; border-radius: 14px;
  color: var(--kp-muted); font-size: 12px; line-height: 1.5;
}
.kp-note .ico { color: var(--kp-blue-light); margin-top: 1px; }

/* Узкий лист (печать из браузера без масштаба, другой формат бумаги) — колонки друг под другом */
@container kp (max-width: 820px) {
  .kp-hero__grid, .kp-letter, .kp-company, .kp-program, .kp-result__top, .kp-contact { grid-template-columns: minmax(0, 1fr); }
  .kp-adv { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .kp-cover, .kp-steps, .kp-metrics { grid-template-columns: minmax(0, 1fr); }
}
</style>
