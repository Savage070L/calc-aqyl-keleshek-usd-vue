<template>
  <!-- Шапка листов расчёта — только в PDF и при печати; на экране её нет (02.12.2026: заказчик попросил
       убрать шапку; кнопки «О продукте» и «Сформировать КП» — в карточке продукта слева, CSV убран).
       04.12.2026, макет пользователя: светлая — логотип Standard Life | значок и название программы |
       «Государственное образовательное накопительное страхование»; справа за ней — фото (InsuranceCalculator,
       .calc-photo). В PDF полосу показывает exportPdf.js (копия рисуется со стилями экрана). -->
  <header class="app-header">
    <img class="ah-logo" :src="slDark" alt="Standard Life">
    <span class="ah-div" aria-hidden="true"></span>
    <span class="ah-tile" aria-hidden="true"><Icon name="cap" :size="26" :stroke="1.9" /></span>
    <span class="ah-name">{{ productTitle }}</span>
    <span class="ah-div" aria-hidden="true"></span>
    <span class="ah-sub">{{ t('productSubtitle') }}</span>
  </header>
</template>

<script setup>
import Icon from './Icon.vue';
import { useI18n } from '../i18n/index.js';
import { getProductConfig } from '../core/api.js';
import slDark from '../assets/kp/sl-logo-dark.svg';

const { t } = useI18n();
const productTitle = getProductConfig().productTitle;
</script>

<style scoped>
.app-header {
  display: none;   /* на экране шапки нет */
  position: relative;
  align-items: center; gap: 18px;
  padding: 20px 24px 14px;
  background: transparent;
  color: #1D3650;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.ah-logo { display: block; width: 128px; height: auto; flex: none; }
.ah-div { width: 1.5px; height: 46px; background: #C9D6E4; flex: none; }
/* flex, не inline-flex: строчный блок html2canvas рисует поверх своего значка */
.ah-tile {
  display: flex; align-items: center; justify-content: center; flex: none;
  width: 48px; height: 48px; border-radius: 14px;
  background: linear-gradient(135deg, #8CC63F, #4E9E36); color: #FFFFFF;
}
.ah-name { font-size: 30px; font-weight: 800; letter-spacing: 0.01em; white-space: nowrap; }
.ah-sub { max-width: 300px; font-size: 14.5px; line-height: 1.3; color: #35506E; }
@media print { .app-header { display: flex; } }
</style>
