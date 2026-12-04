<template>
  <!-- ══ Коммерческое предложение — первые страницы PDF и печати; на экране скрыто ══
       Тексты — лист «Информация» книги актуариев (просьба заказчика 30.11.2026).
       Первый лист — по макету пользователя (03.12.2026): шапка с фото школьников, факты, сумма и цель,
       «Как формируется сумма?», преимущества, о компании. Логотипы, волна, шрифт Neo Sans Pro и палитра —
       из генератора КП «Пенсионный аннуитет» (savage070l.github.io/kp-annuity).
       Суммы, ставки и срок — из расчёта; тенге / доллары — как на экране (useMoney).
       ⚠️ Картинки — только <img> в естественных пропорциях (без object-fit и фонов):
          так их одинаково рисуют и печать, и html2canvas («Скачать PDF» на странице КП). -->
  <section ref="root" class="kp" :class="{ 'kp--preview': preview }" :lang="locale"
           :style="preview ? { minHeight: `${(previewPages - 1) * STEP + SHEET.H}px` } : null">
    <!-- предпросмотр: листы-подложки под блоками (раскладка — layoutPages, тем же правилом, что PDF) и номера -->
    <template v-if="preview">
      <div v-for="i in previewPages" :key="i" class="kp-sheetbg" :style="{ top: `${(i - 1) * STEP}px` }">
        <span class="kp-pno">{{ pageLabel(i - 1) }}</span>
      </div>
    </template>
    <!-- ══ Лист 1 — по макету пользователя (03.12.2026: «давай примерно вот так переделаем наше КП»,
         фото «Школьники у современного здания»): шапка с фото, факты расчёта, сумма и цель программы,
         как формируется сумма, ключевые преимущества, о компании. ══ -->
    <!-- Конструктор КП (04.12.2026): каждый блок — v-if по kpInfo.blocks (галочки «Состав КП» на странице КП).
         Блоки идут подряд и сами перетекают по страницам (пользователь: «убираю, добавляю блоки — чтобы к странице
         адаптировалось»): не помещается на лист — целиком на следующий (.kp-avoid; в PDF — paginate, в печати —
         break-inside, в предпросмотре — layoutPages). Группы .kp-page — только порядок, разрывов листа нет. -->
    <div v-if="sheetsOn[0]" class="kp-page kp-first">

    <!-- 1. Шапка. Фото само уходит в белый слева и сверху (tools/kp-images.py) — без масок и object-fit;
         волна и шапочка выпускника — картинками поверх фото. -->
    <!-- обложка и полоса фактов — одним блоком: полоса заходит на низ обложки -->
    <div v-if="b.cover" class="kp-cover kp-avoid">
    <header class="kp-head">
      <img class="kp-head__photo" :src="photoKids" alt="" width="701" height="413">
      <img class="kp-head__swoosh" :src="swoosh" alt="" width="540" height="108">
      <img class="kp-head__cap" :src="capBadge" alt="" width="86" height="61">
      <div class="kp-head__top">
        <img class="kp-head__logo" :src="slDark" alt="Standard Life">
        <p class="kp-head__crumb">
          <b>{{ t('kp.docTitle') }}</b>
          <span>{{ t('kp.calcFrom', { date: formatDate(result.calcDate) }) }}</span>
          <span v-if="client" class="kp-head__client">{{ t('kp.clientLabel') }}: {{ client }}</span>
        </p>
      </div>
      <div class="kp-head__body">
        <p class="kp-badge">{{ t('kp.coverBadge') }}</p>
        <h1 class="kp-h1">{{ t('productSubtitle') }} <em>{{ cfg.productTitle }}</em></h1>
        <!-- обращение к клиенту (04.12.2026): вместо общего вступления; галочка «Обращение к клиенту» снята — вступление -->
        <p v-if="b.greet" class="kp-head__lead kp-head__greet"><b v-if="greet.head">{{ greet.head }}</b>{{ greet.head && greet.body ? ' ' : '' }}{{ greet.body }}</p>
        <p v-else class="kp-head__lead">{{ t('kp.coverLead') }}</p>
      </div>
    </header>

    <!-- 2. Факты расчёта: доход, премия государства (одна цифра по расчёту: 5 % или 7 %*),
         стартовый капитал (если ребёнок в нём участвует; сироте — 120 МРП), срок -->
    <div class="kp-facts">
      <div class="kp-fact"><Icon name="coins" :size="34" :stroke="1.7" /><p>{{ t('kp.factIncome') }}<b>{{ t('kp.factIncomeVal', { rate: pct(result.interestRate) }) }}</b></p></div>
      <div class="kp-fact"><Icon name="bank" :size="34" :stroke="1.7" /><p>{{ t('kp.factState') }}<b>{{ statePct }}</b></p></div>
      <div v-if="hasSok" class="kp-fact"><Icon name="layers" :size="34" :stroke="1.7" /><p>{{ t('kp.factSok') }}<b>{{ t('kp.sokValue', { mrp: sokMrpOwn }) }}</b></p></div>
      <div class="kp-fact"><Icon name="calendar" :size="34" :stroke="1.7" /><p>{{ t('kp.factTermLabel') }}<b>{{ term }}</b></p></div>
    </div>
    </div>

    <!-- обращение без обложки — отдельной строкой в начале листа -->
    <p v-if="b.greet && !b.cover" class="kp-greet kp-avoid"><b v-if="greet.head">{{ greet.head }}</b>{{ greet.head && greet.body ? ' ' : '' }}{{ greet.body }}</p>

    <!-- 3. Сумма на образование (тёмная карточка с волной) и главная цель программы (светлая, с книгами) -->
    <div v-if="b.sum" class="kp-duo kp-avoid">
      <section class="kp-sum">
        <img class="kp-sum__wave" :src="wave" alt="" width="560" height="124">
        <p class="kp-sum__label"><Icon name="cap" :size="26" :stroke="1.9" />{{ t('results.totalPayout') }}</p>
        <p class="kp-sum__amount"><span v-if="payout.pre" class="cur cur--pre">{{ payout.pre }}</span>{{ payout.num }}<span v-if="payout.post" class="cur">{{ payout.post }}</span></p>
        <p v-if="payoutAlt" class="kp-sum__alt">{{ payoutAlt }}</p>
        <p class="kp-sum__sub">{{ t('kp.outcomeSub', { date: formatDate(result.contractEnd) }) }}</p>
        <div class="kp-sum__facts">
          <div><b>{{ single ? money(result.premium) : money(result.annualPremium) }}</b><span>{{ single ? t('kp.factSingle') : t('kp.factAnnual') }}</span></div>
          <div><b>{{ term }}</b><span>{{ t('kp.factTerm') }}</span></div>
        </div>
      </section>
      <section class="kp-goal">
        <img class="kp-goal__img" :src="photoBooks" alt="" width="215" height="200">
        <h2 class="kp-goal__title"><Icon name="target" :size="30" :stroke="1.9" />{{ t('kp.goalTitle') }}</h2>
        <p class="kp-goal__text">{{ t('kp.goalText') }}</p>
      </section>
    </div>

    <!-- 4. Как формируется сумма — цифрами этого расчёта: те же части, что «Из чего складывается сумма»
         в калькуляторе (взносы G22 + государство G23 + доход G24 = сумма на образование G20) -->
    <section v-if="b.how" class="kp-how kp-avoid">
      <h2 class="kp-sec">{{ t('kp.howTitle') }}</h2>
      <div class="kp-how__row">
        <div class="kp-how__box">
          <Icon name="wallet" :size="26" :stroke="1.8" />
          <b>{{ single ? t('kp.howPremSingle') : t('kp.howPrem') }}</b>
          <strong>{{ money(result.totalPremiums) }}</strong>
          <span>{{ premNote }}</span>
        </div>
        <span class="kp-how__op">+</span>
        <div class="kp-how__box">
          <Icon name="bank" :size="26" :stroke="1.8" />
          <b>{{ t('kp.howState') }}</b>
          <strong>{{ money(result.stateContribution) }}</strong>
          <span>{{ stateNote }}</span>
        </div>
        <span class="kp-how__op">+</span>
        <div class="kp-how__box">
          <Icon name="bars" :size="26" :stroke="1.8" />
          <b>{{ t('kp.howIncome') }}</b>
          <strong>{{ money(result.companyContribution) }}</strong>
          <span>{{ t('kp.howIncomeNote', { rate: pct(result.interestRate) }) }}</span>
        </div>
        <span class="kp-how__op">=</span>
        <div class="kp-how__box kp-how__box--total">
          <Icon name="cap" :size="26" :stroke="1.8" />
          <b>{{ t('kp.howTotal') }}</b>
          <strong>{{ money(result.totalPayout) }}</strong>
        </div>
      </div>
      <p v-if="hasBenefit" class="kp-footnote">{{ t('kp.footnote', { rate: pct(result.stateBonusRate) }) }}</p>
    </section>

    <!-- 5. Ключевые преимущества -->
    <section v-if="b.keys" class="kp-keys kp-avoid">
      <h2 class="kp-sec">{{ t('kp.keysTitle') }}</h2>
      <div class="kp-keys__row">
        <p><Icon name="shield" :size="34" :stroke="1.7" />{{ t('kp.key1') }}</p>
        <p><Icon name="target" :size="34" :stroke="1.7" />{{ t('kp.key2', { rate: statePct }) }}</p>
        <p><Icon name="layers" :size="34" :stroke="1.7" />{{ t('kp.key3', { rate: pct(result.interestRate) }) }}</p>
        <p><Icon name="coins" :size="34" :stroke="1.7" />{{ t('kp.key4') }}</p>
      </div>
    </section>
    <p v-if="hasBenefit && !b.how && (b.cover || b.keys)" class="kp-footnote kp-avoid">{{ t('kp.footnote', { rate: pct(result.stateBonusRate) }) }}</p>

    <!-- 6. О компании: слева — карточка: текст слева, здание офиса с логотипом справа (04.12.2026, пользователь:
         «текст сверху фото — давай лучше писать слева»); справа — лицензия, рейтинг Fitch, перестраховщик, опыт,
         надёжность (тексты прежнего КП) с логотипами АРРФР, Fitch, Hannover Re и ФГСВ, как раньше («верни к ним фото») -->
    <section v-if="b.about" class="kp-about kp-avoid">
      <div class="kp-about__main">
        <img class="kp-about__img" :src="photoOffice" alt="" width="196" height="300">
        <p class="kp-about__label">{{ t('kp.aboutLabel') }}</p>
        <h2 class="kp-about__title">{{ t('kp.company') }}</h2>
        <p class="kp-about__text">{{ t('kp.aboutText') }}</p>
      </div>
      <ul class="kp-about__facts">
        <li v-for="f in ABOUT" :key="f.key">
          <span class="kp-about__mark">
            <img v-if="f.logo" :src="f.logo" :alt="f.alt" :style="{ height: `${f.h}px` }">
            <Icon v-else :name="f.icon" :size="24" :stroke="1.8" />
          </span>
          <p class="kp-about__fact"><b>{{ t(`kp.${f.key}Title`) }}</b> {{ t(`kp.${f.key}`) }}</p>
        </li>
      </ul>
    </section>
    </div>

    <!-- ══ Лист 2 — по второму макету пользователя (04.12.2026: «теперь ту часть переделай вот так»):
         шапка с шапочкой и книгами, факты программы, о программе и миссия, страховая защита,
         страховая сумма и когда выплачивается, как получить выплату. Со всеми блоками — второй лист. ══ -->
    <div v-if="sheetsOn[1]" class="kp-page kp-rest">
    <!-- 7. Шапка листа: та же верхняя строка; зелёная плашка, название; справа — шапочка, книги и диплом -->
    <div v-if="b.p2head" class="kp-cover2 kp-avoid">
    <header class="kp-head2">
      <img class="kp-head2__photo" :src="photoBooks2" alt="" width="600" height="300">
      <img class="kp-head2__swoosh" :src="swoosh" alt="" width="470" height="94">
      <!-- «Коммерческое предложение, расчёт от …» — только на первом листе (04.12.2026, пользователь: «тут убери»);
           страхователь, если указан, — остаётся -->
      <div class="kp-head__top">
        <img class="kp-head__logo" :src="slDark" alt="Standard Life">
        <p v-if="client" class="kp-head__crumb"><span class="kp-head__client">{{ t('kp.clientLabel') }}: {{ client }}</span></p>
      </div>
      <div class="kp-head2__body">
        <p class="kp-badge kp-badge--green">{{ t('kp.p2Badge') }}</p>
        <h2 class="kp-h1 kp-h1--p2">{{ t('kp.p2Title') }} <em>{{ cfg.productTitle }}<i class="kp-h1__line"></i></em></h2>
        <p class="kp-head__lead kp-head2__lead">{{ t('kp.p2Lead') }}</p>
      </div>
    </header>

    <!-- 8. Факты программы: участники, доход, премия государства, стартовый капитал (сумма МРП года) -->
    <div class="kp-facts2">
      <div class="kp-fact2"><span class="kp-fact2__ic"><Icon name="users" :size="26" :stroke="1.8" /></span><p><b>{{ t('kp.f2Kids') }}</b>{{ t('kp.f2KidsVal', { range: ageRange }) }}</p></div>
      <div class="kp-fact2"><span class="kp-fact2__ic"><Icon name="percent" :size="26" :stroke="1.8" /></span><p><b>{{ t('kp.factIncome') }}</b><strong>{{ t('kp.factIncomeVal', { rate: pct(result.interestRate) }) }}</strong>{{ t('kp.f2IncomeNote') }}</p></div>
      <div class="kp-fact2"><span class="kp-fact2__ic"><Icon name="bank" :size="26" :stroke="1.8" /></span><p><b>{{ t('kp.factState') }}</b><strong>{{ statePct }}</strong>{{ t('kp.f2StateNote') }}</p></div>
      <div class="kp-fact2"><span class="kp-fact2__ic"><Icon name="layers" :size="26" :stroke="1.8" /></span><p><b>{{ t('kp.factSok') }}</b><strong>{{ t('kp.sokValue', { mrp: sokMrpOwn }) }}</strong>{{ t('kp.f2SokNote', sokVars) }}</p></div>
    </div>
    </div>

    <!-- 9. О программе (кампус университета) и миссия компании -->
    <div v-if="b.mission" class="kp-prog kp-avoid">
      <section class="kp-prog__about">
        <img class="kp-prog__img" :src="photoCampus" alt="" width="385" height="180">
        <div class="kp-prog__box">
          <h2 class="kp-prog__title"><Icon name="book-open" :size="28" :stroke="1.8" />{{ t('kp.programEyebrow') }}</h2>
          <p>{{ t('kp.allows') }}</p>
        </div>
      </section>
      <figure class="kp-mission">
        <span class="kp-mission__q" aria-hidden="true">“</span>
        <blockquote>{{ t('kp.mission') }}</blockquote>
        <figcaption>— {{ t('kp.company') }}</figcaption>
      </figure>
    </div>

    <!-- 10. Страховая защита: дожитие, инвалидность, смерть; полис действует везде и всегда -->
    <section v-if="b.protect" class="kp-protect kp-avoid">
      <h2 class="kp-sec kp-sec--line">{{ t('kp.coverEyebrow') }}</h2>
      <p class="kp-intro">{{ t('kp.coverIntro') }}</p>
      <div class="kp-risks">
        <article v-for="c in COVER" :key="c.n" class="kp-risk" :class="`kp-risk--${c.tone}`">
          <span class="kp-risk__ic"><Icon :name="c.icon" :size="28" :stroke="1.8" /></span>
          <div><b>{{ t(`kp.${c.key}Title`) }}</b><span>{{ t(`kp.${c.key}`) }}</span></div>
        </article>
      </div>
      <p class="kp-world"><Icon name="clock" :size="20" :stroke="1.9" />{{ t('kp.worldwide') }}</p>
    </section>

    <!-- 11. Страховая сумма простыми словами (03.12.2026, заказчик: «легко и доступно, без методологии»):
         взносы + доход = страховая сумма — цифрами расчёта; когда выплачивается -->
    <section v-if="b.sa" class="kp-sa2 kp-avoid">
      <h2 class="kp-sec kp-sec--line">{{ t('kp.saEyebrow') }}</h2>
      <p class="kp-intro">{{ t('kp.saText') }}</p>
      <div v-if="saIncome > 0" class="kp-sa2__row">
        <div class="kp-sa2__part kp-sa2__part--prem">
          <Icon name="coins" :size="36" :stroke="1.7" />
          <div><span>{{ t('kp.saPrem') }}</span><b>{{ money(result.totalPremiums) }}</b></div>
        </div>
        <span class="kp-sa2__op">+</span>
        <div class="kp-sa2__part kp-sa2__part--income">
          <Icon name="bars" :size="36" :stroke="1.7" />
          <div><span>{{ t('kp.saIncome') }}</span><b>{{ money(saIncome) }}</b><small>{{ t('kp.saIncomeNote', { rate: pct(result.interestRate) }) }}</small></div>
        </div>
        <span class="kp-sa2__op">=</span>
        <!-- как «Сумма на образование» на первом листе: тёмно-синий градиент и линии прежней шапки (kp-wave.svg) —
             04.12.2026, пользователь: «здесь также поменяй на тот наш» -->
        <div class="kp-sa2__part kp-sa2__part--total">
          <img class="kp-sa2__wave" :src="wave" alt="" width="340" height="64">
          <Icon name="cap" :size="38" :stroke="1.7" />
          <div><span>{{ t('kp.saTotal') }}</span><b>{{ money(result.sumAssured) }}</b></div>
        </div>
      </div>
      <div class="kp-when">
        <p class="kp-when__head"><Icon name="calendar" :size="34" :stroke="1.7" /><b>{{ t('kp.saWhenTitle') }}</b></p>
        <!-- v-html: строка словаря, подставлена только сумма из расчёта -->
        <p><Icon name="hourglass" :size="26" :stroke="1.8" /><span v-html="t('kp.saWhen1', { total: `<b>${money(result.totalPayout)}</b>` })"></span></p>
        <p><Icon name="heart" :size="26" :stroke="1.8" /><span>{{ t('kp.saWhen2') }}</span></p>
        <p><Icon name="wheelchair" :size="26" :stroke="1.8" /><span>{{ t('kp.saWhen3') }}</span></p>
      </div>
    </section>

    <!-- 12. Как получить выплату — три шага с картинками, как в прежнем КП (04.12.2026, пользователь: «верни как
         старый, где были картинки»): заявление, документы (офис), выплата (монеты) -->
    <section v-if="b.pay" class="kp-paysteps kp-avoid">
      <h2 class="kp-sec kp-sec--line">{{ t('kp.payHow') }}</h2>
      <div class="kp-steps">
        <div v-for="s in STEPS" :key="s.n" class="kp-step">
          <img :src="s.img" alt="" width="92" height="61">
          <div>
            <b><i>{{ s.n }}</i>{{ t(`kp.payStep${s.n}Title`) }}</b>
            <span>{{ t(`kp.payStep${s.n}`) }}</span>
          </div>
        </div>
      </div>
    </section>
    </div>

    <!-- ══ Лист 3 — по третьему макету пользователя (04.12.2026: «теперь оставшуюся часть оформи так»):
         грант с 3D-иконками, где можно учиться, консультант с QR, оговорка. Со всеми блоками — третий лист. ══ -->
    <div v-if="sheetsOn[2]" class="kp-page kp-last">
    <!-- 13. Если ребёнок получит грант — условие заказчика, дословно (03.12.2026); «(согласно условиям программы)» —
         обычным начертанием, как в макете -->
    <section v-if="b.grant" class="kp-grant kp-avoid">
      <p class="kp-badge kp-badge--green">{{ t('kp.grantEyebrow') }}</p>
      <h2 class="kp-grant__title">{{ t('kp.grantTitle') }}</h2>
      <div class="kp-grant__row">
        <div v-for="g in GRANT" :key="g.n" class="kp-grant__card" :class="`kp-grant__card--${g.tone}`">
          <img :src="g.img" alt="" class="kp-grant__img" :width="g.w" height="92">
          <p><b>{{ grantText(g.n).main }}</b><span v-if="grantText(g.n).note">{{ ` ${grantText(g.n).note}` }}</span></p>
        </div>
      </div>
    </section>

    <!-- 14. Где можно учиться: число вузов и колледжей; перечни — приложением в конце PDF (KpEduAppendix).
         Галочки «Вузы» / «Колледжи» на странице КП (kpEduKinds): снята одна — только другая, сняты обе — блока нет. -->
    <section v-if="b.where && kpEduKinds.length" class="kp-edu2 kp-avoid">
      <img class="kp-edu2__img" :src="photoCampus3" alt="" width="220" height="150">
      <div class="kp-edu2__main">
        <p class="kp-badge kp-badge--green">{{ t('kp.eduEyebrow') }}</p>
        <h2 class="kp-edu2__title">{{ eduTitle }}</h2>
        <p class="kp-edu2__text">{{ appendix ? `${t('kp.eduText')} ${t('kp.eduMore')}` : t('kp.eduText') }}</p>
      </div>
      <div class="kp-edu2__stats">
        <div v-if="kpInfo.edu.vuz" class="kp-edu2__stat">
          <Icon name="cap" :size="30" :stroke="1.8" /><b>{{ eduCounts.vuz }}</b><span>{{ tn('kp.eduVuz', eduCounts.vuz) }}</span>
        </div>
        <div v-if="kpInfo.edu.college" class="kp-edu2__stat kp-edu2__stat--green">
          <Icon name="school" :size="30" :stroke="1.8" /><b>{{ eduCounts.college }}</b><span>{{ tn('kp.eduCollege', eduCounts.college) }}</span>
        </div>
      </div>
    </section>

    <!-- 15. Страховой консультант: контакты менеджера со страницы «Коммерческое предложение» (телефон — «пилюлей»);
         если их не ввели — строки для ФИО и телефона от руки. Справа QR: WhatsApp менеджера и страница продукта,
         в центре — значок (QR с запасом на ошибки «Q», значок их не портит — проверено распознаванием) -->
    <section v-if="b.contact" class="kp-contact2 kp-avoid">
      <img class="kp-contact2__wave" :src="wave" alt="" width="760" height="130">
      <div class="kp-contact2__main">
        <p class="kp-contact2__eyebrow">{{ t('kp.consultantEyebrow') }}</p>
        <template v-if="hasManager">
          <p v-if="kpInfo.managerName.trim()" class="kp-contact2__name">{{ kpInfo.managerName.trim() }}</p>
          <p class="kp-contact2__text">{{ t('kp.consultantText') }}</p>
          <div class="kp-contact2__pills">
            <span v-if="phone" class="kp-pill"><Icon name="phone" :size="22" :stroke="2" />{{ phone }}</span>
            <span v-if="waPhone && waPhone !== phone" class="kp-pill"><Icon name="whatsapp" :size="22" :stroke="1.8" />{{ waPhone }}</span>
            <span v-if="email" class="kp-pill kp-pill--sm"><Icon name="mail" :size="20" :stroke="1.9" />{{ email }}</span>
          </div>
        </template>
        <template v-else>
          <p class="kp-contact2__text">{{ t('kp.consultantText') }}</p>
          <div class="kp-contact__lines">
            <div class="kp-line"><span>{{ t('kp.consultantName') }}</span></div>
            <div class="kp-line"><span>{{ t('kp.consultantPhone') }}</span></div>
          </div>
        </template>
      </div>
      <div v-if="kpQrWa || kpQrProduct" class="kp-qrs2">
        <figure v-if="kpQrWa" class="kp-qr2">
          <span class="kp-qr2__box"><img :src="kpQrWa" alt="" width="112" height="112"><span class="kp-qr2__logo kp-qr2__logo--wa"><Icon name="whatsapp" :size="18" :stroke="1.8" /></span></span>
          <figcaption><b>{{ t('kp.qrWaTitle') }}</b></figcaption>
        </figure>
        <figure v-if="kpQrProduct" class="kp-qr2">
          <span class="kp-qr2__box"><img :src="kpQrProduct" alt="" width="112" height="112"><span class="kp-qr2__logo"><Icon name="link" :size="16" :stroke="2.2" /></span></span>
          <figcaption><b>{{ t('kp.qrProductTitle') }}</b>{{ kpProductUrlText }}</figcaption>
        </figure>
      </div>
    </section>

    <!-- 16. Оговорка -->
    <div v-if="b.note" class="kp-note2 kp-avoid">
      <span class="kp-note2__ic"><Icon name="info" :size="22" :stroke="2" /></span>
      <p>{{ t('kp.disclaimer') }}</p>
      <Icon name="cap" :size="70" :stroke="1.4" class="kp-note2__cap" />
    </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import Icon from './Icon.vue';
import { useI18n } from '../i18n/index.js';
import { useMoney } from '../composables/useMoney.js';
import { formatMoney, formatDate } from '../composables/useInsuranceCalc.js';
import { loadKpFonts } from '../composables/kpFonts.js';
import { kpInfo, kpEduKinds, kpQrWa, kpQrProduct, kpProductUrlText, phoneText, phoneDigits, kpGreeting } from '../composables/kpInfo.js';
import { getProductConfig } from '../core/api.js';
import { SHEET } from '../composables/exportPdf.js';
import slDark from '../assets/kp/sl-logo-dark.svg';
import wave from '../assets/kp/kp-wave.svg';
// первый лист: фото школьников, книги, офис (слева уходят в фон — tools/kp-images.py), волна, шапочка
import photoKids from '../assets/kp/kp-cover-kids.jpg';
import photoBooks from '../assets/kp/kp-goal-books.jpg';
import photoOffice from '../assets/kp/kp-about-office.jpg';
import swoosh from '../assets/kp/kp-swoosh.svg';
import capBadge from '../assets/kp/kp-cap-badge.svg';
import eduCounts from '../data/edu-counts.json';   // число вузов и колледжей (tools/edu/web/enrich.py)
// второй лист (04.12.2026): шапочка, книги и диплом на газоне; кампус университета — прислал пользователь
import photoBooks2 from '../assets/kp/kp-p2-books.jpg';
import photoCampus from '../assets/kp/kp-p2-campus.jpg';
// третий лист: правое крыло кампуса; 3D-иконки гранта (прислал пользователь, вырезаны tools/kp-images.py)
import photoCampus3 from '../assets/kp/kp-p3-campus.jpg';
import grantIcon1 from '../assets/kp/kp-grant-1.png';
import grantIcon2 from '../assets/kp/kp-grant-2.png';
import grantIcon3 from '../assets/kp/kp-grant-3.png';
import grantIcon4 from '../assets/kp/kp-grant-4.png';
// «О компании» — логотипы прежнего КП (герб — из логотипа АРРФР, tools/kp-images.py); шаги выплаты — его картинки
import logoArrfr from '../assets/kp/kp-logo-arrfr-mark.png';
import logoFitch from '../assets/kp/kp-logo-fitch.png';
import logoHannover from '../assets/kp/kp-logo-hannover.png';
import logoFgsv from '../assets/kp/kp-logo-fgsv.png';
import paySign from '../assets/kp/kp-pay-sign.jpg';
import payOffice from '../assets/kp/kp-pay-office.jpg';
import payCoins from '../assets/kp/kp-pay-coins.jpg';

const props = defineProps({
  result: { type: Object, required: true },
  preview: { type: Boolean, default: false },   // предпросмотр на странице «Коммерческое предложение» — виден на экране
  appendix: { type: Boolean, default: false },  // приложены перечни вузов и колледжей (KpEduAppendix) — сослаться на них
  // предпросмотр: номер первого листа и число листов всего файла (0 — ещё неизвестно: «Стр. N» без «из X»)
  firstPage: { type: Number, default: 1 },
  pageTotal: { type: Number, default: 0 },
});
const emit = defineEmits(['pages']);   // предпросмотр: сколько листов занимает КП
const { t, tn, termText, locale, dict } = useI18n();
const { money, alt } = useMoney();
const cfg = getProductConfig();

const COVER = [
  { n: 1, key: 'coverSurvival', icon: 'shield', tone: 'green' },
  { n: 2, key: 'coverDisability', icon: 'wheelchair', tone: 'gold' },
  { n: 3, key: 'coverDeath', icon: 'heart', tone: 'blue' },
];
// «О компании», справа: логотипы, как в прежнем КП (04.12.2026, пользователь: «верни к ним фото») — герб АРРФР,
// Fitch, Hannover Re, ФГСВ; у опыта логотипа нет — значок, как раньше. h — высота логотипа в рамке 90 × 38 px
// (ширина — по пропорциям картинки, не больше 76 px). ⚠️ Лист 1 впритык: в худшем случае (kk, доллары, льгота)
// список с логотипами выше списка со значками — рамки и отступы тут меньше, иначе «О компании» уезжает на лист 2.
const ABOUT = [
  { key: 'aboutLicense', logo: logoArrfr, alt: 'АРРФР', h: 31 },
  { key: 'aboutFitch', logo: logoFitch, alt: 'Fitch Ratings', h: 15 },
  { key: 'aboutRe', logo: logoHannover, alt: 'Hannover Re', h: 27 },
  { key: 'aboutPro', icon: 'award' },
  { key: 'aboutSafe', logo: logoFgsv, alt: 'Фонд гарантирования страховых выплат', h: 25 },
];
// при гранте: 3D-иконки (третий макет, 04.12.2026) — шапочка, монеты с ростом, дом, кошелёк; ширина — по пропорциям картинки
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
// «Вузы и колледжи — партнёры программы»; если включено что-то одно — «Вузы — …» или «Колледжи — …»
const eduTitle = computed(() => {
  if (kpEduKinds.value.length > 1) return t('kp.eduTitle');
  return t(kpInfo.edu.vuz ? 'kp.appendixVuz' : 'kp.appendixCollege');
});
// Страховая сумма = ваши взносы + доход компании (за вычетом стоимости защиты) — та же разбивка, что
// «Доплата компании → начисленные проценты на ваши взносы» в «Из чего складывается сумма»
const saIncome = computed(() => (Number(props.result.sumAssured) || 0) - (Number(props.result.totalPremiums) || 0));
// «Как получить выплату»: заявление, документы, 5 рабочих дней — с картинками прежнего КП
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
// премия государства одной цифрой по расчёту; со льготой — «7 %*» и сноска
const statePct = computed(() => `${pct(props.result.stateBonusRate)}${hasBenefit.value ? '*' : ''}`);
const hasSok = computed(() => !!(props.result.sok && props.result.sok.participates));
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

// «Как формируется сумма?»: взносы за весь срок (G22) крупно, под ними — сам взнос: «20 000 ₸ ежемесячно»
// (⚠️ в книге 'Информация'!A41 G22 подписана «в год», но это взносы за ВЕСЬ срок); государство — премия и, если есть, стартовый капитал
const premNote = computed(() => (single.value ? t('frequency.single')
  : t('kp.howPremNote', { premium: money(props.result.premium), frequency: t(`frequency.${props.result.frequency}`) })));
const stateNote = computed(() => t(hasSok.value ? 'kp.howStateSokNote' : 'kp.howStateNote', { rate: statePct.value, mrp: sokMrpOwn.value }));

// ── Страхователь и менеджер (страница «Коммерческое предложение», всё необязательно) ──
// Страхователь — в верхней строке листов 1 и 2 (письма «Уважаемый…» во втором макете нет, 04.12.2026).
const client = computed(() => kpInfo.client.trim());
const phone = computed(() => (kpInfo.managerPhone.trim() ? phoneText(kpInfo.managerPhone) : ''));
const waPhone = computed(() => {
  const raw = kpInfo.waSame ? kpInfo.managerPhone : kpInfo.managerWa;
  return phoneDigits(raw) ? phoneText(raw) : '';
});
const email = computed(() => kpInfo.managerEmail.trim());
const hasManager = computed(() => !!(kpInfo.managerName.trim() || phone.value || waPhone.value || email.value));

// ── Конструктор КП (04.12.2026): блоки — галочки «Состав КП» на странице КП (kpInfo.blocks) ──
const b = kpInfo.blocks;
// листы, в которых есть что показать («Где можно учиться» — только с вузами или колледжами)
const sheetsOn = computed(() => [
  ['cover', 'greet', 'sum', 'how', 'keys', 'about'].some((k) => b[k]),
  ['p2head', 'mission', 'protect', 'sa', 'pay'].some((k) => b[k]),
  b.grant || (b.where && kpEduKinds.value.length > 0) || b.contact || b.note,
]);

// обращение к клиенту — своё (поле на странице КП) или по умолчанию, по ФИО страхователя и полу родителя
const greet = computed(() => kpGreeting(t, { gender: props.result.gender, product: cfg.productTitle }));

// ── Предпросмотр: блоки раскладываются по листам тем же правилом, что в PDF (exportPdf.js, paginate): блок, что не
//    помещается на лист 1000 × 1437 px, — целиком на следующий. Между листами — поля и зазор (STEP), под блоками —
//    белые подложки листов с «Стр. N из X». Пересчёт — при любой правке КП (блоки, ФИО, обращение, менеджер). ──
const root = ref(null);
const GAP = 28;                                              // зазор между листами в предпросмотре, px
const STEP = SHEET.H + 2 * SHEET.MARGIN + GAP;               // шаг листов: 1437 + 56 + 28
const previewPages = ref(1);
let raf = 0;
function layoutPages() {
  raf = 0;
  const el = root.value;
  if (!props.preview || !el) return;
  const blocks = Array.from(el.querySelectorAll('.kp-avoid')).filter((x) => !x.parentElement.closest('.kp-avoid'));
  blocks.forEach((x) => { x.style.marginTop = ''; });
  const k = el.getBoundingClientRect().width / (SHEET.W + 2 * SHEET.MARGIN);   // масштаб предпросмотра (zoom)
  if (!(k > 0)) return;
  const originY = () => el.getBoundingClientRect().top / k + SHEET.MARGIN;
  const topOf = (x) => x.getBoundingClientRect().top / k - originY();
  for (const x of blocks) {
    const h = x.getBoundingClientRect().height / k;
    if (!h || h > SHEET.H - 2) continue;                     // выше листа — делится внутри, как в PDF
    const top = topOf(x);
    const pg = Math.floor((top + 0.5) / STEP);
    if (top >= pg * STEP - 0.5 && top + h <= pg * STEP + SHEET.H + 0.5) continue;   // помещается на свой лист
    const target = (pg + 1) * STEP;
    for (let i = 0; i < 4; i++) {
      const d = target - topOf(x);
      if (Math.abs(d) < 0.5) break;
      x.style.marginTop = `${parseFloat(getComputedStyle(x).marginTop) + d}px`;
    }
  }
  const last = blocks[blocks.length - 1];
  const bottom = last ? topOf(last) + last.getBoundingClientRect().height / k : 0;
  previewPages.value = Math.max(1, Math.floor((bottom - 1) / STEP) + 1);
}
// таймер, а не requestAnimationFrame: в скрытой вкладке кадры не рисуются, и раскладка не наступала бы
function scheduleLayout() {
  if (!props.preview || raf) return;
  raf = setTimeout(() => nextTick(layoutPages), 0);
}
watch([() => JSON.stringify(kpInfo), locale, () => props.result, () => props.appendix], scheduleLayout, { flush: 'post' });
watch(previewPages, (v) => { if (props.preview) emit('pages', v); }, { immediate: true });
const pageLabel = (i) => (props.pageTotal
  ? t('kp.pageOf', { n: props.firstPage + i, total: props.pageTotal })
  : t('kp.pageN', { n: props.firstPage + i }));

// Шрифт — заранее: при печати (Ctrl+P) ждать его загрузку уже поздно; в предпросмотре — раскладка по листам
onMounted(() => {
  loadKpFonts().then(scheduleLayout, scheduleLayout);
  scheduleLayout();
});
onBeforeUnmount(() => { if (raf) clearTimeout(raf); });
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
/* предпросмотр на странице «Коммерческое предложение» — как PDF (04.12.2026, пользователь: «показывать, что и как
   уйдёт на какую страницу»): колонка блоков 1000 px с полями 28 px, под ней белые листы 1056 × 1493 с зазором 28,
   внизу справа каждого — «Стр. N из X», как в файле. Блоки по листам раскладывает layoutPages. */
.kp--preview {
  display: block; position: relative; isolation: isolate; width: 1000px; padding: 28px; box-sizing: content-box;
  background: transparent;
}
.kp-sheetbg {
  position: absolute; left: 0; z-index: -1; width: 1056px; height: 1493px;
  background: #FFFFFF; border-radius: 4px; box-shadow: 0 6px 22px rgba(16, 41, 74, 0.14);
}
.kp-pno { position: absolute; right: 28px; bottom: 7px; color: #000000; font-size: 8.7px; line-height: 1; white-space: nowrap; }
@media print {
  .kp { display: block; zoom: 0.72; break-after: page; }
  .kp-avoid { break-inside: avoid; }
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
.kp-card {
  margin-top: 12px; padding: 18px 24px 18px;
  border: 1px solid var(--kp-frame); border-radius: 22px; background: #FFFFFF;
}

/* ══ Лист 1 (макет пользователя, 03.12.2026) ══ */
.kp-sec { margin: 16px 0 10px; color: var(--kp-blue-dark); font-size: 22px; font-weight: 800; line-height: 1.2; letter-spacing: -0.015em; }

/* ── 1. Шапка: фото справа (само уходит в белый), продукт слева ── */
/* высота — 410 px; длинное обращение к клиенту (своё, со страницы КП) делает шапку выше, а не обрезается */
.kp-head { position: relative; min-height: 410px; overflow: hidden; border-radius: 0 24px 24px 0; background: #FFFFFF; }
.kp-head__photo { position: absolute; left: 368px; top: 17px; width: 666px; height: 393px; max-width: none; display: block; }
.kp-head__swoosh { position: absolute; right: -24px; bottom: 26px; width: 540px; height: 108px; max-width: none; display: block; }
.kp-head__cap { position: absolute; right: 18px; top: 256px; width: 86px; height: 61px; display: block; }
.kp-head__top { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 22px 30px 0 40px; }
.kp-head__logo { display: block; width: 132px; height: auto; }
.kp-head__crumb {
  display: flex; flex-direction: column; align-items: flex-end; gap: 1px; padding-left: 22px;
  border-left: 1.5px solid #D5DFEA; color: var(--kp-muted); font-size: 13px; line-height: 1.35; text-align: right;
}
.kp-head__crumb b { color: var(--kp-blue-dark); font-size: 15.5px; }
.kp-head__client { color: var(--kp-blue-dark); font-weight: 700; }
.kp-head__body { position: relative; padding: 26px 0 34px 40px; max-width: 520px; }   /* снизу — под полосу фактов: длинное обращение раздвигает шапку, а не уходит под полосу */
.kp-badge {
  display: inline-block; padding: 7px 16px; border-radius: 10px;
  background: #2F527F; color: #FFFFFF; font-size: 14px; font-weight: 700; line-height: 1.25;
}
.kp-h1 { margin: 16px 0 0; color: var(--kp-blue-dark); font-size: 33px; font-weight: 800; line-height: 1.1; letter-spacing: -0.02em; }
.kp-h1 em { display: block; margin-top: 3px; color: var(--kp-green); font-style: italic; letter-spacing: -0.01em; }
.kp-head__lead { margin-top: 12px; max-width: 440px; color: var(--kp-text); font-size: 14.5px; line-height: 1.5; }
.kp-head__greet { white-space: pre-line; }   /* переносы строк из поля — как набрали */
.kp-head__greet b, .kp-greet b { color: var(--kp-blue-dark); font-weight: 800; }
.kp-greet {
  margin: 0 0 16px; padding: 16px 22px; border: 1px solid var(--kp-frame); border-radius: 18px; background: #F7FAFD;
  color: var(--kp-text); font-size: 14.5px; line-height: 1.5; white-space: pre-line;
}

/* ── 2. Факты расчёта — белая полоса поверх низа шапки ── */
.kp-facts {
  position: relative; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr);
  margin: -26px 20px 0; padding: 14px 6px;
  border: 1px solid #E1E9F2; border-radius: 20px; background: #FFFFFF;
}
.kp-fact { display: flex; align-items: center; gap: 14px; padding: 2px 18px; }
.kp-fact + .kp-fact { border-left: 1px solid #E1E9F2; }
.kp-fact .ico { color: var(--kp-green); flex: none; }
.kp-fact p { color: var(--kp-blue-dark); font-size: 14px; font-weight: 500; line-height: 1.3; }
.kp-fact b { display: block; font-size: 15px; white-space: nowrap; }

/* ── 3. Сумма на образование и главная цель ── */
.kp-duo { display: grid; grid-template-columns: minmax(0, 0.98fr) minmax(0, 1.02fr); gap: 16px; margin-top: 16px; }
.kp-sum {
  position: relative; overflow: hidden; padding: 22px 28px 38px; border-radius: 22px; color: #FFFFFF;
  /* как прежняя шапка КП (04.12.2026, снимок пользователя): тёмно-синий градиент и линии внизу (kp-wave.svg) */
  background: linear-gradient(243deg, var(--kp-navy-1) 0%, var(--kp-navy-2) 52%, var(--kp-navy-3) 100%);
}
.kp-sum > *:not(.kp-sum__wave) { position: relative; }
.kp-sum__wave { position: absolute; left: -36px; bottom: -20px; width: 560px; height: 124px; max-width: none; display: block; }
.kp-sum__label { display: flex; align-items: center; gap: 12px; color: #DCE7F3; font-size: 15px; font-weight: 700; }
.kp-sum__label .ico { color: var(--kp-lime); flex: none; }
.kp-sum__amount {
  margin: 10px 0 4px; color: #FFFFFF; font-size: 50px; font-weight: 800; line-height: 1;
  letter-spacing: -0.035em; white-space: nowrap; font-variant-numeric: tabular-nums;
}
.kp-sum__amount .cur { font-size: 0.86em; margin-left: 10px; letter-spacing: 0; }
.kp-sum__amount .cur--pre { margin: 0 10px 0 0; }
.kp-sum__alt { color: #DCE7F3; font-size: 13.5px; font-weight: 700; }
.kp-sum__sub { color: #C8D8E8; font-size: 13.5px; }
.kp-sum__facts {
  display: grid; grid-template-columns: 1fr 1fr; margin-top: 12px; padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.22);
}
.kp-sum__facts > div + div { padding-left: 22px; border-left: 1px solid rgba(255, 255, 255, 0.22); }
.kp-sum__facts b { display: block; color: var(--kp-lime); font-size: 23px; line-height: 1.1; letter-spacing: -0.02em; white-space: nowrap; }
.kp-sum__facts span { display: block; margin-top: 4px; color: #C8D8E8; font-size: 13px; }
.kp-goal {
  position: relative; overflow: hidden; padding: 24px 26px; border-radius: 22px;
  border: 1px solid #DCEBD5; background: linear-gradient(100deg, #F2F8EF 0%, #EDF5EA 100%);
}
.kp-goal__img { position: absolute; right: 0; bottom: 0; width: 215px; height: 200px; display: block; }
.kp-goal__title { position: relative; display: flex; align-items: center; gap: 12px; margin: 0; color: var(--kp-blue-dark); font-size: 20px; font-weight: 800; line-height: 1.2; }
.kp-goal__title .ico { color: var(--kp-green); flex: none; }
.kp-goal__text { position: relative; margin-top: 18px; max-width: 245px; color: var(--kp-text); font-size: 14.5px; line-height: 1.55; }

/* ── 4. Как формируется сумма ── */
.kp-how__row {
  display: grid; align-items: stretch;
  grid-template-columns: minmax(0, 1fr) 28px minmax(0, 1fr) 28px minmax(0, 1fr) 28px minmax(0, 1.1fr);
}
.kp-how__op { display: flex; align-items: center; justify-content: center; color: #8A9AAD; font-size: 30px; font-weight: 400; line-height: 1; }
.kp-how__box {
  display: flex; flex-direction: column; gap: 3px; padding: 12px 14px 12px;
  border: 1px solid #E0E8F1; border-radius: 18px; background: linear-gradient(180deg, #F7FAFD, #EEF3F8);
}
.kp-how__box .ico { color: #2F527F; margin-bottom: 3px; flex: none; }
.kp-how__box b { color: var(--kp-blue-dark); font-size: 14.5px; line-height: 1.25; }
.kp-how__box strong { margin-top: 4px; color: var(--kp-blue-dark); font-size: 19px; font-weight: 800; letter-spacing: -0.02em; white-space: nowrap; }
.kp-how__box span { color: var(--kp-muted); font-size: 12.5px; line-height: 1.4; }
.kp-how__box--total { border-color: #CFE5C3; background: linear-gradient(180deg, #EFF8E9, #E4F1DA); }
.kp-how__box--total .ico { color: var(--kp-green); }
.kp-how__box--total strong { margin-top: auto; padding-top: 6px; color: var(--kp-green-dark); font-size: 25px; }

/* ── 5. Ключевые преимущества ── */
.kp-keys__row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }
.kp-keys__row p { display: flex; align-items: center; gap: 14px; padding: 2px 16px; color: var(--kp-blue-dark); font-size: 13.5px; font-weight: 500; line-height: 1.35; }
.kp-keys__row p:first-child { padding-left: 6px; }
.kp-keys__row p + p { border-left: 1px solid #E1E9F2; }
.kp-keys__row .ico { color: var(--kp-green); flex: none; }

/* ── 6. О компании: карточка (текст слева, здание офиса справа внизу) и справа список с логотипами ── */
.kp-about { display: grid; grid-template-columns: minmax(0, 0.88fr) minmax(0, 1.12fr); gap: 16px; margin-top: 16px; }
.kp-about__main {
  position: relative; overflow: hidden; padding: 20px 24px;
  border-radius: 22px; background: linear-gradient(180deg, #F4F8FD 0%, #EAF2FB 30%);   /* под фото — ровно #EAF2FB */
}
/* фото — справа во всю высоту карточки (пользователь: «чтобы до верху была фотография»): высота 100 %, ширина —
   по пропорциям картинки (≈ 0,65 высоты — текст на него не заходит); слева само уходит в фон
   (tools/kp-images.py). Текст — колонкой слева, до 180 px */
.kp-about__img { position: absolute; right: 0; top: 0; height: 100%; width: auto; max-width: none; display: block; }
.kp-about__label, .kp-about__title, .kp-about__text { position: relative; max-width: 180px; }
.kp-about__label { color: var(--kp-green); font-size: 15px; font-weight: 800; }
.kp-about__title { margin: 6px 0 8px; color: var(--kp-blue-dark); font-size: 23px; font-weight: 800; line-height: 1.15; letter-spacing: -0.02em; }
.kp-about__text { color: var(--kp-text); font-size: 13px; line-height: 1.45; }
.kp-about__facts {
  list-style: none; margin: 0; padding: 4px 16px; display: flex; flex-direction: column; justify-content: center;
  border: 1px solid #E1E9F2; border-radius: 22px; background: #FFFFFF;
}
.kp-about__facts li { display: flex; align-items: center; gap: 12px; padding: 4px 0; }
.kp-about__facts li + li { border-top: 1px solid #E8EEF5; }
/* логотип — в белой рамке одной ширины (текст — ровной колонкой); размер картинки — по высоте h из ABOUT */
.kp-about__mark {
  display: flex; align-items: center; justify-content: center; flex: none; box-sizing: border-box;
  width: 90px; height: 38px; padding: 0 7px; border: 1px solid #E1E9F2; border-radius: 10px; background: #FFFFFF;
}
.kp-about__mark img { display: block; flex: none; width: auto; max-width: none; }
.kp-about__mark .ico { color: var(--kp-green); flex: none; }
.kp-about__fact { color: var(--kp-text); font-size: 11.5px; line-height: 1.38; }
.kp-about__fact b { color: var(--kp-blue-dark); font-size: 12.5px; }   /* заголовок — началом фразы */

/* ══ Лист 2 (второй макет пользователя, 04.12.2026) ══ */
.kp-sec--line { display: flex; align-items: center; gap: 14px; }
.kp-sec--line::after { content: ''; width: 64px; height: 3px; border-radius: 2px; background: linear-gradient(90deg, #8CC63F, #47903C); }
.kp-intro { margin: -4px 0 12px; max-width: 760px; color: var(--kp-text); font-size: 13.5px; line-height: 1.5; }

/* ── 7. Шапка листа ── */
.kp-head2 { position: relative; height: 330px; overflow: hidden; border-radius: 0 24px 24px 0; background: #FFFFFF; }
.kp-head2__photo { position: absolute; right: 0; top: 58px; width: 600px; height: 300px; max-width: none; display: block; }
.kp-head2__swoosh { position: absolute; right: -40px; bottom: 18px; width: 470px; height: 94px; max-width: none; display: block; }
.kp-head2__body { position: relative; padding: 22px 0 0 40px; max-width: 520px; }
.kp-badge--green { padding: 7px 22px; border-radius: 999px; background: linear-gradient(90deg, #9ED551, #7CC243); color: var(--kp-blue-dark); font-size: 16px; font-weight: 800; }
.kp-h1--p2 { margin-top: 12px; }
/* «AQYL KELESHEK ——»: линия сжимается, если название длиннее («AQYL KELESHEK USD»), и не переносится строкой ниже */
.kp-h1--p2 em { display: flex; align-items: center; gap: 16px; white-space: nowrap; }
.kp-h1__line { flex: 1 1 auto; min-width: 24px; max-width: 140px; height: 2px; background: linear-gradient(90deg, #8CC63F, rgba(140, 198, 63, 0)); }
.kp-head2__lead { max-width: 430px; }

/* ── 8. Факты программы — белая полоса поверх низа шапки ── */
.kp-facts2 {
  position: relative; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: -22px 12px 0; padding: 14px 4px;   /* «ежегодно на сумму взносов» — в одну строку */
  border: 1px solid #E1E9F2; border-radius: 20px; background: #FFFFFF;
}
.kp-fact2 { display: flex; align-items: center; gap: 8px; padding: 2px 10px; }
.kp-fact2 + .kp-fact2 { border-left: 1px solid #E1E9F2; }
/* flex, не inline-flex: строчный блок html2canvas рисует поверх своего значка */
.kp-fact2__ic { display: flex; align-items: center; justify-content: center; flex: none; width: 44px; height: 44px; border-radius: 50%; background: #E8F3E2; color: var(--kp-green); }
.kp-fact2 p { color: var(--kp-text); font-size: 12px; line-height: 1.35; }
.kp-fact2 p b { display: block; color: var(--kp-blue-dark); font-size: 14px; }
.kp-fact2 p strong { display: block; color: var(--kp-blue-dark); font-size: 17px; font-weight: 800; line-height: 1.2; white-space: nowrap; }

/* ── 9. О программе и миссия ── */
.kp-prog { display: grid; grid-template-columns: minmax(0, 1.42fr) minmax(0, 1fr); gap: 16px; margin-top: 18px; }
.kp-prog__about { position: relative; overflow: hidden; min-height: 180px; border-radius: 22px; background: #EEF5F1; }
.kp-prog__img { position: absolute; right: 0; top: 0; height: 100%; width: auto; max-width: none; display: block; }
.kp-prog__box {
  position: relative; width: 300px; margin: 18px 0 18px 18px; padding: 16px 20px 18px;
  border: 1px solid #DCE8DF; border-radius: 18px; background: rgba(255, 255, 255, 0.92);
}
.kp-prog__title { display: flex; align-items: center; gap: 10px; margin: 0 0 8px; color: var(--kp-blue-dark); font-size: 20px; font-weight: 800; line-height: 1.2; }
.kp-prog__title .ico { color: var(--kp-green); flex: none; }
.kp-prog__box p { color: var(--kp-text); font-size: 13.5px; line-height: 1.5; }
.kp-mission {
  position: relative; margin: 0; padding: 18px 20px;
  display: flex; flex-direction: column; justify-content: center;
  border: 1px solid #CFE3CB; border-radius: 22px;
  background: linear-gradient(135deg, #EEF6EC 0%, #FFFFFF 100%);
}
.kp-mission__q { position: absolute; top: 4px; left: 16px; color: #BFDDB4; font-size: 64px; font-weight: 800; line-height: 1; }
.kp-mission blockquote { position: relative; margin: 0; color: var(--kp-green-dark); font-size: 14px; font-weight: 700; line-height: 1.48; }
.kp-mission figcaption { margin-top: 10px; color: var(--kp-muted); font-size: 12px; font-weight: 700; }
.kp-footnote { margin-top: 8px; color: var(--kp-muted); font-size: 11.5px; line-height: 1.45; }

/* ── 10. Страховая защита ── */
.kp-risks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.kp-risk { display: flex; align-items: flex-start; gap: 12px; padding: 12px 14px; border: 1px solid; border-radius: 18px; }
.kp-risk__ic { display: flex; align-items: center; justify-content: center; flex: none; width: 48px; height: 48px; border-radius: 50%; }
.kp-risk b { display: block; margin: 2px 0 4px; color: var(--kp-blue-dark); font-size: 17px; line-height: 1.2; }
.kp-risk > div > span { display: block; color: var(--kp-text); font-size: 12px; line-height: 1.4; }
.kp-risk--green { border-color: #DCEBD5; background: linear-gradient(135deg, #F3F9F1, #FFFFFF); }
.kp-risk--green .kp-risk__ic { background: #E3F0DD; color: var(--kp-green); }
.kp-risk--gold { border-color: #F0E1C0; background: linear-gradient(135deg, #FDF5E6, #FFFFFF); }
.kp-risk--gold .kp-risk__ic { background: #FAEBCF; color: #B8862B; }
.kp-risk--blue { border-color: #D6E2EF; background: linear-gradient(135deg, #EEF4FB, #FFFFFF); }
.kp-risk--blue .kp-risk__ic { background: #DEE8F5; color: #2F6BB8; }
.kp-world {
  display: flex; align-items: center; gap: 12px; margin-top: 10px; padding: 8px 18px;
  border-radius: 14px; background: #E8F1FB; color: var(--kp-blue-dark); font-size: 13.5px; font-weight: 700;
}
.kp-world .ico { flex: none; }

/* ── 11. Страховая сумма и когда выплачивается ── */
.kp-sa2__row {
  display: grid; align-items: stretch;
  grid-template-columns: minmax(0, 1fr) 32px minmax(0, 1.1fr) 32px minmax(0, 1.05fr);
}
.kp-sa2__op { display: flex; align-items: center; justify-content: center; color: var(--kp-blue-dark); font-size: 28px; font-weight: 800; }
.kp-sa2__part {
  position: relative; overflow: hidden; display: flex; align-items: center; gap: 14px; padding: 12px 18px;
  border-radius: 20px; border: 1px solid;
}
.kp-sa2__part > div { position: relative; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.kp-sa2__part .ico { position: relative; flex: none; }
.kp-sa2__part span { color: var(--kp-blue-dark); font-size: 14px; font-weight: 700; line-height: 1.3; }
.kp-sa2__part b { color: var(--kp-blue-dark); font-size: 26px; line-height: 1.15; letter-spacing: -0.02em; white-space: nowrap; }
.kp-sa2__part small { color: var(--kp-text); font-size: 11.5px; line-height: 1.35; }
.kp-sa2__part--prem { border-color: #D3E2F3; background: linear-gradient(135deg, #EDF4FD, #E3EEFA); }
.kp-sa2__part--prem .ico { color: #2F6BB8; }
.kp-sa2__part--income { border-color: #D5E8C9; background: linear-gradient(135deg, #F1F8EC, #E6F3DC); }
.kp-sa2__part--income .ico { color: var(--kp-green); }
.kp-sa2__part--total {
  border-color: var(--kp-navy-1);
  background: linear-gradient(243deg, var(--kp-navy-1) 0%, var(--kp-navy-2) 52%, var(--kp-navy-3) 100%);   /* как .kp-sum */
}
.kp-sa2__part--total .ico { color: var(--kp-lime); }
.kp-sa2__part--total span { color: #DCE7F3; font-weight: 500; font-size: 15px; }
.kp-sa2__part--total b { color: #FFFFFF; font-size: 30px; }
.kp-sa2__wave { position: absolute; left: -40px; bottom: -16px; width: 340px; height: 64px; max-width: none; display: block; }
.kp-when {
  display: grid; grid-template-columns: minmax(0, 0.72fr) repeat(3, minmax(0, 1fr)); align-items: center;
  margin-top: 12px; padding: 12px 8px; border: 1px solid #E1E9F2; border-radius: 20px; background: linear-gradient(135deg, #F4F8FC, #FFFFFF);
}
.kp-when p { display: flex; align-items: center; gap: 12px; padding: 2px 14px; color: var(--kp-text); font-size: 12px; line-height: 1.42; }
.kp-when p + p { border-left: 1px solid #E1E9F2; }
.kp-when p > span :deep(b) { color: var(--kp-blue-dark); white-space: nowrap; }
.kp-when .ico { color: var(--kp-green); flex: none; }
.kp-when__head b { color: var(--kp-blue-dark); font-size: 16px; line-height: 1.25; }

/* ── 12. Как получить выплату — три шага с картинками, как в прежнем КП ── */
.kp-steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.kp-step {
  display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 12px; align-items: center;
  padding: 10px; border: 1px solid var(--kp-frame); border-radius: 16px; background: #FFFFFF;
}
.kp-step img { display: block; width: 92px; height: auto; border-radius: 10px; }
.kp-step b { display: flex; align-items: center; gap: 7px; color: var(--kp-blue-dark); font-size: 13.5px; line-height: 1.2; }
.kp-step b i {
  display: flex; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 50%;
  background: var(--kp-green); color: #FFFFFF; font-size: 11px; font-style: normal; font-weight: 800; flex: none;
}
.kp-step span { display: block; margin-top: 4px; color: var(--kp-muted); font-size: 11.8px; line-height: 1.4; }

/* ══ Лист 3 (третий макет пользователя, 04.12.2026) ══ */
/* ── 13. Грант: четыре карточки с 3D-иконками ── */
.kp-grant {
  position: relative; overflow: hidden; padding: 22px 24px 24px;
  border: 1px solid #E1E9F2; border-radius: 24px; background: linear-gradient(135deg, #F5F9FD 0%, #FFFFFF 55%, #F3F9EF 100%);
}
.kp-grant__title { margin: 10px 0 16px; color: var(--kp-blue-dark); font-size: 27px; font-weight: 800; line-height: 1.15; letter-spacing: -0.02em; }
.kp-grant__row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.kp-grant__card { display: flex; flex-direction: column; gap: 12px; padding: 16px 18px 18px; border: 1px solid; border-radius: 18px; }
/* в своих пропорциях, по центру карточки (04.12.2026, пользователь: «иконки растянутые, выглядит ужасно», затем
   «поставь по центру»): без align-self колонка-flex растягивала картинку на всю ширину */
.kp-grant__img { display: block; align-self: center; height: 92px; width: auto; max-width: none; }
.kp-grant__card p { color: var(--kp-blue-dark); font-size: 14.5px; line-height: 1.3; }
.kp-grant__card p b { font-weight: 800; }
.kp-grant__card p span { font-weight: 400; }
.kp-grant__card--blue { border-color: #D6E5F5; background: linear-gradient(135deg, #EEF5FD, #F8FBFE); }
.kp-grant__card--green { border-color: #D7EACB; background: linear-gradient(135deg, #EFF8EA, #F9FCF7); }
.kp-grant__card--gold { border-color: #F1E3C3; background: linear-gradient(135deg, #FDF5E4, #FEFBF4); }
.kp-grant__card--sky { border-color: #D6E3F2; background: linear-gradient(135deg, #EAF2FC, #F7FAFE); }

/* ── 14. Где можно учиться: текст | числа | фото кампуса справа ── */
.kp-edu2 {
  position: relative; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 22px;
  margin-top: 16px; padding: 20px 214px 20px 24px;
  border: 1px solid #E1E9F2; border-radius: 24px; background: #F3F7FC;
}
.kp-edu2__img { position: absolute; right: 0; top: 0; height: 100%; width: auto; max-width: none; display: block; }
.kp-edu2__main { position: relative; padding-right: 22px; border-right: 1px solid #D9E3EE; }
.kp-edu2__title { margin: 10px 0 8px; color: var(--kp-blue-dark); font-size: 23px; font-weight: 800; line-height: 1.15; letter-spacing: -0.02em; }
.kp-edu2__text { color: var(--kp-text); font-size: 13px; line-height: 1.5; }
.kp-edu2__stats { position: relative; display: flex; gap: 12px; }
.kp-edu2__stat {
  display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 104px; padding: 12px 14px 12px;
  border-radius: 18px; background: #E4EFFA; color: #2F6BB8;
}
.kp-edu2__stat b { font-size: 34px; line-height: 1.05; letter-spacing: -0.03em; }
.kp-edu2__stat span { color: var(--kp-blue-dark); font-size: 13px; font-weight: 700; }
.kp-edu2__stat--green { background: #E1F1E4; color: var(--kp-green-dark); }

/* ── 15. Консультант: тёмная полоса с линиями, телефон «пилюлей», QR со значками ── */
.kp-contact2 {
  position: relative; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 28px; align-items: center;
  margin-top: 16px; padding: 24px 30px 26px; border-radius: 24px; color: #FFFFFF;
  background: linear-gradient(243deg, var(--kp-navy-1) 0%, var(--kp-navy-2) 52%, var(--kp-navy-3) 100%);
}
.kp-contact2 > *:not(.kp-contact2__wave) { position: relative; }
.kp-contact2__wave { position: absolute; left: 180px; bottom: -34px; width: 760px; height: 130px; max-width: none; display: block; opacity: 0.85; }
.kp-contact2__eyebrow { color: var(--kp-lime); font-size: 12px; font-weight: 800; letter-spacing: 0.24em; text-transform: uppercase; }
.kp-contact2__name { margin-top: 8px; color: #FFFFFF; font-size: 30px; font-weight: 800; line-height: 1.1; letter-spacing: -0.02em; }
.kp-contact2__text { margin-top: 6px; max-width: 470px; color: #DCE7F3; font-size: 16px; line-height: 1.35; }
.kp-contact2__pills { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
.kp-pill {
  display: flex; align-items: center; gap: 10px; padding: 8px 18px 8px 14px;
  border: 1.5px solid rgba(255, 255, 255, 0.55); border-radius: 999px;
  color: #FFFFFF; font-size: 19px; font-weight: 800; line-height: 1.2; white-space: nowrap;
}
.kp-pill .ico { color: #6FD35A; flex: none; }
.kp-pill--sm { font-size: 15px; }
.kp-qrs2 { display: flex; gap: 22px; align-items: flex-start; padding-left: 26px; border-left: 1px solid rgba(255, 255, 255, 0.22); }
.kp-qr2 { margin: 0; width: 128px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.kp-qr2__box { position: relative; display: block; padding: 8px; border-radius: 14px; background: #FFFFFF; }
/* только сам код: значок в центре в копии для PDF тоже становится <img> (svgToImg) — его не растягивать */
.kp-qr2__box > img { display: block; width: 112px; height: 112px; }
/* значок в центре QR: ~ 27 % стороны, ~ 6 % площади — у кода запас на ошибки «Q» (25 %), читается */
.kp-qr2__logo {
  position: absolute; left: 50%; top: 50%; width: 30px; height: 30px; margin: -15px 0 0 -15px;
  display: flex; align-items: center; justify-content: center;
  border: 3px solid #FFFFFF; border-radius: 50%; background: var(--kp-blue-dark); color: #FFFFFF;
}
.kp-qr2__logo--wa { background: #25D366; }
.kp-qr2 figcaption { color: #BCD0E6; font-size: 11px; line-height: 1.3; text-align: center; }
.kp-qr2 figcaption b { display: block; margin-bottom: 2px; color: #FFFFFF; font-size: 13px; }
.kp-contact__lines { display: flex; flex-direction: column; gap: 26px; max-width: 440px; margin-top: 10px; padding-bottom: 16px; }
.kp-line { position: relative; height: 30px; border-bottom: 1.5px solid rgba(255, 255, 255, 0.6); }
.kp-line span {
  position: absolute; left: 0; top: calc(100% + 5px);
  color: #BCD0E6; font-size: 10.5px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; white-space: nowrap;
}

/* ── 16. Оговорка ── */
.kp-note2 {
  position: relative; overflow: hidden; display: flex; align-items: center; gap: 16px;
  margin-top: 14px; padding: 16px 120px 16px 22px;
  border: 1px solid #E1E9F2; border-radius: 22px; background: linear-gradient(135deg, #EEF4FB, #F8FBFE);
}
.kp-note2__ic { display: flex; align-items: center; justify-content: center; flex: none; width: 40px; height: 40px; border-radius: 50%; background: #FFFFFF; color: #4F86C6; }
.kp-note2 p { color: var(--kp-text); font-size: 13px; line-height: 1.5; }
.kp-note2__cap { position: absolute; right: 24px; top: 50%; margin-top: -35px; color: #CBD9EA; }

/* Узкий лист (печать из браузера без масштаба, другой формат бумаги) — колонки друг под другом */
@container kp (max-width: 820px) {
  .kp-duo, .kp-about, .kp-prog, .kp-contact2, .kp-edu2 { grid-template-columns: minmax(0, 1fr); }
  .kp-keys__row, .kp-grant__row, .kp-facts2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .kp-risks, .kp-pay, .kp-pay__steps { grid-template-columns: minmax(0, 1fr); }
  .kp-when { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .kp-head__photo { left: auto; right: -160px; }
}
</style>
