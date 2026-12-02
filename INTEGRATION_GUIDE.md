# Aqyl Keleshek USD (ГОНС, долларовый) — интеграция расчёта

Калькулятор государственного образовательного накопительного страхования «Aqyl Keleshek USD».
Эталон — книга актуариев `Копия Aqyl Invest USD.xlsm`. Ядро `src/core/` — ТО ЖЕ, что у тенгового
`calc-aqyl-keleshek-vue`: продукты различаются только `src/config/product.js` (ставка по сроку
2,15…3,5 %, предельный возраст 80, курс для минимального взноса, формулы двух итоговых ячеек).

> ⚠️ **Книга USD считает все суммы в тенге** (подписи «тенге», МРП и СОК — в тенге). Курс доллара
> (`'Данные страхователя'!J9`) в расчёт не входит — им книга только переводит минимальный взнос
> в доллары (H26 = ROUNDUP(H25/J9; 0)). Поэтому ядро получает и отдаёт ТЕНГЕ; доллары —
> пересчёт для показа (`usdRate` во входе → `result.usd`, `minPremiumUsd`).

Устроен так же, как
`calc-saqtau-senim-vue` и `calc-saqtau-invest-vue`: Vue-интерфейс + **чистое ядро** `src/core/`,
которое без изменений исполняет и сайт, и онлайн-заявление (Java/Jmix через GraalJS).

## 1. Где что лежит

| Файл | Что внутри |
|---|---|
| `src/core/api.js` | **единственная точка входа**: `calculate`, `calculateJson`, `validate`, `getProductConfig` |
| `src/core/excel.js` | функции Excel в точной семантике: DATE с переполнением, EDATE, EOMONTH, DATEDIF "m", YEARFRAC базис 0, ROUND/ROUNDUP |
| `src/core/actuarial.js` | коммутационные таблицы «смерть + инвалидность» и «смерть», линейная интерполяция по дробному возрасту |
| `src/core/calculator.js` | лист «Расчет»: тариф, СС, разбивка взноса, резервы по годовщинам |
| `src/core/schedule.js` | «Данные с расч» и приложения: срок, СОК, график по 31.12, премии государства, выкупные, график взносов |
| `src/config/product.js` | параметры продукта с адресами ячеек книги (ставки, МРП, минимумы, категории) |
| `src/config/tables.js` | вероятности смерти и инвалидности (дословно из книги) |
| `tools/compare-oracle.mjs` | сверка ядра с книгой Excel (фикстура `tools/fixtures/oracle-grid.json`) |
| `tools/oracle/` | как заново снять эталон из новой версии книги (LibreOffice) |

## 2. Запуск

```bash
npm install
npm run dev          # сайт
npm run build        # dist/ — сайт
npm run build:core   # dist-core/gons-usd-core.js — ядро для GraalJS (IIFE, глобальный GonsUsdCore)
npm run test:core    # чистота ядра + сверка с Excel
```

## 3. Вход

```js
{
  today?: 'YYYY-MM-DD',          // дата расчёта; без неё — сегодня. От неё зависит ВСЁ (возраст, даты графика)
  dob: 'YYYY-MM-DD',             // дата рождения РОДИТЕЛЯ (застрахованный = страхователь)
  gender: 'male' | 'female',     // пол родителя
  childDob: 'YYYY-MM-DD',        // дата рождения ребёнка (< 18 лет)
  sok: boolean,                  // участие в стартовом образовательном капитале (по умолчанию в книге — Да)
  benefitCategory: 'none' | 'orphan' | 'large_family' | 'other_susn',
  payoutYear: number,            // прогнозная выплата: год
  payoutMonth: number,           //                     месяц 1..12
  frequency: 'annual' | 'semiannual' | 'quarterly' | 'monthly' | 'single',
  premium: number,               // взнос за ОДИН платёж, ₸ (в тенге — как в книге; USD переводит UI)
  underwritingCoef?: number,     // коэффициент андеррайтинга, по умолчанию 1
  usdRate?: number,              // курс ₸ за $1 — только для долларовых эквивалентов в ответе
}
```

Срок не вводится: он считается от `today` до (год, месяц выплаты), 3..20 лет, может быть дробным.

## 4. Выход

```js
{ ok: true, errors: [], result: {
  sumAssured,            // СС без господдержки ('Данные с расч'!P18)
  totalPayout,           // к оплате обучения, G20
  totalPremiums,         // взносы за срок, G22
  stateContribution,     // доплата государства = премии + СОК, G23
  companyContribution,   // доплата компании, G24
  stateBonusTotal, stateBonusRate, interestRate,   // interestRate — ставка по сроку (Расчет!C2)
  minPremium, minPremiumUsd,                       // H25 (₸) и H26 = ROUNDUP(H25/курс) ($)
  usdRate, usd: { premium, totalPremiums, sumAssured, totalPayout, stateContribution, companyContribution, sok },
  sok: { participates, date, amount },
  deathPremium, disabilityPremium,         // разбивка взноса, F41 / F43
  term, termYears, termMonths, contractStart, contractEnd, periodEnd,
  schedule: [{ row, date, reserve, stateBonusWithIncome, sok, total,
               stateBonusDate, stateBonus, anniversary, surrender, reducedSA }],
  surrenderTable: [{ anniversary, surrender, reducedSA }],
  payments: [{ no, date, amount }], paymentsTotal, paymentsCheck,
  actuarial: { Ax_n, ax_t, BP, perPaymentRate, ... },
}}
```
Деньги — сырые числа, как в ячейках книги (резервы и суммы графика уже округлены до тенге, премии государства — нет). Форматирование — у потребителя.

## 5. Ошибки — кодами

`{ ok: false, errors: [{ code, params }], result: null }`

| Код | Когда |
|---|---|
| `dobRequired`, `dobInvalid`, `parentMinAge` | дата рождения родителя; родителю < 18 лет |
| `genderRequired` | пол |
| `childDobRequired`, `childDobInvalid`, `childMaxAge` | дата рождения ребёнка; ребёнку ≥ 18 лет |
| `categoryInvalid`, `frequencyRequired`, `payoutRequired` | не выбрано |
| `termRange` | срок вне 3..20 лет (`params.min/max/years/months`) |
| `exitAgeExceeds` | INT(возраст родителя + срок) ≥ 80 — в книге #ЗНАЧ! (у USD предельный возраст 80) |
| `premiumRequired` | взнос ≤ 0 |
| `minPremium` | при участии в СОК взнос ниже минимума (`params.frequency` — ключ, `params.min` — число) |
| `sokDateUndefined` | ребёнку 6+ лет и дата расчёта в январе–июне — в книге дата СОК пустая (вопрос к актуариям) |
| `badInput`, `internal` | битый JSON / сбой расчёта (из `calculateJson`) |

## 6. GraalJS

```java
context.eval("js", Files.readString(Path.of("gons-usd-core.js")));
String out = context.eval("js", "GonsUsdCore.calculateJson")
    .execute(inputsJson).asString();
```
На вход и выход — строка JSON. Для тестов заявления передавайте `today`, иначе ожидаемые суммы будут зависеть от дня прогона.

## 7. Что менять при смене тарифов

- `src/config/product.js` — ставки по сроку, МРП (**ежегодно!**), индексация, ставки премии государства, СОК, минимумы.
- Курс НБРК для сайта — `public/usd-rate.json`, его обновляет задача `update_usd_rate` в `.gitlab-ci.yml` (как у Saqtau Invest).
- `src/config/tables.js` — вероятности (только при новых таблицах).
- После правки: `npm run test:core`. Если поменялась сама книга — снять новый эталон (`tools/oracle/README.md`).
