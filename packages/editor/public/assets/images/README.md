1. Полный список папок и файлов
Корень: packages/editor/public/assets/

text
assets/
├── models/                          ← GLB
│   ├── hips/
│   │   └── 1.glb
│   ├── torso/
│   │   └── 1.glb
│   ├── neck/
│   │   └── 1.glb
│   ├── head/
│   │   └── 1.glb
│   ├── upper_arm/
│   │   ├── 1.glb
│   │   └── 2.glb
│   ├── forearm/
│   │   └── 1.glb
│   ├── hand/
│   │   └── 1.glb
│   ├── thigh/
│   │   └── 1.glb
│   ├── shin/
│   │   └── 1.glb
│   ├── foot/
│   │   └── 1.glb
│   ├── weapon/
│   │   └── 1.glb
│   ├── helmet/
│   │   └── 1.glb
│   ├── armor/
│   │   └── 1.glb
│   ├── accessory/
│   │   └── 1.glb
│   ├── effect/
│   │   └── 1.glb
│   └── manifest.json               ← генерируется скриптом
│
└── images/                          ← PNG-превью (генерируются скриптом)
    ├── hips/1.png
    ├── torso/1.png
    ├── neck/1.png
    ├── head/1.png
    ├── upper_arm/1.png
    ├── upper_arm/2.png
    ├── forearm/1.png
    ├── hand/1.png
    ├── thigh/1.png
    ├── shin/1.png
    ├── foot/1.png
    ├── weapon/1.png
    ├── helmet/1.png
    ├── armor/1.png
    ├── accessory/1.png
    └── effect/1.png
Правила:

<папка> = <slot.type> из конфига. Имена папок фиксированные, совпадают с type в bodyPartDefaults.ts.

<n>.glb — номер варианта, начиная с 1. Порядок в галерее — сортировка по имени файла.

<n>.png — превью для <n>.glb с тем же номером.

Одно имя папки может использоваться несколькими слотами — например, upper_arm/ используется и для левого, и для правого плеча. head/ — только для головы. weapon/ — для слота weapon, если у него type = 'weapon'.

Полная таблица «слот → type → папка»:

Слот (BodySlot)	type = папка	Описание
hips	hips	Таз (корень скелета)
torso	torso	Торс
neck	neck	Шея
head	head	Голова
left_upper_arm	upper_arm	Левое плечо
left_forearm	forearm	Левое предплечье
left_hand	hand	Левая кисть
right_upper_arm	upper_arm	Правое плечо
right_forearm	forearm	Правое предплечье
right_hand	hand	Правая кисть
left_thigh	thigh	Левое бедро
left_shin	shin	Левая голень
left_foot	foot	Левая стопа
right_thigh	thigh	Правое бедро
right_shin	shin	Правая голень
right_foot	foot	Правая стопа
weapon	weapon	Оружие
helmet	helmet	Шлем
armor	armor	Броня
accessory	accessory	Аксессуар
effect	effect	Эффект
Если хотите отдельные папки для левых и правых (например, left_upper_arm/ и right_upper_arm/), скажите — это одна строка в bodyPartDefaults.ts (type: 'left_upper_arm'). Но по умолчанию одна папка на тип, чтобы не дублировать модели (левое плечо = правое плечо зеркально; если хочется асимметрии — используйте разные <n>.glb и вручную меняйте path в