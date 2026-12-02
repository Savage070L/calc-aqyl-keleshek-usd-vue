<template>
  <!-- ⚠️ В ГОНС НЕТ ВЫБИРАЕМЫХ РЕЙДЕРОВ: дожитие, инвалидность I–II гр. и смерть
       уже в основном покрытии, а господдержка начисляется сама. Поэтому вместо
       карточки рейдеров Senim/Invest — баннер «что входит».
       Картинка заказчика «Учёба, защита и финансовый рост» — фон всего баннера:
       иллюстрация нарисована слева, справа пустое место под текст. Тексты — по
       просьбе заказчика (30.11.2026), три короткие строки. -->
  <div class="program-banner" :style="{ backgroundImage: `url(${banner})` }">
    <div class="pb-text">
      <p class="pb-lead">{{ t('program.familyProtection') }}</p>
      <p class="pb-line">{{ t('program.yieldLabel') }} — <b>{{ yieldText }}</b></p>
      <p class="pb-line"><span class="plus">+</span> {{ t('program.stateLabel') }} — <b>{{ stateText }}</b></p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useI18n } from '../i18n/index.js';
import { getProductConfig } from '../core/api.js';
// Баннер заказчика: оригинал по высоте слева, пустой фон справа продлён до 4,5:1 (низкий баннер, без обрезки)
import banner from '../assets/program-banner-wide.jpg';

const { t } = useI18n();
const cfg = getProductConfig();
const NB = ' ';   // узкий неразрывный пробел перед «%»
const num = (v) => String(Math.round(v * 10000) / 100).replace('.', ',');

// KZT — одна ставка (10 %), USD — по сроку (Расчет!H2:Y2): тогда диапазон.
const yieldText = computed(() => {
  const rates = cfg.interestRateByTerm ? Object.values(cfg.interestRateByTerm) : [cfg.interestRate];
  const min = Math.min(...rates), max = Math.max(...rates);
  return min === max ? `${num(min)}${NB}%` : `${num(min)}–${num(max)}${NB}%`;
});
const stateText = computed(() =>
  `${num(cfg.stateBonusRate.standard)}${NB}% ${t('program.or')} ${num(cfg.stateBonusRate.benefit)}${NB}%`);
</script>

<style scoped>
/* Картинка — фон баннера; текст — на свободной правой половине.
   Высота: пропорции картинки (1200 : 267 = 22,25 % ширины), а на высоком экране
   ещё до +54 px — картинка («cover», прижата влево) тогда крупнее, справа
   обрезается только ровный фон. cqw — ширина панели (.program — контейнер). */
.program-banner {
  container-type: inline-size;
  /* ⚠️ min-height, а не aspect-ratio: с aspect-ratio минимальная высота «переносится»
     на ширину (баннер распирало вширь), а без min-height блок не растёт под текст. */
  min-height: 100px;                                  /* браузер без единиц cqw */
  min-height: calc(22.25cqw + 54 * var(--tall));
  display: flex; align-items: center; justify-content: flex-end;
  border-radius: 16px;
  background-color: #E6ECFD;
  background-repeat: no-repeat;
  background-size: cover;
  background-position: left center;
}
/* Иллюстрация кончается на 19,6 % ширины (монеты) — текст начинается с 34 %,
   чтобы между ними всегда оставался зазор. На высоком экране картинка крупнее —
   и текст сдвинут правее (до +18 px). */
.pb-text {
  width: calc(66% - 18 * var(--tall));
  padding: 8px 4% 8px 0;
  display: flex; flex-direction: column; gap: calc(4px + 3 * var(--tall));
}
/* balance — если строка переносится, то поровну («Страховая защита / для всей семьи»),
   без одинокого слова на второй строке */
.pb-text p { margin: 0; text-wrap: balance; }
.pb-lead {
  font-size: 15px; font-size: clamp(13px, calc(3.2cqw + 1.5 * var(--tall)), 18px);
  font-weight: 800; line-height: 1.22; color: var(--ink);
}
.pb-line {
  font-size: 13px; font-size: clamp(11.5px, calc(2.75cqw + 1 * var(--tall)), 15.5px);
  font-weight: 600; line-height: 1.3; color: var(--ink-2);
}
.pb-line b { font-weight: 800; color: var(--green); white-space: nowrap; }
.plus { font-weight: 800; color: var(--green); }
</style>
