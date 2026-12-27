// Люди и куры: модели из кода, походка, распорядок дня.
const pMat = new THREE.MeshLambertMaterial({ vertexColors: true });
function makePerson(o) {
  const g = new THREE.Group(), k = o.kid ? .78 : 1, skin = '#e3b08c', J = {}; g.scale.setScalar(k);
  const part = (name, x, y, z, par, f) => { const j = new THREE.Group(); j.position.set(x, y, z); par.add(j); const B = new Batch(); f(B); B.build({ m: pMat }, j); J[name] = j; return j; };
  const torso = part('torso', 0, .92, 0, g, B => {
    B.add('m', loft([[-.03, 0, .165, .115], [.12, 0, .162, .118], [.32, 0, .195, .13], [.46, 0, .2, .115], [.53, 0, .15, .085], [.57, 0, .07, .06]], 20, 2.5).rotateX(-Math.PI / 2), null, o.coat); B.cyl('m', 0, .59, 0, .052, .048, .1, skin, 10); B.box('m', 0, .24, -.122, .012, .44, .02, '#2a2622'); for (let q = 0; q < 4; q++) B.ball('m', .02, .08 + q * .11, -.132, .012, .012, .008, '#e9e0c8', 6);
    if (o.skirt) B.cyl('m', 0, -.2, 0, .27, .17, .5, o.pants, 14); else B.box('m', 0, .0, 0, .33, .16, .2, o.pants); B.add('m', new THREE.TorusGeometry(.07, .025, 6, 14), mat4(0, .565, 0, Math.PI / 2), o.coat); });
  part('head', 0, .595, 0, torso, B => { B.ball('m', 0, .13, 0, .105, .135, .115, skin, 18); B.ball('m', 0, .115, -.115, .018, .024, .022, '#d99f7c', 8); for (const s of [-1, 1]) { B.ball('m', s * .038, .15, -.1, .017, .013, .012, '#ffffff', 8); B.ball('m', s * .038, .149, -.111, .008, .009, .005, '#2b1d16', 6); B.box('m', s * .038, .178, -.108, .036, .008, .008, o.hair, 0, 0, 0, s * -.1); B.ball('m', s * .105, .13, .005, .014, .028, .018, skin, 8); }
    B.box('m', 0, .065, -.102, .045, .009, .008, '#a4554a'); B.ball('m', 0, .175, .022, .114, .105, .114, o.hair, 16); if (o.skirt && !o.scarf) B.ball('m', 0, .06, .08, .1, .15, .05, o.hair, 12);
    if (o.scarf) { B.ball('m', 0, .15, .02, .125, .135, .12, o.scarf, 16); B.box('m', 0, -.02, -.075, .07, .07, .04, o.scarf, .3); } if (o.hat) { B.cyl('m', 0, .235, .005, .125, .13, .07, o.hat, 18); B.ball('m', 0, .27, .005, .13, .03, .13, o.hat, 16); B.box('m', 0, .21, -.13, .16, .012, .1, o.hat, 0, 0, .15); } if (o.beard) B.ball('m', 0, .055, -.055, .075, .08, .065, o.beard, 12); if (o.id === 'panas') B.box('m', 0, .085, -.118, .08, .02, .02, o.hair); });
  for (const s of [-1, 1]) {
    const a = part(s < 0 ? 'armL' : 'armR', s * .205, .465, 0, torso, B => { B.ball('m', 0, -.01, 0, .066, .07, .07, o.coat, 10); B.cyl('m', 0, -.15, 0, .046, .056, .28, o.coat, 10); }); part(s < 0 ? 'elbL' : 'elbR', 0, -.28, 0, a, B => { B.ball('m', 0, 0, 0, .047, .047, .047, o.coat, 8); B.cyl('m', 0, -.12, 0, .037, .045, .24, o.coat, 10); B.ball('m', 0, -.28, -.005, .034, .055, .042, skin, 10); });
    const l = part(s < 0 ? 'legL' : 'legR', s * .09, .92, 0, g, B => { B.cyl('m', 0, -.2, 0, .066, .085, .42, o.skirt ? skin : o.pants, 10); }); part(s < 0 ? 'kneeL' : 'kneeR', 0, -.42, 0, l, B => { B.ball('m', 0, 0, 0, .066, .066, .066, o.skirt ? skin : o.pants, 8); B.cyl('m', 0, -.2, 0, .05, .064, .4, o.skirt ? skin : o.pants, 10); B.add('m', loft([[-.2, -.455, .035, .03], [-.17, -.45, .05, .04], [0, -.44, .052, .055], [.07, -.44, .04, .05]], 12, 2.8), null, '#2a211c'); });
  }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return { g, J, o, ph: Math.random() * 6 };
}
function posePerson(p, t, walk, sit) {
  const J = p.J, s = Math.sin(p.ph) * walk; J.torso.position.y = .92 + Math.abs(Math.cos(p.ph)) * .025 * walk + Math.sin(t * 1.6 + p.ph) * .003;
  if (sit) { J.torso.rotation.x = -.16; J.legL.rotation.set(1.25, 0, -.24); J.legR.rotation.set(1.25, 0, .24); J.kneeL.rotation.x = J.kneeR.rotation.x = -1.35; J.armL.rotation.set(.98, 0, -.24); J.armR.rotation.set(.98, 0, .24); J.elbL.rotation.x = J.elbR.rotation.x = .12; J.head.rotation.x = .12; return; }
  J.legL.rotation.x = s * .62; J.legR.rotation.x = -s * .62; J.kneeL.rotation.x = -Math.max(0, Math.sin(p.ph + 1.9)) * .9 * walk; J.kneeR.rotation.x = -Math.max(0, -Math.sin(p.ph + 1.9)) * .9 * walk; J.armL.rotation.set(-s * .5, 0, -.09); J.armR.rotation.set(s * .5, 0, .09); J.elbL.rotation.x = J.elbR.rotation.x = .22 + .2 * walk;
}
class Villager {
  constructor(o, scene, lots) { Object.assign(this, makePerson(o)); this.lots = lots; this.x = o.home[0]; this.z = o.home[1]; this.yaw = 0; this.path = []; this.goal = null; this.walk = 0; this.talk = 0; this.hidden = false; scene.add(this.g); }
  want(h) { const P = this.o.plan; if (!P) return [this.x, this.z]; let c = P[P.length - 1]; for (const q of P) if (h >= q[0]) c = q; return c[1] === null ? this.o.home : [c[1], c[2]]; }
  route(to) { // через калитку на улицу, вдоль улицы и в нужный двор
    const door = (x, z) => { const s = Math.sign(z), L = this.lots.find(l => l[1] === s && Math.abs(x - l[0]) < 11.3); return Math.abs(z) < 8.8 ? [[x, z]] : L ? [[L[0], s * 11], [L[0], s * 7.4]] : [[x, s * 7.4]]; }; return [...door(this.x, this.z), ...door(to[0], to[1]).reverse(), to]; }
  place(h) { const w = this.want(h); this.goal = w.join(); this.x = w[0]; this.z = w[1]; this.path = []; this.hidden = w === this.o.home; }
  update(dt, t, h, me, moto) {
    const w = this.want(h), key = w.join(); if (key !== this.goal) { this.goal = key; this.path = this.route(w); this.hidden = false; }
    const dm = Math.hypot(moto.x - this.x, moto.z - this.z), dp = Math.hypot(me.x - this.x, me.z - this.z); let sp = 0, face = null; this.talk -= dt;
    if (dm < 3.2 && Math.abs(moto.v) > 1.5) { const s = Math.sign((this.x - moto.x) * Math.cos(moto.yaw) - (this.z - moto.z) * Math.sin(moto.yaw)) || 1; this.x += Math.cos(moto.yaw) * s * 3.4 * dt; this.z -= Math.sin(moto.yaw) * s * 3.4 * dt; sp = 1; }
    else if (this.talk > 0) face = Math.atan2(-(me.x - this.x), -(me.z - this.z));
    else if (this.path.length) { const q = this.path[0], dx = q[0] - this.x, dz = q[1] - this.z, d = Math.hypot(dx, dz); if (d < .15) { this.path.shift(); if (!this.path.length && w === this.o.home) this.hidden = true; } else { const m = Math.min(d, 1.35 * dt); this.x += dx / d * m; this.z += dz / d * m; face = Math.atan2(-dx, -dz); sp = 1; } }
    else if (dp < 7) face = Math.atan2(-(me.x - this.x), -(me.z - this.z)); else face = this.o.face !== undefined ? this.o.face : this.z > 0 ? 0 : Math.PI;
    if (face !== null) { let d = face - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 5); }
    this.walk += (sp - this.walk) * Math.min(1, dt * 7); this.ph += dt * 6.6 * this.walk; this.g.visible = !this.hidden && dp < 170; if (!this.g.visible) return;
    this.g.position.set(this.x, H(this.x, this.z) + (this.o.lift || 0), this.z); this.g.rotation.y = this.yaw; posePerson(this, t, this.walk); if (this.talk > 0) this.J.armR.rotation.x = .5 + Math.sin(t * 5) * .22;
  }
}
class Hen {
  constructor(scene, x, z, k) { this.x = this.hx = x; this.z = this.hz = z; this.yaw = k; this.t = 0; this.v = 0; const B = new Batch(), c = ['#b5652d', '#efe8d8', '#5a3a2a'][k % 3]; B.ball('m', 0, .2, .02, .09, .09, .14, c, 10); B.box('m', 0, .28, .15, .04, .14, .1, c, 0, 0, -.6); B.ball('m', 0, .34, -.11, .04, .05, .045, c, 8); B.box('m', 0, .39, -.11, .012, .04, .06, '#d3281e'); B.box('m', 0, .335, -.16, .02, .016, .04, '#e5a52b'); for (const s of [-1, 1]) B.box('m', s * .035, .06, .02, .012, .12, .012, '#e5a52b'); this.g = new THREE.Group(); B.build({ m: pMat }, this.g); scene.add(this.g); }
  update(dt, t, e, fast) { const d = Math.hypot(e.x - this.x, e.z - this.z); this.t -= dt; if (d < (fast ? 7 : 2)) { this.yaw = Math.atan2(-(this.x - e.x), -(this.z - e.z)); this.v = 2.8; this.t = .5; } else if (this.t < 0) { this.t = 1 + Math.random() * 3; this.v = Math.random() < .45 ? .5 : 0; this.yaw += Math.random() * 3 - 1.5; if (Math.hypot(this.x - this.hx, this.z - this.hz) > 5) this.yaw = Math.atan2(-(this.hx - this.x), -(this.hz - this.z)); }
    this.x -= Math.sin(this.yaw) * this.v * dt; this.z -= Math.cos(this.yaw) * this.v * dt; pushOut(this, .15); this.g.visible = d < 70; this.g.position.set(this.x, H(this.x, this.z) + Math.abs(Math.sin(t * 14)) * .03 * Math.min(1, this.v), this.z); this.g.rotation.set(this.v ? 0 : Math.max(0, Math.sin(t * 2 + this.hx)) * -.5, this.yaw, 0); }
}
