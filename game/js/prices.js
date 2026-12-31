// Все цены и заработки в одном месте, доллары. Меняй числа здесь.
{
  Object.assign(DATA.items, { // чего раньше не было
    meat: { name: 'Мясо', food: 45, water: -4, energy: 8, c: '#b5473c' }, potato: { name: 'Картофель', food: 18, water: 2, energy: 4, c: '#b98f58' }, eggs: { name: 'Яйца', food: 30, water: 2, energy: 5, c: '#efe3cf' } });
  DATA.shop.sec.meat.stock.push('meat', 'eggs', 'potato');
  const P = { // магазины и киоск
    bread: 25, baton: 28, bun: 15, pie: 22, apple: 30, tomato: 28, cucumber: 24, orange: 35, carrot: 15, choco: 45, sticks: 26, seeds: 15, water: 10, kvas: 25, lemon: 25, milk: 35, coffee: 30, icecream: 25, fruitice: 16, sausage: 95, cheese: 70, meat: 120, potato: 20, eggs: 40, hotdog: 50, cig: 60, beer: 40, beer2: 45,
    egg: 6, flour: 60, oilb: 70,
    can: 30, oil: 60, plug: 120, chain: 400, tyres: 900, carbkit: 250, piston: 800, rod: 100, rod2: 350, rod3: 500, lure: 30 };
  // спрос: каждый день цены еды и бензина чуть другие, но у всех игроков одинаковые
  const day = Math.floor(Date.now() / 864e5), dem = k => { let h = day; for (const c of k) h = h * 31 + c.charCodeAt(0) | 0; return .88 + .24 * rng(h >>> 0)(); };
  for (const k in P) { const t = DATA.items[k]; t.base = P[k]; t.price = t.food ? Math.max(1, Math.round(P[k] * dem(k))) : P[k]; } for (const k in DATA.sprays) DATA.items['sp_' + k].price = 80;
  const W = { helmet: 600, jacket: 900, gloves: 180, shirt: 120, shorts: 150, pants: 300, cap: 100, glasses: 200, shoes: 450 }; for (const k in W) DATA.wear[k].price = W[k];
  const S = { vysh: 800, sport: 650, biker: 1000, sailor: 450, camo: 750, mech: 500, beach: 550, fest: 950 }; for (const k in S) DATA.skins[k].price = S[k];
  DATA.fuel.price = Math.round(4.2 * dem('fuel') * 100) / 100; DATA.oil.pumpPrice = 5; DATA.moto.paint = 600; DATA.tow = DATA.car.tow = 200;
  Object.assign(DATA.sto, { work: 100, tow: 200, wash: { moto: 40, car: 80 } }); for (const [k, v] of [['mp', 1500], ['mb', 600], ['cp', 2000], ['cb', 1200]]) DATA.sto.tune[k].price = v;
  Object.assign(AUTO.price, { audi: 20000, bmw: 75000, merc: 75000 });
  // ферма
  for (const [i, v] of [[0, 25000], [1, 75000], [2, 200000]]) FARM.plots[i].price = v; const cw = Math.round(6 * dem('w') * 100) / 100, cs = Math.round(9 * dem('s') * 100) / 100; Object.assign(FARM.crop.w, { seed: 1, price: cw }); Object.assign(FARM.crop.s, { seed: 1.2, price: cs }); FARM.feed = 3; for (const [k, v] of [['hen', 150], ['goose', 250], ['goat', 900], ['sheep', 1000], ['pig', 800], ['cow', 2000]]) FARM.pets[k].price = v;
  // заработки
  Object.assign(FARM.sell, { egg: 4, milk: 18, oilb: 45, flour: 28 }); Object.assign(FARM.pay, { win: 450, plow: 750, reap: 750 });
  DATA.wood.pay = 20; DATA.yard.wood.pay = 400; DATA.yard.garden.pay = 400; Object.assign(DATA.post, { base: 130, perKm: 480 }); Object.assign(DATA.jobs.ride, { pay: 150, perKm: 600 }); DATA.jobs.ride.tip = 25; DATA.jobs.hay.pay = 400; DATA.jobs.mail.pay = 350; DATA.race.win = [200, 350, 600]; DATA.race.best = 60;
  const F = { crucian: 40, roach: 32, perch: 50, tench: 65, carp: 60, pike: 85, som: 95 }; for (const k in F) DATA.fish[k].price = F[k];
}
