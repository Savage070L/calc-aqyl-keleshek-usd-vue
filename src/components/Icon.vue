<template>
  <!-- Набор линейных значков интерфейса (24×24, цвет — currentColor).
       Нарисованы здесь же, без внешних библиотек: ядро и сайт не тянут зависимостей. -->
  <svg
    class="ico"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    :stroke-width="stroke"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-if="name === 'cap'">
      <path d="M2 9.5 12 4.5l10 5-10 5-10-5z" />
      <path d="M6 11.5v4.5c0 1.6 2.7 3.2 6 3.2s6-1.6 6-3.2v-4.5" />
      <path d="M22 9.5v5.5" />
    </template>
    <template v-else-if="name === 'shield'">
      <path d="M12 3l8 3v6c0 4.6-3.4 8.3-8 9-4.6-.7-8-4.4-8-9V6l8-3z" />
      <path d="M8.6 12.2l2.4 2.4 4.4-4.6" />
    </template>
    <template v-else-if="name === 'sliders'">
      <path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
      <circle cx="15" cy="6" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="17" cy="18" r="2" />
    </template>
    <template v-else-if="name === 'info'">
      <circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.6v.4" />
    </template>
    <template v-else-if="name === 'printer'">
      <path d="M7 8V3.5h10V8" />
      <path d="M6.5 17.5H4.5a1.5 1.5 0 0 1-1.5-1.5v-5.5A2.5 2.5 0 0 1 5.5 8h13a2.5 2.5 0 0 1 2.5 2.5V16a1.5 1.5 0 0 1-1.5 1.5h-2" />
      <path d="M7 14h10v6.5H7z" />
    </template>
    <template v-else-if="name === 'download'">
      <path d="M12 3.5v11.5M7 10.5l5 5 5-5M4.5 20.5h15" />
    </template>
    <template v-else-if="name === 'grid'">
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </template>
    <template v-else-if="name === 'layers'">
      <path d="M12 3.5l8.5 4.5L12 12.5 3.5 8 12 3.5z" /><path d="M3.5 12.5L12 17l8.5-4.5" /><path d="M3.5 16.5L12 21l8.5-4.5" />
    </template>
    <template v-else-if="name === 'bars'">
      <path d="M4 20.5h16" /><path d="M6.5 17v-5M11 17V7M15.5 17v-8M20 17V4.5" />
    </template>
    <template v-else-if="name === 'coins'">
      <ellipse cx="12" cy="6.5" rx="7.5" ry="3" /><path d="M4.5 6.5v5c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-5" />
      <path d="M4.5 11.5v5c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-5" />
    </template>
    <template v-else-if="name === 'calendar'">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" />
    </template>
    <template v-else-if="name === 'file'">
      <path d="M6.5 3h8l4 4v13.5a.5.5 0 0 1-.5.5H6.5a.5.5 0 0 1-.5-.5V3.5a.5.5 0 0 1 .5-.5z" /><path d="M14.5 3v4h4M9 12h6M9 16h6" />
    </template>
    <template v-else-if="name === 'hourglass'">
      <path d="M7 3h10M7 21h10" /><path d="M8 3v2.5c0 2.2 4 4.2 4 6.5s-4 4.3-4 6.5V21" /><path d="M16 3v2.5c0 2.2-4 4.2-4 6.5s4 4.3 4 6.5V21" />
    </template>
    <template v-else-if="name === 'percent'">
      <circle cx="7.5" cy="7.5" r="2.5" /><circle cx="16.5" cy="16.5" r="2.5" /><path d="M18.5 5.5l-13 13" />
    </template>
    <template v-else-if="name === 'user'">
      <circle cx="12" cy="8" r="3.8" /><path d="M4.5 20.5c.6-3.8 3.7-6.3 7.5-6.3s6.9 2.5 7.5 6.3" />
    </template>
    <template v-else-if="name === 'child'">
      <circle cx="12" cy="5" r="2.3" /><path d="M7 10.2l5-1.7 5 1.7M12 8.5v6.5M9 21l3-6 3 6" />
    </template>
    <template v-else-if="name === 'heart'">
      <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z" />
    </template>
    <template v-else-if="name === 'wheelchair'">
      <circle cx="11" cy="4.2" r="1.7" /><path d="M11 7.5v6h5.5l2.5 5.5" /><path d="M8.2 10.6a5.6 5.6 0 1 0 7.6 7.4" />
    </template>
    <template v-else-if="name === 'gift'">
      <rect x="4" y="10" width="16" height="10.5" rx="1.5" /><path d="M3 7h18v3H3zM12 7v13.5" />
      <path d="M12 7c-1.2-2.6-4.8-3.4-4.8-1.2 0 1.2 2.4 1.2 4.8 1.2zM12 7c1.2-2.6 4.8-3.4 4.8-1.2 0 1.2-2.4 1.2-4.8 1.2z" />
    </template>
    <template v-else-if="name === 'sigma'">
      <path d="M17.5 5H6.5l6 7-6 7h11" />
    </template>
    <template v-else-if="name === 'check'">
      <path d="M6.5 12.5l3.5 3.5 7.5-8" />
    </template>
    <template v-else-if="name === 'male'">
      <circle cx="10" cy="14" r="5" /><path d="M13.6 10.4L19.5 4.5M14.5 4.5h5v5" />
    </template>
    <template v-else-if="name === 'female'">
      <circle cx="12" cy="9" r="5" /><path d="M12 14v7M9 18h6" />
    </template>
    <!-- знаки действий в расчёте (× − + =): симметричны относительно центра 12,12 — стоят ровно посередине -->
    <template v-else-if="name === 'op-plus'">
      <path d="M12 5v14M5 12h14" />
    </template>
    <template v-else-if="name === 'op-minus'">
      <path d="M5 12h14" />
    </template>
    <template v-else-if="name === 'op-times'">
      <path d="M7 7l10 10M17 7L7 17" />
    </template>
    <!-- стрелка вниз «части дают сумму» (телефон, вместо фигурной скобки). 02.12.2026: двойную «⇓»
         заказчик попросил «сделать по-другому» — обычная стрелка, той же толщины, что «+» между частями -->
    <template v-else-if="name === 'op-down'"><path d="M12 4.5v14.5M5.5 12.5 12 19l6.5-6.5" /></template>
    <template v-else-if="name === 'op-equals'">
      <path d="M5.5 9h13M5.5 15h13" />
    </template>
    <template v-else-if="name === 'chevron'">
      <path d="M6 9.5l6 6 6-6" />
    </template>
    <template v-else-if="name === 'refresh'">
      <path d="M20 11.5A8 8 0 0 0 6 6.6L4 8.5M4 4v4.5h4.5M4 12.5a8 8 0 0 0 14 4.9l2-1.9M20 20v-4.5h-4.5" />
    </template>
    <template v-else-if="name === 'close'">
      <path d="M6 6l12 12M18 6L6 18" />
    </template>
    <template v-else-if="name === 'wallet'">
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3" /><rect x="4" y="8" width="16.5" height="11.5" rx="2.5" /><path d="M16 13.8h1.5" />
    </template>
    <!-- дом — «улучшение жилищных условий» (условие гранта, 03.12.2026) -->
    <template v-else-if="name === 'home'"><path d="M4 11.5 12 5l8 6.5" /><path d="M6.5 10v9.5h11V10" /><path d="M10 19.5v-5h4v5" /></template>
    <template v-else-if="name === 'pin'"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.4" /></template>
    <template v-else-if="name === 'phone'"><path d="M6.6 3.5h2.6l1.4 4.2-1.9 1.3a12 12 0 0 0 6.3 6.3l1.3-1.9 4.2 1.4v2.6a2.1 2.1 0 0 1-2.1 2.1A15.9 15.9 0 0 1 4.5 5.6a2.1 2.1 0 0 1 2.1-2.1z" /></template>
    <template v-else-if="name === 'search'"><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></template>
    <template v-else-if="name === 'globe'">
      <circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17" /><path d="M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5s1.2-6.1 3.5-8.5z" />
    </template>
    <template v-else-if="name === 'bolt'">
      <path d="M13 3 5.5 13.5H12L11 21l7.5-10.5H12L13 3z" />
    </template>
    <template v-else-if="name === 'bank'">
      <path d="M3.5 9.2 12 4.5l8.5 4.7" /><path d="M5.5 10.5v6.5M10 10.5v6.5M14 10.5v6.5M18.5 10.5v6.5" /><path d="M3.5 19.5h17" />
    </template>
    <template v-else-if="name === 'briefcase'">
      <rect x="3.5" y="7.5" width="17" height="12" rx="2.5" /><path d="M9 7.5V6a1.8 1.8 0 0 1 1.8-1.8h2.4A1.8 1.8 0 0 1 15 6v1.5" /><path d="M3.5 12.5h17" /><path d="M11 12.5h2" />
    </template>
    <template v-else-if="name === 'award'">
      <circle cx="12" cy="9" r="5.5" /><path d="M8.7 13.5 7.6 21l4.4-2.4 4.4 2.4-1.1-7.5" />
    </template>
    <!-- мишень со стрелкой — «Главная цель программы» (КП, 03.12.2026) -->
    <template v-else-if="name === 'target'">
      <circle cx="11" cy="13" r="8" /><circle cx="11" cy="13" r="4.2" /><path d="M11 13l8.5-8.5" /><path d="M16.2 4.5h3.3v3.3" />
    </template>
    <!-- второй лист КП (04.12.2026): часы, открытая книга -->
    <template v-else-if="name === 'clock'"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></template>
    <template v-else-if="name === 'book-open'">
      <path d="M3.5 6.2c2.9-1 5.7-.9 8.5.9 2.8-1.8 5.6-1.9 8.5-.9v12.3c-2.9-1-5.7-.9-8.5.9-2.8-1.8-5.6-1.9-8.5-.9z" /><path d="M12 7.1v12.3" />
    </template>
    <!-- третий лист КП (04.12.2026): WhatsApp (пузырь с трубкой), ссылка, почта, колледж -->
    <template v-else-if="name === 'whatsapp'">
      <path d="M12 3.6a8.4 8.4 0 0 0-7.2 12.7L3.6 20.4l4.2-1.1A8.4 8.4 0 1 0 12 3.6z" />
      <path d="M9.3 7.9c.3 0 .5.1.6.4l.7 1.6c.1.3 0 .6-.2.8l-.5.5c.6 1.2 1.6 2.2 2.8 2.8l.5-.5c.2-.2.5-.3.8-.2l1.6.7c.3.1.4.3.4.6v.6c0 .9-.8 1.6-1.7 1.5-3.4-.4-6-3-6.4-6.4-.1-.9.6-1.7 1.5-1.7z" fill="currentColor" stroke="none" />
    </template>
    <template v-else-if="name === 'link'">
      <path d="M10.2 13.8a3.8 3.8 0 0 0 5.4 0l3-3a3.8 3.8 0 0 0-5.4-5.4l-1.1 1.1" /><path d="M13.8 10.2a3.8 3.8 0 0 0-5.4 0l-3 3a3.8 3.8 0 0 0 5.4 5.4l1.1-1.1" />
    </template>
    <template v-else-if="name === 'mail'"><rect x="3.5" y="5.5" width="17" height="13" rx="2.2" /><path d="m4.5 7.5 7.5 5.5 7.5-5.5" /></template>
    <template v-else-if="name === 'school'">
      <path d="M3.5 20.5h17" /><path d="M5 20.5v-9h14v9" /><path d="M3.5 11.5 12 6.2l8.5 5.3" /><path d="M12 6.2V3.5h3" /><path d="M8.2 14.5v3M12 14.5v3M15.8 14.5v3" />
    </template>
    <!-- люди — «Участники» (второй лист КП) -->
    <template v-else-if="name === 'users'">
      <circle cx="9" cy="8.5" r="3.2" /><path d="M3.5 19.5c.5-3.3 2.7-5.4 5.5-5.4s5 2.1 5.5 5.4" />
      <circle cx="17" cy="9.6" r="2.6" /><path d="M15.6 14c2.6.1 4.5 2 5 4.8" />
    </template>
    <!-- приложение к КП (перечни вузов и колледжей, 04.12.2026): залитая метка города; тот же путь — в pdfAppendix.js -->
    <template v-else-if="name === 'pin-fill'">
      <path d="M12 22.5s-7.5-6.4-7.5-12.6a7.5 7.5 0 0 1 15 0c0 6.2-7.5 12.6-7.5 12.6z" fill="currentColor" stroke="none" />
      <circle cx="12" cy="9.9" r="2.9" fill="#FFFFFF" stroke="none" />
    </template>
  </svg>
</template>

<script setup>
defineProps({
  name: { type: String, required: true },
  size: { type: [Number, String], default: 20 },
  stroke: { type: [Number, String], default: 1.8 },
});
</script>

<style scoped>
.ico { display: inline-block; flex-shrink: 0; vertical-align: middle; }
</style>
