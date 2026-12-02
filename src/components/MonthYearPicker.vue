<template>
  <div ref="root" class="myp" :class="{ open }" @focusout="onFocusOut">
    <button :id="id" ref="trigger" type="button" class="myp-trigger" :class="{ ph: !hasValue }"
            aria-haspopup="dialog" :aria-expanded="open ? 'true' : 'false'"
            :aria-label="hasValue ? `${ariaLabel}: ${valueText}` : ariaLabel"
            @click="toggle" @keydown.down.prevent="openPicker">
      <Icon name="calendar" :size="18" class="myp-ico" />
      <span class="myp-value">{{ hasValue ? valueText : placeholder }}</span>
      <Icon name="chevron" :size="18" class="myp-chev" />
    </button>

    <div v-if="open" class="myp-pop" role="dialog" :aria-label="dialogLabel" @keydown.esc.stop.prevent="close(true)">
      <div class="myp-head">
        <button type="button" class="myp-nav" :disabled="viewYear <= minYear" :aria-label="prevLabel" @click="shiftYear(-1)">
          <Icon name="chevron" :size="18" class="to-left" />
        </button>
        <div class="myp-year" aria-live="polite">
          <span class="myp-y">{{ viewYear }}</span>
          <span v-if="noteText" class="myp-note">{{ noteText }}</span>
        </div>
        <button type="button" class="myp-nav" :disabled="viewYear >= maxYear" :aria-label="nextLabel" @click="shiftYear(1)">
          <Icon name="chevron" :size="18" class="to-right" />
        </button>
      </div>
      <div ref="grid" class="myp-grid" @keydown="onGridKey">
        <button v-for="(short, i) in monthsShort" :key="i" type="button" class="myp-m"
                :class="{ on: isSelected(i + 1) }" :disabled="!isValid(viewYear, i + 1)"
                :aria-pressed="isSelected(i + 1) ? 'true' : 'false'"
                :aria-label="`${monthsFull[i]} ${viewYear}`"
                @click="pick(i + 1)">{{ short }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * Месяц и год одним полем: поле-кнопка, по нажатию — сетка из 12 месяцев
 * с переключением года. Недопустимые месяцы неактивны (решает isValid).
 * Клавиатура: ↓ на поле — открыть; ←/→/↑/↓ — по месяцам;
 * PageUp/PageDown — год; Enter — выбрать; Esc — закрыть.
 */
import { ref, computed, nextTick, watch, onBeforeUnmount } from 'vue';
import Icon from './Icon.vue';

const props = defineProps({
  id: { type: String, required: true },
  year: { type: Number, default: null },
  month: { type: Number, default: null },
  minYear: { type: Number, required: true },
  maxYear: { type: Number, required: true },
  isValid: { type: Function, default: () => true },
  defaultYear: { type: Number, default: null },   // на каком году открыть пустое поле
  monthsFull: { type: Array, required: true },
  monthsShort: { type: Array, required: true },
  yearNote: { type: Function, default: null },    // подпись под годом
  placeholder: { type: String, default: '' },
  ariaLabel: { type: String, default: '' },
  dialogLabel: { type: String, default: '' },
  prevLabel: { type: String, default: '' },
  nextLabel: { type: String, default: '' },
});
const emit = defineEmits(['update:year', 'update:month']);

const root = ref(null);
const trigger = ref(null);
const grid = ref(null);
const open = ref(false);
const viewYear = ref(props.minYear);

const hasValue = computed(() => !!props.year && !!props.month);
const valueText = computed(() => (hasValue.value ? `${props.monthsFull[props.month - 1]} ${props.year}` : ''));
const noteText = computed(() => (props.yearNote ? props.yearNote(viewYear.value) : ''));

const clamp = (y) => Math.min(props.maxYear, Math.max(props.minYear, y));
const monthButtons = () => [...(grid.value?.querySelectorAll('.myp-m') || [])];

function focusMonth() {
  const list = monthButtons();
  (list.find((b) => b.classList.contains('on')) || list.find((b) => !b.disabled))?.focus();
}
function openPicker() {
  viewYear.value = clamp(props.year || props.defaultYear || props.minYear);
  open.value = true;
  nextTick(focusMonth);
}
function close(returnFocus = false) {
  open.value = false;
  if (returnFocus) trigger.value?.focus();
}
function toggle() {
  if (open.value) close();
  else openPicker();
}
function shiftYear(delta) { viewYear.value = clamp(viewYear.value + delta); }
function isSelected(m) { return props.year === viewYear.value && props.month === m; }
function pick(m) {
  emit('update:year', viewYear.value);
  emit('update:month', m);
  close(true);
}

function onGridKey(e) {
  const list = monthButtons();
  const i = list.indexOf(document.activeElement);
  const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 }[e.key];
  if (step && i >= 0) {
    e.preventDefault();
    for (let j = i + step; j >= 0 && j < list.length; j += step) {
      if (!list[j].disabled) { list[j].focus(); break; }
    }
  } else if (e.key === 'PageUp' || e.key === 'PageDown') {
    e.preventDefault();
    shiftYear(e.key === 'PageUp' ? -1 : 1);
    nextTick(focusMonth);
  }
}

// Закрыть при клике/тапе вне поля и когда фокус ушёл на другой элемент страницы.
function onOutside(e) { if (root.value && !root.value.contains(e.target)) close(); }
function onFocusOut(e) {
  if (open.value && e.relatedTarget && root.value && !root.value.contains(e.relatedTarget)) close();
}
watch(open, (v) => {
  if (v) document.addEventListener('pointerdown', onOutside);
  else document.removeEventListener('pointerdown', onOutside);
});
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutside));
</script>

<style scoped>
.myp { position: relative; min-width: 0; }

.myp-trigger {
  position: relative;
  width: 100%; height: calc(36px + 10 * var(--tall));
  display: flex; align-items: center; gap: 10px;
  padding: 0 38px 0 12px;
  border: 1px solid var(--line-strong); border-radius: 11px;
  background: var(--card); color: var(--ink);
  font: inherit; font-size: calc(15px + 1 * var(--tall)); font-weight: 600; text-align: left;
  cursor: pointer; outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.myp-trigger:focus-visible, .myp.open .myp-trigger {
  border-color: var(--green-2); box-shadow: 0 0 0 3px rgba(109, 190, 69, 0.18);
}
.myp-trigger.ph .myp-value { color: #8E9BB0; font-weight: 500; }
.myp-ico { flex-shrink: 0; color: var(--muted); }
.myp-value { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.myp-chev {
  position: absolute; right: 12px; top: 50%;
  transform: translateY(-50%); color: var(--ink-2);
  transition: transform 0.2s ease; pointer-events: none;
}
.myp.open .myp-chev { transform: translateY(-50%) rotate(180deg); }

.myp-pop {
  position: absolute; z-index: 40; top: calc(100% + 6px); left: 0;
  width: 100%; min-width: 280px; max-width: 380px;
  padding: 12px;
  border: 1px solid var(--line); border-radius: 14px;
  background: var(--card);
  box-shadow: 0 14px 34px rgba(20, 50, 90, 0.16);
}
.myp-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.myp-nav {
  display: inline-flex; align-items: center; justify-content: center;
  width: 36px; height: 36px; flex-shrink: 0;
  border: 1px solid var(--line); border-radius: 10px;
  background: var(--card-soft); color: var(--ink-2);
  cursor: pointer;
}
.myp-nav:hover:not(:disabled) { background: var(--green-soft); color: var(--green); border-color: transparent; }
.myp-nav:focus-visible { outline: 2px solid var(--green-2); outline-offset: 1px; }
.myp-nav:disabled { opacity: 0.35; cursor: default; }
.to-left { transform: rotate(90deg); }
.to-right { transform: rotate(-90deg); }
.myp-year { display: flex; flex-direction: column; align-items: center; line-height: 1.2; text-align: center; min-width: 0; }
.myp-y { font-size: 18px; font-weight: 800; color: var(--ink); font-variant-numeric: tabular-nums; }
.myp-note { font-size: 12.5px; font-weight: 500; color: var(--muted); }

.myp-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.myp-m {
  height: 40px;
  border: 1px solid transparent; border-radius: 10px;
  background: var(--card-soft); color: var(--ink);
  font: inherit; font-size: 14px; font-weight: 700;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}
.myp-m:hover:not(:disabled) { background: var(--green-soft); color: var(--green); }
.myp-m:focus-visible { outline: 2px solid var(--green-2); outline-offset: 1px; }
.myp-m.on { background: linear-gradient(135deg, var(--green), var(--green-2)); color: #FFFFFF; }
.myp-m:disabled { background: transparent; color: #C3CCD8; cursor: default; }
</style>
