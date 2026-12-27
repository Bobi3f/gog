// Все числа и тексты игры. Меняйте цены, людей и работу здесь, код трогать не нужно.
const DATA = {
  start: { money: 50, hour: 7, day: 1, fuel: 2.5 },
  dayMinutes: 24, // сколько настоящих минут длятся игровые сутки

  items: {
    bread:  { name: 'Хлеб',            price: 1.2, food: 35, water: -4, energy: 0 },
    water:  { name: 'Минеральная вода', price: 1.5, food: 0,  water: 45, energy: 0 },
    kvas:   { name: 'Квас',            price: 1.8, food: 6,  water: 35, energy: 4 },
    sausage:{ name: 'Докторская',      price: 6.5, food: 60, water: -6, energy: 4 },
    coffee: { name: 'Кофе в стакане',  price: 2.0, food: 0,  water: 10, energy: 22 },
    plug:   { name: 'Свечи, пара',     price: 9.0, part: true },
    chain:  { name: 'Цепь',            price: 28,  part: true },
    tyres:  { name: 'Покрышки, пара',  price: 46,  part: true },
    carbkit:{ name: 'Ремкомплект карбюратора', price: 14, part: true },
    rod:    { name: 'Удочка',          price: 15,  tool: 'Рыбачить можно с мостков на пруду.' },
    worm:   { name: 'Черви',           price: 0,   tool: 'Наживка. Копать у навозной кучи за домом.' }
  },
  shop: { open: 8, close: 20, stock: ['bread', 'water', 'kvas', 'sausage', 'coffee', 'rod', 'plug', 'chain', 'tyres', 'carbkit'] },

  // Ремонт: km - на сколько хватает детали, steps - что делать руками, field - можно ли чинить в дороге
  repairs: {
    plugs: { name: 'Свечи', item: 'plug', km: 26, field: true, bad: 'Нагар, мотор плохо тянет и трудно заводится.', steps: ['Выкрутить старые свечи', 'Вкрутить новую левую', 'Вкрутить новую правую'] },
    chain: { name: 'Цепь', item: 'chain', km: 34, bad: 'Вытянулась и проскакивает. Может порваться.', steps: ['Ослабить заднюю ось', 'Снять старую цепь', 'Надеть новую цепь', 'Натянуть цепь'] },
    tyres: { name: 'Покрышки', item: 'tyres', km: 45, bad: 'Лысые: плохо тормозят и скользят.', steps: ['Снять переднее колесо', 'Надеть новую покрышку', 'Поставить переднее колесо', 'Снять заднее колесо', 'Надеть новую покрышку', 'Поставить заднее колесо'] },
    carb:  { name: 'Карбюратор', item: 'carbkit', km: 30, bad: 'Забит: мало мощности, много бензина.', steps: ['Снять карбюратор', 'Промыть жиклёры', 'Поменять прокладки', 'Поставить карбюратор'] }
  },

  // Рыба: шанс, вес от и до в кг, цена за кг, сила рывков; dawn - чаще клюёт на заре
  fish: {
    crucian: { name: 'Карась', chance: 50, kg: [0.15, 0.7], price: 4.5, power: 0.35, color: '#c79a3e' },
    perch:   { name: 'Окунь',  chance: 28, kg: [0.1, 0.6],  price: 5.5, power: 0.5,  color: '#7d8a3c' },
    carp:    { name: 'Карп',   chance: 14, kg: [1.0, 4.5],  price: 5.0, power: 0.8,  color: '#a9762f', dawn: 2 },
    pike:    { name: 'Щука',   chance: 6,  kg: [1.2, 5.0],  price: 6.5, power: 1.0,  color: '#5f7347', dawn: 2.5 },
    boot:    { name: 'Старый сапог', chance: 4, kg: [0.8, 0.8], price: 0, power: 0.1, color: '#2b2522', junk: true }
  },
  worms: 6,

  fuel: { price: 1.15, tank: 18, pourPerSec: 1.4 },

  wood: { pay: 1.6, perDay: 12, energy: 1.6 },

  post: {
    open: 8, close: 19, base: 5, perKm: 14,
    targets: [
      { id: 'azs',    name: 'Степану на АЗС',        x: 288, z: 9 },
      { id: 'farm',   name: 'на ферму',              x: 276, z: 186 },
      { id: 'church', name: 'в церковь',             x: -124, z: 34 },
      { id: 'forest', name: 'леснику у опушки',      x: -368, z: -262 },
      { id: 'bees',   name: 'на пасеку',             x: 168, z: -384 }
    ]
  },

  // Потребности: сколько процентов уходит за игровой час
  needs: { food: 3.6, water: 5.0, energy: 4.2 },

  moto: {
    name: 'Ю-5М', idleRpm: 1830, redline: 6100, wheelR: 0.32, wheelbase: 1.42,
    gears: [0, 15.5, 9.2, 6.2, 4.55],
    solo:    { mass: 330, cda: 0.60, lat: 7.6 },
    sidecar: { mass: 450, cda: 0.83, lat: 5.6 },
    peakTorque: 66, litresPer100: 45 /* мир сжат, поэтому расход увеличен */, paint: 40
  },

  people: [
    { id: 'panas', name: 'Дед Панас', coat: '#5b6b4a', pants: '#3b3a3a', hair: '#d9d5cc', hat: '#6b5a3c',
      home: [21, -21], plan: [[6.5, 17.5, -13.2], [20, null]],
      lines: ['Дров на зиму мало. Берись за топор, заплачу за каждое полено.', 'Мотоцикл твой ещё мой кум собирал. Береги свечи и цепь.', 'На повороте за АЗС не гони, там гравий.'] },
    { id: 'olya', name: 'Оля', coat: '#e8e4da', pants: '#46506b', hair: '#7a3b1d', skirt: true,
      home: [57, 21], plan: [[7.8, 55, 19.35], [20.2, null]], lines: ['Хлеб утренний, ещё тёплый.', 'Свечи для Ю-5М тоже есть, под прилавком.'] },
    { id: 'lyuba', name: 'Люба', coat: '#2f5f9e', pants: '#2b2f3f', hair: '#2e211a', skirt: true,
      home: [97, 21], plan: [[7.7, 93, 14.6], [19.3, null]], lines: ['Машина с почтой сломалась, а посылки лежат. Выручай!'] },
    { id: 'stepan', name: 'Степан', coat: '#c2571a', pants: '#33383f', hair: '#3a2a1c', hat: '#2b3b55',
      home: [306, 24], plan: [[0, 302, 14.6]], lines: ['Пистолет сам снимай, сам вешай. Деньги счётчик считает.', 'Шестнадцатый километр дождём размыло, осторожнее.'] },
    { id: 'halya', name: 'Баба Галя', coat: '#8d3a5c', pants: '#4a4350', hair: '#e5e1d8', skirt: true, scarf: '#d9a62e',
      home: [-57, -21], plan: [[6, -44, 7.5], [9, 53, 13.5], [11, -14, 7.4], [17, -57, -12], [21, null]],
      lines: ['Ты хоть завтракал сегодня?', 'Вода в колодце хорошая, пей на здоровье.', 'Опять тарахтеть будешь под окнами!'] },
    { id: 'mykola', name: 'Микола', coat: '#3f5d6e', pants: '#2e2e33', hair: '#5a4128',
      home: [-95, 21], plan: [[7, 22, 9], [10, 120, -8], [16, 53, 12.5], [18.5, -95, 12], [22, null]],
      lines: ['Автобус обещали в восемь. Восемь было вчера.', 'Без коляски он под сто шестьдесят идёт, сам видел.', 'На трассе за лесом самый ровный асфальт.'] },
    { id: 'taras', name: 'Тарас', coat: '#d8b32b', pants: '#37527a', hair: '#b98a45', kid: true,
      home: [-20, 21], plan: [[7.5, 26, 7], [13, -70, 62], [18, -20, 10], [21, null]],
      lines: ['Дашь прокатиться в коляске?', 'На пруду карпы вот такие! На заре лучше всего клюёт.', 'Червей у вас за домом полно, в куче.'] }
  ]
};
DATA.moto.wear = Object.fromEntries(Object.entries(DATA.repairs).map(([k, r]) => [k, r.km]));
