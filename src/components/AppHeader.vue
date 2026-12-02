<template>
  <!-- Полоса с названием продукта — только в PDF и при печати: заголовок листов расчёта.
       На экране её нет: 02.12.2026 заказчик попросил убрать шапку; кнопки «О продукте» и
       «Скачать в PDF» — в карточке продукта слева (InsuranceCalculator.vue), CSV убран.
       В PDF полосу показывает exportPdf.js (копия рисуется со стилями экрана). -->
  <header class="app-header">
    <div class="brand">
      <span class="logo" aria-hidden="true"><Icon name="cap" :size="26" :stroke="1.9" /></span>
      <span class="name">{{ productTitle }}</span>
      <span class="divider" aria-hidden="true"></span>
      <span class="subtitle">{{ t('productSubtitle') }}</span>
    </div>
  </header>
</template>

<script setup>
import Icon from './Icon.vue';
import { useI18n } from '../i18n/index.js';
import { getProductConfig } from '../core/api.js';

const { t } = useI18n();
const productTitle = getProductConfig().productTitle;
</script>

<style scoped>
.app-header {
  display: none;   /* на экране шапки нет */
  position: relative;
  align-items: center; justify-content: space-between; gap: 16px;
  padding: calc(6px + 4 * var(--tall)) calc(20px + 4 * var(--tall));
  border-radius: var(--radius) var(--radius) 0 0;
  background:
    radial-gradient(120% 140% at 78% 0%, rgba(124, 192, 75, 0.22) 0%, rgba(124, 192, 75, 0) 38%),
    linear-gradient(100deg, #10294A 0%, #16385F 55%, #1E4A73 100%);
  color: #FFFFFF;
  overflow: hidden;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.brand { display: flex; align-items: center; gap: 14px; min-width: 0; flex: 1 1 auto; }
.logo {
  display: inline-flex; align-items: center; justify-content: center;
  width: calc(38px + 4 * var(--tall)); height: calc(38px + 4 * var(--tall)); border-radius: 12px;
  color: #8ED15A;
  background: rgba(255, 255, 255, 0.06);
  box-shadow: inset 0 0 0 1.5px rgba(142, 209, 90, 0.55);
  flex-shrink: 0;
}
.name { font-size: calc(24px + 2 * var(--tall)); font-weight: 800; letter-spacing: 0.04em; white-space: nowrap; }
.divider { width: 1px; height: 28px; background: rgba(255, 255, 255, 0.28); flex-shrink: 0; }
/* В одну строку; если места мало — обрезается многоточием, а не переносится */
.subtitle {
  min-width: 0; font-size: calc(14px + 1 * var(--tall)); line-height: 1.3; color: rgba(255, 255, 255, 0.86);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
@media print { .app-header { display: flex; } }
</style>
