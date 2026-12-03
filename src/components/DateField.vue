<template>
  <span class="date-field">
    <Icon name="calendar" :size="18" class="df-icon" />
    <!-- Desktop / планшет: нативный date-picker -->
    <input
      :id="id"
      type="date"
      :value="modelValue"
      :max="max"
      :min="min"
      class="neu-input df-input dob-input-desktop"
      @input="(e) => emit('update:modelValue', e.target.value)"
    />
    <!-- Mobile: ручной ввод цифр с маской ДД.ММ.ГГГГ (native date-picker неудобен) -->
    <input
      :id="`${id}-mobile`"
      type="text"
      inputmode="numeric"
      :autocomplete="autocomplete"
      placeholder="ДД.ММ.ГГГГ"
      :value="masked"
      maxlength="10"
      class="neu-input df-input dob-input-mobile"
      :aria-label="ariaLabel"
      @input="onMaskedInput"
    />
  </span>
</template>

<script setup>
import { computed } from 'vue';
import Icon from './Icon.vue';

const props = defineProps({
  modelValue: { type: String, default: '' },
  id: { type: String, required: true },
  max: { type: String, default: '' },
  min: { type: String, default: '1900-01-01' },
  ariaLabel: { type: String, default: '' },
  autocomplete: { type: String, default: 'off' },
});
const emit = defineEmits(['update:modelValue']);

const masked = computed(() => {
  const iso = props.modelValue;
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
});

function onMaskedInput(e) {
  const digits = String(e.target.value).replace(/\D/g, '').slice(0, 8);
  let out = '';
  if (digits.length >= 1) out = digits.slice(0, 2);
  if (digits.length >= 3) out += '.' + digits.slice(2, 4);
  if (digits.length >= 5) out += '.' + digits.slice(4, 8);
  e.target.value = out;

  if (digits.length === 8) {
    const dd = digits.slice(0, 2), mm = digits.slice(2, 4), yy = digits.slice(4, 8);
    const d = +dd, m = +mm, y = +yy;
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1900) {
      // Дата должна существовать (не «31 февраля»).
      const dt = new Date(y, m - 1, d);
      if (dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d) {
        emit('update:modelValue', `${yy}-${mm}-${dd}`);
        return;
      }
    }
  }
  emit('update:modelValue', '');
}
</script>

<style scoped>
.date-field { position: relative; display: block; min-width: 0; }
/* z-index: поле даты (position: relative — для системного значка) иначе рисуется поверх нашего значка */
.df-icon { position: absolute; z-index: 1; left: 13px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.df-input {
  width: 100%; height: calc(36px + 10 * var(--tall));
  padding: 0 12px 0 40px;
  border: 1px solid var(--line-strong);
  border-radius: 11px;
  background: var(--card);
  color: var(--ink);
  font-size: calc(15px + 1 * var(--tall)); font-weight: 600; font-family: inherit;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
  min-width: 0;
}
.df-input:focus { border-color: var(--green-2); box-shadow: 0 0 0 3px rgba(109, 190, 69, 0.18); }
.df-input::placeholder { color: #A7B3C3; font-weight: 500; }
input[type="date"].df-input { color-scheme: light; position: relative; }
/* Значок календаря — один, наш, слева (02.12.2026: в Chrome / Edge справа был ещё системный —
   «иконки продублировались», и он наезжал на год). Системный прозрачный и лежит поверх нашего:
   нажатие на значок по-прежнему открывает календарь, а цифры даты вводятся как раньше. */
input[type="date"].df-input::-webkit-calendar-picker-indicator {
  position: absolute; left: 0; top: 0; width: 40px; height: 100%;
  margin: 0; padding: 0; opacity: 0; cursor: pointer;
}
.dob-input-mobile { display: none; }
.dob-input-desktop { display: block; }
@media (max-width: 720px) {
  .dob-input-desktop { display: none; }
  .dob-input-mobile { display: block; }
}
/* телефон: дата стоит в строке рядом с другим полем (02.12.2026) — «ДД.ММ.ГГГГ» в ~118 px */
@media (max-width: 480px) {
  .df-icon { left: 9px; width: 16px; height: 16px; }
  .df-input { padding: 0 6px 0 31px; font-size: 14px; }
  .df-input::placeholder { font-size: 13px; }
}
</style>
