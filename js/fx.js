// Дым, пыль, комья земли и следы шин. Один вызов отрисовки на всё облако и один на все следы.
class Smoke {
  constructor(scene, n = 420) {
    this.n = n; this.i = 0; this.P = Array.from({ length: n }, () => ({ l: 0 })); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('col', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 500 }, li: { value: 1 } },
      vertexShader: 'attribute vec4 col;attribute float size;varying vec4 c;varying float r;uniform float k;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float d=-p.z;c=col;c.a*=smoothstep(.3,1.5,d);r=fract(position.x*7.3+size*3.1)*6.28;gl_Position=projectionMatrix*p;gl_PointSize=size>0.?clamp(size*k/max(d,.1),1.,480.):0.;}',
      fragmentShader: 'precision mediump float;varying vec4 c;varying float r;uniform float li;void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p),a=atan(p.y,p.x);float e=d+.13*sin(a*3.+r)+.09*sin(a*5.-r*2.);float s=smoothstep(1.,.15,e);if(s*c.a<.004)discard;gl_FragColor=vec4(c.rgb*li*(.86+.2*(-p.y)),s*c.a);}' });
    const o = new THREE.Points(g, this.m); o.frustumCulled = false; o.renderOrder = 5; scene.add(o);
  }
  add(x, y, z, vx, vy, vz, life, s0, s1, a, col, grav = 0) { const p = this.P[this.i = (this.i + 1) % this.n]; Object.assign(p, { x, y, z, vx, vy, vz, l: life, L: life, s0, s1, a, col, grav }); }
  update(dt, k, li) {
    this.m.uniforms.k.value = k; this.m.uniforms.li.value = li; const A = this.g.attributes; this.live = 0;
    this.P.forEach((p, i) => { if (p.l <= 0) { A.size.array[i] = 0; return; } p.l -= dt; this.live++; const u = 1 - Math.max(0, p.l) / p.L, d = Math.exp(-dt * (p.grav ? .4 : 1.7)); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.grav * dt; if (!p.grav) { p.vx += .25 * dt; p.vy += .12 * dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; A.position.setXYZ(i, p.x, p.y, p.z); A.size.array[i] = p.l > 0 ? lerp(p.s0, p.s1, Math.sqrt(u)) : 0; A.col.setXYZW(i, p.col[0], p.col[1], p.col[2], p.a * Math.min(1, (p.L - p.l) * 14) * (1 - u) ** 1.2); });
    A.position.needsUpdate = A.col.needsUpdate = A.size.needsUpdate = true;
  }
}
class Tracks {
  constructor(scene, n = 900) {
    this.n = n; this.i = 0; this.last = null; const g = this.g = new THREE.BufferGeometry(), id = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 16), 4)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 8), 2)); for (let k = 0; k < n; k++) { const a = k * 4; id.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(id);
    const tread = canvasTex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.62)'; c.fillRect(4, 0, 56, h); c.fillStyle = '#fff'; for (let k = -1; k < 5; k++) for (const s of [0, 1]) { c.save(); c.translate(32, k * 16 + s * 8); c.scale(s ? -1 : 1, 1); c.beginPath(); c.moveTo(2, 0); c.lineTo(29, 7); c.lineTo(29, 14); c.lineTo(2, 7); c.fill(); c.restore(); } });
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tread, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 })); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); this.m = m;
  }
  put(x, z, yaw, w, a, col, lift) { // точка следа; отрезок тянется от прошлой точки
    const c = Math.cos(yaw) * w, s = Math.sin(yaw) * w, y = (X, Z) => H(X, Z) + lift, p = { x, z, a, v: 0, L: [x - c, y(x - c, z + s), z + s], R: [x + c, y(x + c, z - s), z - s] }, q = this.last; if (!q) { this.last = p; return; } const d = Math.hypot(x - q.x, z - q.z); if (d < .1) return; if (d > 2) { this.last = p; return; } p.v = q.v + d / .3; const o = this.i * 4, A = this.g.attributes; this.i = (this.i + 1) % this.n;
    [[q.L, q.a, 0, q.v], [q.R, q.a, 1, q.v], [p.L, p.a, 0, p.v], [p.R, p.a, 1, p.v]].forEach(([e, al, u, v], k) => { A.position.setXYZ(o + k, ...e); A.color.setXYZW(o + k, ...col, al); A.uv.setXY(o + k, u, v); }); A.position.needsUpdate = A.color.needsUpdate = A.uv.needsUpdate = true; this.last = p;
  }
  stop() { this.last = null; }
}
