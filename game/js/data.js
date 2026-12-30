// Все числа и тексты игры. Меняйте цены, людей и работу здесь, код трогать не нужно.
const DATA = {
  start: { money: 50000, hour: 7, day: 1, fuel: 2.5 },
  dayMinutes: 24, // сколько настоящих минут длятся игровые сутки

  items: {
    bread:  { name: 'Хлеб',            price: 1.2, food: 35, water: -4, energy: 0 },
    water:  { name: 'Минеральная вода', price: 1.5, food: 0,  water: 45, energy: 0 },
    kvas:   { name: 'Квас',            price: 1.8, food: 6,  water: 35, energy: 4 },
    sausage:{ name: 'Докторская',      price: 6.5, food: 60, water: -6, energy: 4 },
    coffee: { name: 'Кофе в стакане',  price: 2.0, food: 0,  water: 10, energy: 22, c: '#6b4326' },
    baton:  { name: 'Батон',           price: 1.4, food: 30, water: -3, energy: 0, c: '#d09a4c' },
    bun:    { name: 'Булочка с маком', price: 0.8, food: 16, water: -2, energy: 3, c: '#a9682f' },
    pie:    { name: 'Пирожок с картошкой', price: 1.0, food: 22, water: -2, energy: 2, c: '#c98a4a' },
    apple:  { name: 'Яблоко',          price: 0.5, food: 8,  water: 8,  energy: 2, c: '#c0392b' },
    tomato: { name: 'Помидор',         price: 0.6, food: 7,  water: 10, energy: 0, c: '#d9463a' },
    cucumber:{ name: 'Огурец',         price: 0.4, food: 4,  water: 12, energy: 0, c: '#5f9a58' },
    choco:  { name: 'Шоколад',         price: 2.4, food: 14, water: -2, energy: 16, c: '#7a3b1d' },
    sticks: { name: 'Кукурузные палочки', price: 1.1, food: 12, water: -3, energy: 4, c: '#f0c93a' },
    seeds:  { name: 'Семечки',         price: 0.5, food: 7,  water: -4, energy: 2, c: '#2b2d30' },
    lemon:  { name: 'Лимонад',         price: 1.3, food: 3,  water: 32, energy: 6, c: '#e8a13a' },
    milk:   { name: 'Молоко',          price: 1.6, food: 14, water: 28, energy: 4, c: '#f4f1e8' },
    icecream:{ name: 'Пломбир в стаканчике', price: 1.0, food: 10, water: 6, energy: 8, c: '#e9f1f5' },
    fruitice:{ name: 'Фруктовый лёд',  price: 0.6, food: 3,  water: 14, energy: 4, c: '#e58fa8' },
    cheese: { name: 'Сыр',             price: 4.2, food: 42, water: -5, energy: 4, c: '#f0c64a' },
    hotdog: { name: 'Хот-дог',         price: 2.6, food: 34, water: -4, energy: 5, c: '#c8571b' },
    can:    { name: 'Канистра бензина, 5 л', price: 7.5, tool: 'Залить в дороге, когда бак пустой. Для мотоцикла уже с маслом.', c: '#4c6a3a' },
    oil:    { name: 'Масло для мотора', price: 4, pack: 10, unit: '× 0,1 л', part: true, note: 'Мешать с бензином: 40 граммов на литр. Льётся в меню мотоцикла.' },
    plug:   { name: 'Свечи, пара',     price: 9.0, part: true },
    chain:  { name: 'Цепь',            price: 28,  part: true },
    tyres:  { name: 'Покрышки, пара',  price: 46,  part: true },
    carbkit:{ name: 'Ремкомплект карбюратора', price: 14, part: true },
    piston: { name: 'Поршневая',       price: 38,  part: true },
    rod:    { name: 'Удочка бамбуковая', price: 6, tool: 'До 9 метров, на поплавок.', c: '#c79a4e' },
    rod2:   { name: 'Удочка с катушкой', price: 24, tool: 'До 19 метров, на поплавок. Леска крепче.', c: '#1e2226' },
    rod3:   { name: 'Спиннинг',        price: 32,  tool: 'До 23 метров, на блесну. Для щуки и окуня.', c: '#214f86' },
    lure:   { name: 'Блесна',          price: 2.5, tool: 'Для спиннинга. Рыба может её утащить.', c: '#b9bfc2' },
    dough:  { name: 'Хлеб для рыбы',   price: 0,   tool: 'Наживка из буханки: 10 катышков.', c: '#d9b97a' },
    worm:   { name: 'Черви',           price: 0,   tool: 'Наживка. Копать у воды или в куче за домом.' }
  },
  shop: { open: 8, close: 20, sec: { // отделы продуктового; полки с такими же именами стоят в зале
    bread: { name: 'Хлеб и выпечка', stock: ['bread', 'baton', 'bun', 'pie'] },
    veg:   { name: 'Овощи и фрукты', stock: ['apple', 'tomato', 'cucumber'] },
    sweet: { name: 'Сладкое', stock: ['choco', 'sticks', 'seeds'] },
    drink: { name: 'Напитки', stock: ['water', 'kvas', 'lemon', 'milk', 'coffee'] },
    ice:   { name: 'Мороженое', stock: ['icecream', 'fruitice'] },
    meat:  { name: 'Колбаса и сыр', stock: ['sausage', 'cheese'] } } },
  tech: { stock: ['oil', 'plug', 'chain', 'tyres', 'carbkit', 'piston', 'can', 'rod', 'rod2', 'rod3', 'lure'] },
  kiosk: { stock: ['hotdog', 'coffee', 'water', 'lemon', 'choco', 'can', 'oil'] }, // работает круглые сутки
  sto: { open: 8, close: 20, part: 1.1, work: 6, tow: 12, wash: { moto: 3, car: 5 }, tune: {
    mp: { name: 'Форсировать мотор', price: 90, note: 'ИЖ тянет сильнее на 14%.' },
    mb: { name: 'Хорошие тормозные колодки', price: 35, note: 'ИЖ тормозит резче.' },
    cp: { name: 'Чип-тюнинг', price: 120, note: 'Все твои машины тянут сильнее на 14%.', car: true },
    cb: { name: 'Спортивные тормоза', price: 60, note: 'Все твои машины тормозят резче.', car: true } } },

  // Ремонт: km - на сколько хватает детали, steps - что делать руками, field - можно ли чинить в дороге
  repairs: {
    // dead: при износе до 3% мотор не заведётся вообще
    plugs: { name: 'Свечи', dead: 'Свечи сгорели, искры нет.', item: 'plug', km: 26, field: true, bad: 'Нагар, мотор плохо тянет и трудно заводится.', steps: ['Выкрутить старые свечи', 'Вкрутить новую левую', 'Вкрутить новую правую'] },
    chain: { name: 'Цепь', item: 'chain', km: 34, bad: 'Вытянулась и проскакивает. Может порваться.', steps: ['Ослабить заднюю ось', 'Снять старую цепь', 'Надеть новую цепь', 'Натянуть цепь'] },
    tyres: { name: 'Покрышки', item: 'tyres', km: 45, bad: 'Лысые: плохо тормозят и скользят.', steps: ['Снять переднее колесо', 'Надеть новую покрышку', 'Поставить переднее колесо', 'Снять заднее колесо', 'Надеть новую покрышку', 'Поставить заднее колесо'] },
    piston: { name: 'Поршневая', dead: 'Поршни прихватило, мотор не заводится.', item: 'piston', km: 80, bad: 'Компрессии почти нет: слабо тянет, плохо заводится.', steps: ['Снять головки цилиндров', 'Снять цилиндры', 'Вынуть старые поршни', 'Поставить новые поршни', 'Поставить цилиндры', 'Затянуть головки'] },
    carb:  { name: 'Карбюратор', dead: 'Карбюратор забит наглухо, бензин не идёт.', item: 'carbkit', km: 30, bad: 'Забит: мало мощности, много бензина.', steps: ['Снять карбюратор', 'Промыть жиклёры', 'Поменять прокладки', 'Поставить карбюратор'] }
  },

  // Рыба: шанс, вес от и до в кг, цена за кг, сила рывков; dawn - чаще клюёт на заре
  fish: { // bait - что берёт, dep - с какой глубины, nib - как ведёт поплавок
    crucian: { name: 'Карась', chance: 40, kg: [0.15, 0.7], price: 4.5, power: 0.35, color: '#c79a3e', back: '#8a6526', nib: 'dip', bait: { worm: 1, dough: 1.2 }, tip: 'Берёт на червя и хлеб, у самого берега.' },
    roach:   { name: 'Плотва', chance: 34, kg: [0.06, 0.35], price: 3.5, power: 0.25, color: '#b9c0c0', back: '#55645f', belly: '#f1f0ea', fin: '#c8452c', body: [.82, .9], nib: 'dip', bait: { worm: .9, dough: 1.4 }, tip: 'Мелкая и шустрая, любит хлеб. Годится на живца.' },
    perch:   { name: 'Окунь',  chance: 28, kg: [0.1, 0.6],  price: 5.5, power: 0.5,  color: '#8d9a46', back: '#4a5528', fin: '#d0562a', nib: 'dip', bait: { worm: 1, live: .8, lure: 1.7 }, tip: 'Полосатый. Червь или блесна.' },
    tench:   { name: 'Линь',   chance: 12, kg: [0.3, 1.8],  price: 6.0, power: 0.6,  color: '#6b6a2c', back: '#3c4220', belly: '#c9a950', fin: '#3f4526', body: [.92, 1.1], dep: .7, nib: 'lift', bait: { worm: 1.1, dough: .5 }, tip: 'Кладёт поплавок на бок. Поглубже, на червя.' },
    carp:    { name: 'Карп',   chance: 14, kg: [1.0, 5.5],  price: 5.0, power: 0.8,  color: '#b07c30', back: '#6e4a1e', dep: .9, dawn: 2, nib: 'run', bait: { worm: .5, dough: 1.8 }, tip: 'Ведёт поплавок в сторону. Хлеб, на заре.' },
    pike:    { name: 'Щука',   chance: 9,  kg: [1.0, 6.0],  price: 6.5, power: 1.0,  color: '#66804a', back: '#3b4c2a', belly: '#e6e3c4', fin: '#a8683a', body: [.62, .95], dawn: 2.2, nib: 'dip', bait: { worm: .05, live: 4, lure: 2.4 }, tip: 'Блесна или живец. Сильная, береги леску.' },
    som:     { name: 'Сом',    chance: 3,  kg: [3.0, 14.0], price: 7.0, power: 1.25, color: '#4b4a44', back: '#2c2c2a', belly: '#cfc8b4', fin: '#3a3833', body: [.72, 1.35], dep: 1.1, night: 5, nib: 'run', bait: { worm: .3, live: 3, lure: .3 }, tip: 'Ночью, на глубине, на живца. Самый сильный.' },
    boot:    { name: 'Старый сапог', chance: 2.5, kg: [0.8, 0.8], price: 0, power: 0.1, color: '#2b2522', junk: true, nib: 'dip', bait: { worm: 1, dough: 1, live: 1, lure: 1 } }
  },
  worms: 6,

  fuel: { price: 1.15, tank: 18, pourPerSec: 1.4 },

  oil: { norm: 0.04, lean: 0.015, rich: 0.055, black: 0.10, pumpPrice: 0.6 }, // литров масла на литр бензина; цена у Степана за 0,1 л

  wood: { pay: 1.6, perDay: 12, energy: 1.6 },

  post: {
    open: 8, close: 19, base: 5, perKm: 14,
    targets: [
      { id: 'azs',    name: 'Степану на АЗС',        x: 288, z: 9 },
      { id: 'farm',   name: 'на ферму',              x: 276, z: 186 },
      { id: 'fap', name: 'в ФАП, фельдшеру',      x: -199, z: 526 },
      { id: 'forest', name: 'леснику у опушки',      x: -368, z: -262 },
      { id: 'bees',   name: 'на пасеку',             x: 168, z: -384 }
    ]
  },

  // Потребности: сколько процентов уходит за игровой час
  needs: { food: 3.6, water: 5.0, energy: 4.2 },
  needsFull: true, // шкалы всегда полные, не тратятся; по просьбе автора, пока он не скажет вернуть (false)

  moto: {
    name: 'ИЖ Юпитер-5', idleRpm: 1830, redline: 6100, wheelR: 0.32, wheelbase: 1.42,
    gears: [0, 15.5, 9.2, 6.2, 4.55],
    solo:    { mass: 330, cda: 0.60, lat: 7.6, drive: 0.80 },
    sidecar: { mass: 450, cda: 0.83, lat: 5.6, drive: 0.60 },
    // характер: tq [тяга на низах, обороты пика, спад], fly - маховик, st - отзывчивость руля, gyro - тяжесть руля на скорости, ln - скорость наклона,
    // br - тормоза, eb - торможение мотором, tail - размах заноса на мокром, sus - мягкость подвески, gr - сцепление шин, wetK - сколько теряют на мокром
    ph: { tq: [.6, 4000, .2], fly: .085, st: 5.2, gyro: .02, ln: 4, br: 7.4, eb: 1.15, tail: .2, sus: .9, gr: { asphalt: .97, dirt: .78, grass: .55 }, wetK: { asphalt: .24, dirt: .42, grass: .46 },
      about: 'Тяжёлый и спокойный: тянет с самых низов, держит прямую, поворачивает неспешно.' },
    peakTorque: 66, litresPer100: 45 /* мир сжат, поэтому расход увеличен */, paint: 40
  },

  people: [
    { id: 'panas', name: 'Дед Панас', coat: '#5b6b4a', pants: '#3b3a3a', hair: '#d9d5cc', hat: '#6b5a3c',
      home: [21, -21], plan: [[6.5, 17.5, -13.2], [20, null]],
      lines: ['Дров на зиму мало. Берись за топор, заплачу за каждое полено.', 'Мотоцикл твой ещё мой кум собирал. Береги свечи и цепь.', 'На повороте за АЗС не гони, там гравий.'] },
    { id: 'olya', name: 'Оля', coat: '#e8e4da', pants: '#46506b', hair: '#7a3b1d', skirt: true,
      stay: true,
      home: [55.6, 25.45], face: 0, plan: [[8, 55.6, 25.45], [20, null]], lines: ['Хлеб утренний, ещё тёплый.', 'Бери с полок что надо, а платить ко мне.', 'Мороженое только привезли, пока не растаяло!'] },
    { id: 'ihor', name: 'Игорь', coat: '#c8571b', pants: '#2b2f38', hair: '#3a2a1c', stay: true,
      home: [215.6, 25.05], face: 0, plan: [[8, 215.6, 25.05], [20, null]], lines: ['Свечи, цепи, покрышки, всё родное.', 'Канистру с собой вози. На трассе спасибо скажешь.', 'Сам не хочешь крутить, СТО на этой же улице, у Василя.'] },
    { id: 'vasyl', name: 'Василь', coat: '#1f5fae', pants: '#1f3f6e', hair: '#5a4128', hat: '#1f3f6e', stay: true,
      home: [241.8, 15.9], face: 0, plan: [[8, 241.8, 15.9], [20, null]], lines: ['Загоняй к воротам, посмотрим.', 'Мотор стучит? Значит, живой ещё.', 'Тормоза сделаем, а голову сам береги.'] },
    { id: 'lyuba', name: 'Люба', coat: '#2f5f9e', pants: '#2b2f3f', hair: '#2e211a', skirt: true,
      home: [97, 21], plan: [[7.7, 93, 14.6], [19.3, null]], lines: ['Машина с почтой сломалась, а посылки лежат. Выручай!'] },
    { id: 'maryna', name: 'Марина', coat: '#c9607a', pants: '#2e3442', hair: '#1f1714', skirt: true, stay: true,
      home: [76, 25.9], face: 0, plan: [[8, 76, 25.9], [20, null]], lines: ['Меряй сколько хочешь, за примерку денег не беру.', 'Шлем бери обязательно. Голова одна.', 'Кеды привезли вчера, твой размер есть.'] },
    { id: 'stepan', name: 'Степан', coat: '#c2571a', pants: '#33383f', hair: '#3a2a1c', hat: '#2b3b55',
      home: [306, 24], plan: [[0, 302, 14.6]], lines: ['На литр бензина сорок граммов масла. Перельёшь, задымит, как паровоз!', 'Пистолет сам снимай, сам вешай. Деньги счётчик считает.', 'Шестнадцатый километр дождём размыло, осторожнее.'] },
    { id: 'halya', name: 'Баба Галя', coat: '#8d3a5c', pants: '#4a4350', hair: '#e5e1d8', skirt: true, scarf: '#d9a62e',
      home: [-57, -21], plan: [[6, -44, 7.5], [9, 90, 13.5], [11, -14, 7.4], [17, -57, -12], [21, null]],
      lines: ['Ты хоть завтракал сегодня?', 'Вода в колодце хорошая, пей на здоровье.', 'Опять тарахтеть будешь под окнами!'] },
    { id: 'mykola', name: 'Микола', coat: '#3f5d6e', pants: '#2e2e33', hair: '#5a4128',
      home: [-95, 21], plan: [[7, 22, 9], [10, 120, -8], [16, 88, 12.5], [18.5, -95, 12], [22, null]],
      lines: ['Автобус обещали в восемь. Восемь было вчера.', 'Без коляски он под сто шестьдесят идёт, сам видел.', 'На трассе за лесом самый ровный асфальт.'] },
    { id: 'taras', name: 'Тарас', coat: '#d8b32b', pants: '#37527a', hair: '#b98a45', kid: true,
      home: [-20, 21], plan: [[7.5, 26, 7], [13, -70, 62], [18, -20, 10], [21, null]],
      lines: ['Дашь прокатиться в коляске?', 'На пруду карпы вот такие! На заре лучше всего клюёт.', 'Червей у вас за домом полно, в куче.'] }
  ]
};
DATA.moto.wear = Object.fromEntries(Object.entries(DATA.repairs).map(([k, r]) => [k, r.km]));
DATA.moto.oil = DATA.oil;
DATA.moto.dead = Object.fromEntries(Object.entries(DATA.repairs).filter(([, r]) => r.dead).map(([k, r]) => [k, r.dead]));
