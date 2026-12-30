// Все цены и заработки в одном месте, гривны. Меняй числа здесь.
{
  const P = { // магазины и киоск
    bread: 24, baton: 28, bun: 18, pie: 22, apple: 12, tomato: 14, cucumber: 10, orange: 18, carrot: 7, choco: 48, sticks: 26, seeds: 15, water: 22, kvas: 32, lemon: 28, milk: 36, coffee: 40, icecream: 25, fruitice: 16, sausage: 145, cheese: 110, hotdog: 60, cig: 95, beer: 42, beer2: 48,
    egg: 6, flour: 95, oilb: 90,
    can: 320, oil: 240, plug: 220, chain: 650, tyres: 1400, carbkit: 380, piston: 1200, rod: 180, rod2: 850, rod3: 1200, lure: 60 };
  for (const k in P) DATA.items[k].price = P[k]; for (const k in DATA.sprays) DATA.items['sp_' + k].price = 160;
  const W = { helmet: 2400, jacket: 3200, gloves: 650, shirt: 450, shorts: 600, pants: 1100, cap: 350, glasses: 700, shoes: 1600 }; for (const k in W) DATA.wear[k].price = W[k];
  const S = { vysh: 2600, sport: 2200, biker: 6900, sailor: 1500, camo: 2900, mech: 1900, beach: 1700, fest: 4200 }; for (const k in S) DATA.skins[k].price = S[k];
  DATA.fuel.price = 58; DATA.oil.pumpPrice = 28; DATA.moto.paint = 900; DATA.tow = DATA.car.tow = 250;
  Object.assign(DATA.sto, { work: 150, tow: 300, wash: { moto: 80, car: 150 } }); for (const [k, v] of [['mp', 3500], ['mb', 1200], ['cp', 6000], ['cb', 3500]]) DATA.sto.tune[k].price = v;
  Object.assign(AUTO.price, { bmw: 95000, audi: 110000, merc: 130000 });
  // ферма
  for (const [i, v] of [[0, 15000], [1, 32000], [2, 60000]]) FARM.plots[i].price = v; Object.assign(FARM.crop.w, { seed: 8, price: 8 }); Object.assign(FARM.crop.s, { seed: 10, price: 13 }); FARM.feed = 5; for (const [k, v] of [['hen', 250], ['goose', 500], ['goat', 3500], ['pig', 4000], ['cow', 18000]]) FARM.pets[k].price = v;
  // заработки
  Object.assign(FARM.sell, { egg: 5, milk: 28, oilb: 80, flour: 80 }); Object.assign(FARM.pay, { win: 450, plow: 600, reap: 600 });
  DATA.wood.pay = 18; DATA.yard.wood.pay = 280; DATA.yard.garden.pay = 260; Object.assign(DATA.post, { base: 60, perKm: 170 }); Object.assign(DATA.jobs.ride, { pay: 80, perKm: 260 }); DATA.jobs.ride.tip = 25; DATA.jobs.hay.pay = 220; DATA.jobs.mail.pay = 180; DATA.race.win = [200, 350, 600]; DATA.race.best = 60;
  const F = { crucian: 70, roach: 55, perch: 90, tench: 110, carp: 100, pike: 140, som: 160 }; for (const k in F) DATA.fish[k].price = F[k];
}
