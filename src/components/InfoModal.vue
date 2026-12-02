<template>
  <Teleport to="body">
    <div v-if="open" class="overlay" @click.self="$emit('close')">
      <div class="modal" role="dialog" aria-modal="true" :aria-label="title">
        <header class="m-head">
          <span class="m-ico"><Icon name="cap" :size="24" /></span>
          <h2>{{ title }}</h2>
          <button type="button" class="m-close" :aria-label="t('info.close')" @click="$emit('close')">
            <Icon name="close" :size="20" />
          </button>
        </header>
        <div class="m-body">
          <!-- Тексты — по листу «Информация» книги актуариев -->
          <p>{{ t('info.about') }}</p>
          <p>{{ t('info.goal') }}</p>
          <ul class="facts">
            <li><Icon name="wallet" :size="18" />{{ incomeText }}</li>
            <li><Icon name="percent" :size="18" />{{ t('info.stateBonus') }}</li>
            <li><Icon name="gift" :size="18" />{{ t('info.sok') }}</li>
          </ul>
          <h3>{{ t('info.coverageTitle') }}</h3>
          <ol>
            <li>{{ t('program.survival') }}</li>
            <li>{{ t('program.disability') }}</li>
            <li>{{ t('program.death') }}</li>
          </ol>
          <p>{{ t('info.payout') }}</p>
          <p>{{ t('info.worldwide') }}</p>
          <p class="disclaimer">{{ t('preliminaryNote') }}</p>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount } from 'vue';
import Icon from './Icon.vue';
import { useI18n } from '../i18n/index.js';
import { getProductConfig } from '../core/api.js';

defineProps({ open: { type: Boolean, default: false } });
const emit = defineEmits(['close']);
const { t } = useI18n();
const cfg = getProductConfig();
const title = computed(() => t('info.title', { product: cfg.productTitle }));

const pct = (v) => String(Math.round(v * 10000) / 100).replace('.', ',');
const incomeText = computed(() => {
  const rates = cfg.interestRateByTerm ? Object.values(cfg.interestRateByTerm) : [cfg.interestRate];
  const min = Math.min(...rates), max = Math.max(...rates);
  return min === max
    ? t('program.incomeFixed', { rate: pct(min) })
    : t('program.incomeRange', { min: pct(min), max: pct(max) });
});

function onKey(e) { if (e.key === 'Escape') emit('close'); }
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 9000;
  display: flex; align-items: flex-start; justify-content: center;
  padding: 40px 16px;
  background: rgba(16, 41, 74, 0.45);
  overflow-y: auto;
}
.modal {
  width: min(640px, 100%);
  background: #FFFFFF; color: #13294B;
  border-radius: 18px;
  box-shadow: 0 24px 60px rgba(16, 41, 74, 0.35);
  overflow: hidden;
}
.m-head {
  display: flex; align-items: center; gap: 12px;
  padding: 16px 18px;
  background: linear-gradient(100deg, #10294A 0%, #1E4A73 100%);
  color: #FFFFFF;
}
.m-head h2 { flex: 1; font-size: 18px; font-weight: 800; }
.m-ico { display: inline-flex; color: #8ED15A; }
.m-close { display: inline-flex; border: none; background: transparent; color: #FFFFFF; cursor: pointer; padding: 6px; border-radius: 8px; }
.m-close:hover { background: rgba(255, 255, 255, 0.12); }
.m-body { padding: 18px 22px 22px; display: flex; flex-direction: column; gap: 10px; font-size: 14.5px; line-height: 1.5; }
.m-body h3 { font-size: 15.5px; font-weight: 800; margin-top: 4px; }
.m-body ol { padding-left: 20px; display: flex; flex-direction: column; gap: 4px; }
.facts { list-style: none; display: flex; flex-direction: column; gap: 8px; padding: 12px 14px; border-radius: 12px; background: #F3F7FB; }
.facts li { display: flex; align-items: flex-start; gap: 10px; }
.facts .ico { color: #43A047; margin-top: 2px; }
.disclaimer { margin-top: 6px; padding: 10px 12px; border-radius: 10px; background: #FDF1F1; color: #B71C1C; font-weight: 600; font-size: 13.5px; }
</style>
