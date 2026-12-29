// Levanta un cuadro de 1024 m de la CDMX a partir de datos de OpenStreetMap (ODbL).
// Entra: bytes comprimidos. Sale: mallas por bloque de 256 m, mapa de colisiones, red de calles.
{ self.module = { exports: {} }; }
importScripts('earcut.js');
const T = 1024, TY = { b: Int8Array, B: Uint8Array, h: Int16Array, H: Uint16Array, I: Uint32Array };
// materiales
const M = { ASF: 0, BAN: 1, MURO: 2, TECHO: 3, PASTO: 4, AGUA: 5, PLAZA: 6, PINT: 7, TORRE: 8, PUENTE: 9, MILPA: 10, OBJ: 11, NAVE: 12, FOCO: 13, CHARCO: 14, PIEDRA: 15, VIDRIO: 16, BANDAS: 17, VOLUMEN: 18, TEMPLO: 19, DECO: 20 };

async function inflate(buf) {
  const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(s).arrayBuffer();
}
function parse(raw) {
  const n = new DataView(raw).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))), b = (4 + n + 3) & ~3, a = {};
  for (const [k, t, o, l] of h.a) a[k] = new TY[t](raw, b + o, l);
  return { h, a };
}
function rings(a, k) {
  const n = a[k + 'n'], X = a[k + 'x'], Y = a[k + 'y'], out = []; let o = 0;
  for (let i = 0; i < n.length; i++) {
    const r = new Float32Array(n[i] * 2); let x = 0, y = 0;
    for (let q = 0; q < n[i]; q++) { x += X[o + q]; y += Y[o + q]; r[q * 2] = x / 10; r[q * 2 + 1] = y / 10; }
    o += n[i]; out.push(r);
  }
  return out;
}
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const areaDe = r => { let s = 0; for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) s += r[j] * r[i + 1] - r[i] * r[j + 1]; return s / 2; };

class Geo {
  constructor() { this.n = 0; this.m = 0; this.cv = 4096; this.ci = 8192; this.p = new Float32Array(this.cv * 3); this.u = new Float32Array(this.cv * 3); this.c = new Uint8Array(this.cv * 4); this.a = new Uint8Array(this.cv * 4); this.o = new Int8Array(this.cv * 4); this.i = new Uint32Array(this.ci); this.lo = 1e9; this.hi = -1e9; }
  v(x, y, z, nx, ny, nz, c, m, s, g, u, w, H) {
    if (this.n === this.cv) { this.cv *= 2; for (const k of ['p', 'u', 'c', 'a', 'o']) { const q = new this[k].constructor(this[k].length * 2); q.set(this[k]); this[k] = q; } }
    const n = this.n, a = n * 3, b = n * 4; this.p[a] = x; this.p[a + 1] = y; this.p[a + 2] = z; this.u[a] = u; this.u[a + 1] = w; this.u[a + 2] = H;
    this.c[b] = c >> 16; this.c[b + 1] = c >> 8 & 255; this.c[b + 2] = c & 255; this.c[b + 3] = 255; this.a[b] = m; this.a[b + 1] = s; this.a[b + 2] = g; this.o[b] = nx * 127; this.o[b + 1] = ny * 127; this.o[b + 2] = nz * 127;
    if (y < this.lo) this.lo = y; if (y > this.hi) this.hi = y; return this.n++;
  }
  t(a, b, c) { if (this.m + 3 > this.ci) { this.ci *= 2; const q = new Uint32Array(this.ci); q.set(this.i); this.i = q; } this.i[this.m++] = a; this.i[this.m++] = b; this.i[this.m++] = c; }
  q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); }
  done() { return { n: this.n, p: this.p.slice(0, this.n * 3), u: this.u.slice(0, this.n * 3), c: this.c.slice(0, this.n * 4), a: this.a.slice(0, this.n * 4), o: this.o.slice(0, this.n * 4), i: this.n < 65536 ? new Uint16Array(this.i.subarray(0, this.m)) : this.i.slice(0, this.m), lo: this.lo, hi: this.hi }; }
}

const CASA = [0xe8477f, 0xf2a516, 0x2f6fb3, 0x29a89a, 0xd9572b, 0xf3e2bd, 0xe9d3a4, 0xc9c2b4, 0xf7c948, 0x86c5a4, 0xb5422e, 0xf0ead9, 0x9d6fb0, 0xd8cbb4, 0xe58f6b, 0x5e9fc7, 0xdadbd3, 0xc9a26a];
const AZO = [0xc8553a, 0xb7a08e, 0xd9cdbb, 0xc8553a, 0xa7a0ab, 0xe6dccb, 0xb06a52, 0x9aa7b0];
const GRIS = [0xcfcabb, 0xb9bcc0, 0xe4dcc8, 0xa9b4bd, 0xd9b48f, 0xc7d0cf];
const TORR = [0x4f86a8, 0x3f6f8f, 0x6aa6a6, 0x8793b0, 0xb9a58c, 0x5b6e8c];

// aspecto de las zonas según fotos: [peso acumulado, material, pisos min, pisos max, alto de piso, colores]
const ZONA = {
  centro: [[.34, 15, 2, 4, 4.5, [0x8a4a42, 0x7a4a42, 0x9a5a48, 0xa3503f]], [.62, 15, 3, 5, 4.4, [0xcdbb98, 0xb5a585, 0x8f8c86, 0xc9bfa5, 0xd0a588]], [.82, 2, 2, 3, 3.6, [0xe08a48, 0xd87a68, 0xe3b02a, 0xe5a09a, 0xc53f35, 0xdfd3b0]], [.95, 20, 4, 8, 3.2, [0xb5a58c, 0xd5b070, 0xc0aa80, 0xe5dcc8]], [1, 17, 5, 9, 3.4, [0xb8b2a8, 0x9a948c]]],
  roma: [[.3, 15, 2, 3, 4.3, [0xc5b08a, 0xcfb98a, 0xa5a5a0, 0xb5483f, 0xd8cbb0]], [.62, 2, 2, 3, 3.4, [0xe3d5b5, 0xe0a5b5, 0xd8c5a0, 0xe8b83a, 0x8a8f80, 0xc58a7a]], [.86, 20, 3, 6, 3.1, [0xe0dcc5, 0x5a5c62, 0xcfc5b5, 0xb5603a, 0xd5cfae]], [1, 17, 5, 8, 3.1, [0xd9d5cb, 0xb5705a, 0x8a8a88]]],
  condesa: [[.5, 20, 3, 6, 3.1, [0xe5decc, 0xdccb95, 0xd5cfb8, 0x8a7f6c, 0xcfc5b5, 0xb0aca4]], [.8, 2, 2, 4, 3, [0xe0e0da, 0xd9803a, 0xf0b81f, 0x2f6a55, 0xb5705a, 0xd88a9a, 0xededea]], [1, 17, 5, 9, 3.1, [0xd5d5d2, 0xb09a78, 0xb5705a]]],
  coyoacan: [[.7, 2, 1, 2, 3.4, [0xc0503c, 0xa53040, 0xe5b03a, 0xe08a45, 0xe0b09a, 0xe5dcc8, 0xd8358a, 0xd5cdc0]], [1, 15, 1, 2, 4, [0xb06a50, 0xa8463a, 0x9a9488]]],
  polanco: [[.45, 2, 2, 3, 3.3, [0xf0efea, 0xe5e3de, 0xdccfae, 0xebe8df]], [.7, 20, 4, 8, 3.1, [0xe5dcc8, 0xc9b48f, 0xd5d5d2]], [.88, 17, 6, 12, 3.4, [0xb08a62, 0xd0ccc4]], [1, 16, 5, 10, 3.8, [0x9fb3c0, 0x6f8fa5]]],
  reforma: [[.4, 16, 10, 24, 3.9, [0x5f93b5, 0x3f5f8a, 0x7795b5, 0x5f9a95, 0x4a5f85]], [.66, 17, 7, 14, 3.5, [0xc5b5ac, 0xa5b3ad, 0x7a5f60, 0xb59a7a]], [.86, 20, 4, 8, 3.2, [0xc5b090, 0xe0dcc5, 0x6a6c72]], [1, 15, 3, 4, 4.4, [0xcfb98a, 0x8f8c86]]],
};
const zona = (x, z, av) => x > 1250 && x < 3420 && z > -1560 && z < 560 ? ZONA.centro : x > -900 && x < 560 && z > 420 && z < 2450 ? ZONA.roma : x > -2350 && x <= -900 && z > 700 && z < 2600 ? ZONA.condesa : x > -2700 && x < 350 && z > 8150 && z < 9150 ? ZONA.coyoacan : x > -5150 && x < -2700 && z > -1500 && z < 60 ? ZONA.polanco : av && x > -2100 && x < 1250 && z > -980 && z < 640 && Math.abs(z + 100 + .487 * (x + 850)) < 230 ? ZONA.reforma : null;

const PI_F = [4.5, 3.9, 3.5, 4.4, 5, 3.2];
function build({ h, a }, id, FT) {
  const FA = []; // muros que podrían llevar balcón o toldo
  const rnd = rng((h.i * 73856093) ^ (h.j * 19349663)), H = new Float32Array(33 * 33);
  for (let r = 0; r < 33; r++) { let s = 0; for (let c = 0; c < 33; c++) { s += a.hz[r * 33 + c]; H[r * 33 + c] = (s + h.h0) / 10; } }
  const hy = (x, z) => { const X = Math.max(0, Math.min(31.9999, x / 32)), Z = Math.max(0, Math.min(31.9999, z / 32)), i = X | 0, j = Z | 0, f = X - i, g = Z - j, k = j * 33 + i; return f + g < 1 ? H[k] + (H[k + 1] - H[k]) * f + (H[k + 33] - H[k]) * g : H[k + 34] + (H[k + 33] - H[k + 34]) * (1 - f) + (H[k + 1] - H[k + 34]) * (1 - g); };
  const G = Array.from({ length: 16 }, () => new Geo()), at = (x, z) => G[Math.max(0, Math.min(3, z >> 8)) * 4 + Math.max(0, Math.min(3, x >> 8))];
  const ras = new Uint8Array(T * T), bid = new Uint16Array(T * T);
  // relleno por renglones
  function fill(R, fn) {
    let lo = 1e9, hi = -1e9; const E = R[0]; for (let i = 1; i < E.length; i += 2) { if (E[i] < lo) lo = E[i]; if (E[i] > hi) hi = E[i]; }
    for (let z = Math.max(0, Math.floor(lo)); z <= Math.min(T - 1, hi); z++) {
      const y = z + .5, X = [];
      for (const r of R) for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) { const a = r[j + 1], b = r[i + 1]; if (a > y !== b > y) X.push(r[j] + (y - a) / (b - a) * (r[i] - r[j])); }
      X.sort((a, b) => a - b); for (let q = 0; q + 1 < X.length; q += 2) for (let x = Math.max(0, Math.ceil(X[q] - .5)), e = Math.min(T - 1, X[q + 1] - .5); x <= e; x++) fn(z * T + x);
    }
  }
  // polígono apoyado en el relieve
  function manto(R, up, col, mat, sd) {
    const f = [], ho = []; R.forEach((r, i) => { if (i) ho.push(f.length / 2); for (const v of r) f.push(v); });
    const t = earcut(f, ho), g = at(f[t[0] * 2] || 0, f[t[0] * 2 + 1] || 0);
    const tri = (ax, az, bx, bz, cx, cz, d) => {
      const ya = hy(ax, az), yb = hy(bx, bz), yc = hy(cx, cz), e = [(ax - bx) ** 2 + (az - bz) ** 2, (bx - cx) ** 2 + (bz - cz) ** 2, (cx - ax) ** 2 + (cz - az) ** 2], k = e[0] >= e[1] && e[0] >= e[2] ? 0 : e[1] >= e[2] ? 1 : 2;
      if (d < 9 && e[k] > 60) {
        let bad = Math.abs(hy((ax + bx + cx) / 3, (az + bz + cz) / 3) - (ya + yb + yc) / 3) > .05 || Math.abs(hy((ax + bx) / 2, (az + bz) / 2) - (ya + yb) / 2) > .05 || Math.abs(hy((cx + bx) / 2, (cz + bz) / 2) - (yc + yb) / 2) > .05 || Math.abs(hy((ax + cx) / 2, (az + cz) / 2) - (ya + yc) / 2) > .05;
        if (bad) {
          if (k === 0) { const x = (ax + bx) / 2, z = (az + bz) / 2; tri(ax, az, x, z, cx, cz, d + 1); tri(x, z, bx, bz, cx, cz, d + 1); }
          else if (k === 1) { const x = (cx + bx) / 2, z = (cz + bz) / 2; tri(ax, az, bx, bz, x, z, d + 1); tri(ax, az, x, z, cx, cz, d + 1); }
          else { const x = (ax + cx) / 2, z = (az + cz) / 2; tri(ax, az, bx, bz, x, z, d + 1); tri(x, z, bx, bz, cx, cz, d + 1); } return;
        }
      }
      g.t(g.v(ax, ya + up, az, 0, 1, 0, col, mat, sd, 0, ax, az, 0), g.v(bx, yb + up, bz, 0, 1, 0, col, mat, sd, 0, bx, bz, 0), g.v(cx, yc + up, cz, 0, 1, 0, col, mat, sd, 0, cx, cz, 0));
    };
    for (let i = 0; i < t.length; i += 3) tri(f[t[i] * 2], f[t[i] * 2 + 1], f[t[i + 1] * 2], f[t[i + 1] * 2 + 1], f[t[i + 2] * 2], f[t[i + 2] * 2 + 1], 0);
  }
  function caja(x, y, z, w, hh, d, ry, col, mat, sd = 0, top = true) {
    const g = at(x, z), c = Math.cos(ry), s = Math.sin(ry), P = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + (u * c - v * s) / 2, z + (u * s + v * c) / 2]);
    for (let i = 0; i < 4; i++) { const A = P[i], B = P[(i + 1) % 4], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = (B[1] - A[1]) / L, nz = -(B[0] - A[0]) / L; g.q(g.v(A[0], y, A[1], nx, 0, nz, col, mat, sd, 0, 0, 0, hh), g.v(B[0], y, B[1], nx, 0, nz, col, mat, sd, 0, L, 0, hh), g.v(B[0], y + hh, B[1], nx, 0, nz, col, mat, sd, 0, L, hh, hh), g.v(A[0], y + hh, A[1], nx, 0, nz, col, mat, sd, 0, 0, hh, hh)); }
    if (top) g.q(...P.map(p => g.v(p[0], y + hh, p[1], 0, 1, 0, col, mat, sd, 0, 0, 0, 0)));
  }
  function edificio(r, alto, k, col, mat, sd, sign) {
    let n = r.length / 2, x = 0, z = 0, lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { const y = hy(r[i * 2], r[i * 2 + 1]); x += r[i * 2]; z += r[i * 2 + 1]; if (y < lo) lo = y; if (y > hi) hi = y; }
    x /= n; z /= n; const g = at(x, z), y0 = lo - .3, g0 = (lo + hi) / 2 + .15, y1 = g0 + alto, w = areaDe(r) > 0 ? 1 : -1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ax = r[j * 2], az = r[j * 2 + 1], bx = r[i * 2], bz = r[i * 2 + 1], L = Math.hypot(bx - ax, bz - az); if (L < .15) continue;
      const nx = (bz - az) / L * w, nz = -(bx - ax) / L * w, u = L < 2.2 ? 0 : L < 4.5 ? 1 : 2 * Math.max(1, Math.round(L / 6.4)), sg = L > 5 ? sign : 0;
      if (u && (mat === M.MURO || mat === M.PIEDRA || mat === M.DECO)) FA.push([ax, az, bx, bz, L, nx, nz, u, g0, alto, mat, sd | 0, sg, col]);
      const ua = w > 0 ? u : 0, ub = u - ua; g.q(g.v(ax, y0, az, nx, 0, nz, col, mat, sd, sg, ua, y0 - g0, alto), g.v(bx, y0, bz, nx, 0, nz, col, mat, sd, sg, ub, y0 - g0, alto), g.v(bx, y1, bz, nx, 0, nz, col, mat, sd, sg, ub, alto, alto), g.v(ax, y1, az, nx, 0, nz, col, mat, sd, sg, ua, alto, alto));
    }
    const t = earcut(r), b = []; for (let i = 0; i < n; i++) b.push(g.v(r[i * 2], y1, r[i * 2 + 1], 0, 1, 0, AZO[(sd * 7 + (x | 0)) % AZO.length], M.TECHO, sd, 0, r[i * 2], r[i * 2 + 1], alto)); for (let i = 0; i < t.length; i += 3) g.t(b[t[i]], b[t[i + 1]], b[t[i + 2]]);
    return [x, y1, z];
  }
  function tinaco(x, y, z, neg) {
    const g = at(x, z), n = 9, R = .62, Hh = 1.35, col = neg ? 0x2a2630 : 0xd8c49a, a = [], b = [], c = [];
    for (let i = 0; i <= n; i++) { const q = i / n * 6.2832, cx = Math.cos(q), cz = Math.sin(q); a.push(g.v(x + cx * R, y, z + cz * R, cx, 0, cz, col, M.OBJ, 7, 0, 0, 0, 0)); b.push(g.v(x + cx * R, y + Hh, z + cz * R, cx, .2, cz, col, M.OBJ, 7, 0, 0, 0, 0)); c.push(g.v(x + cx * R * .4, y + Hh + .32, z + cz * R * .4, cx * .4, .9, cz * .4, col, M.OBJ, 7, 0, 0, 0, 0)); }
    for (let i = 0; i < n; i++) { g.q(a[i], a[i + 1], b[i + 1], b[i]); g.q(b[i], b[i + 1], c[i + 1], c[i]); if (i > 0 && i < n - 1) g.t(c[0], c[i], c[i + 1]); }
  }

  function cupula(x, y, z, R, col, e = 1) {
    const g = at(x, z), n = 14, m = 5; let P = null;
    for (let j = 0; j <= m; j++) { const f = j / m * 1.5, r = R * Math.cos(f), yy = y + R * e * Math.sin(f), L = []; for (let i = 0; i <= n; i++) { const q = i / n * 6.2832, c = Math.cos(q), s = Math.sin(q); L.push(g.v(x + c * r, yy, z + s * r, c * Math.cos(f), Math.sin(f), s * Math.cos(f), i & 1 ? col : (col >> 1 & 0x7f7f7f) + (col >> 2 & 0x3f3f3f), M.OBJ, 6, 0, 0, 0, 0)); } if (P) for (let i = 0; i < n; i++) g.q(P[i], P[i + 1], L[i + 1], L[i]); P = L; }
    caja(x, y + R * e * .98, z, R * .28, R * .55, R * .28, 0, col, M.OBJ, 6);
  }
  const encoge = (r, k) => { let x = 0, z = 0; const n = r.length / 2; for (let i = 0; i < n; i++) { x += r[i * 2] / n; z += r[i * 2 + 1] / n; } return Float32Array.from(r, (v, i) => i & 1 ? z + (v - z) * k : x + (v - x) * k); };
  const MF = { C: 15, N: 15, B: 15, V: 16, S: 16, T: 17, M: 18, I: 19, K: 19, D: 20, H: 2 };
  // un edificio que se vio en foto: tipo, alto, pisos y color
  function foto(r, [s, H, ps, col]) {
    const A = Math.abs(areaDe(r)), mt = MF[s], sd = s === 'C' ? 60 + rnd() * 60 : s === 'H' ? rnd() < .5 ? 158 : 168 : 140 + rnd() * 100, sg = s === 'H' || s === 'D' || s === 'N' && ps < 5 ? rnd() < .35 ? 1 + (rnd() * 16 | 0) : 0 : 0; let p;
    if (s === 'V' && ps === 44) { edificio(r, H * .2, 0, col, mt, sd | 0, 0); edificio(encoge(r, .72), H * .74, 0, col, mt, sd | 0, 0); edificio(encoge(r, .55), H * .92, 0, col, mt, sd | 0, 0); p = edificio(encoge(r, .3), H, 0, col, mt, sd | 0, 0); caja(p[0], p[1], p[2], 1.6, 28, 1.6, 0, 0xd8d4d0, M.OBJ, 3); return; }
    if ((s === 'V' || s === 'T') && H > 60 && A > 2300) { edificio(r, 14, 0, col, mt, sd | 0, 0); p = edificio(encoge(r, Math.sqrt(1700 / A)), H, 0, col, mt, sd | 0, 0); }
    else if (s === 'D' && ps > 10) { edificio(r, H * .42, 0, col, mt, sd | 0, 0); edificio(encoge(r, .62), H * .74, 0, col, mt, sd | 0, 0); p = edificio(encoge(r, .36), H, 0, col, mt, sd | 0, 0); }
    else if (s === 'B') { edificio(r, 17, 0, col, mt, sd | 0, 0); p = edificio(encoge(r, .45), 27, 0, col, mt, sd | 0, 0); cupula(p[0], p[1], p[2], 13, 0xe8923a, .95); for (const [u, v] of [[-1, 0], [1, 0]]) { const c = encoge(r, .7); let mx = 0, k = 0; for (let i = 0; i < c.length; i += 2) { const d = (c[i] - p[0]) * u + (c[i + 1] - p[2]) * v; if (d > mx) { mx = d; k = i; } } cupula(p[0] + u * mx * .6, p[1] - 10, p[2], 6, 0xe8923a, .8); } }
    else if (s === 'I' || s === 'K') {
      const g = s === 'K', b = g ? H * .36 : H * .8 + 2, t = g ? H * .9 : H * 1.55 + 3; p = edificio(r, b, 0, col, mt, sd | 0, 0);
      const R = Math.min(g ? 11 : 6.5, Math.sqrt(A) * .17); caja(p[0], p[1] - .1, p[2], R * 1.8, R * .7, R * 1.8, .4, col, M.PUENTE, 8, false); cupula(p[0], p[1] + R * .6, p[2], R, [0xd89a3a, 0xb5482f, 0x8a8a90, 0xd9b04a][sd & 3]);
      let bi = -1, bd = 1e9; const n = r.length / 2, w = areaDe(r) > 0 ? 1 : -1; for (let i = 0, j = n - 1; i < n; j = i++) { const ax = r[j * 2], az = r[j * 2 + 1], bx = r[i * 2], bz = r[i * 2 + 1], L = Math.hypot(bx - ax, bz - az); if (L < 7) continue; const nx = (bz - az) / L * w, nz = -(bx - ax) / L * w; for (let d = 3; d < 60; d += 3) { const x = (ax + bx) / 2 + nx * d | 0, z = (az + bz) / 2 + nz * d | 0; if (x < 0 || z < 0 || x >= T || z >= T || ras[z * T + x] === 2) break; if (!ras[z * T + x]) { if (d - L * .12 < bd) { bd = d - L * .12; bi = i; } break; } } }
      if (bi >= 0) { const j = (bi + n - 1) % n, L = Math.hypot(r[bi * 2] - r[j * 2], r[bi * 2 + 1] - r[j * 2 + 1]); let dx = (r[bi * 2] - r[j * 2]) / L, dz = (r[bi * 2 + 1] - r[j * 2 + 1]) / L, nx = -dz * w, nz = dx * w; if (g) { const q = Math.hypot(.115, .993); nx = -.115 / q; nz = -.993 / q; dx = -nz; dz = nx; }
        let fr = 1e9; const V = []; for (let i = 0; i < n; i++) V.push([r[i * 2] * dx + r[i * 2 + 1] * dz, r[i * 2] * nx + r[i * 2 + 1] * nz]); for (const v of V) fr = Math.min(fr, v[1]); const pr = Math.max(...V.map(v => v[1])) - fr, F_ = V.filter(v => v[1] < fr + pr * .3), a0 = Math.min(...F_.map(v => v[0])), a1 = Math.max(...F_.map(v => v[0])), an = a1 - a0, tw = Math.min(g ? 15 : 6.5, an * .3);
        for (const u of an > 15 ? [a0 + tw / 2, a1 - tw / 2] : [a0 + tw / 2]) { const f = fr + tw / 2, x = dx * u + nx * f, z = dz * u + nz * f, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([e, f]) => [x + (dx * e + nx * f) * tw / 2, z + (dz * e + nz * f) * tw / 2]), y = edificio(Float32Array.from(q), t * (g ? .62 : 1), 0, col, mt, sd | 0, 0)[1]; caja(x, y, z, tw * .72, tw * .7, tw * .72, Math.atan2(dz, dx), col, M.PUENTE, 8); cupula(x, y + tw * .7, z, tw * .36, col, 1.2); } }
      return;
    } else p = edificio(r, H, 0, col, mt, sd | 0, sg);
    if (H < 16 && 'CNH'.includes(s) && rnd() < .5) tinaco(p[0], p[1], p[2], rnd() < .7);
  }

  // suelo de asfalto: todo lo que no es manzana se ve calle
  for (let q = 0; q < 16; q++) {
    const g = G[q], i0 = (q & 3) * 8, j0 = (q >> 2) * 8, id = [];
    for (let j = 0; j <= 8; j++) for (let i = 0; i <= 8; i++) { const I = i0 + i, J = j0 + j, k = J * 33 + I, dx = (H[k + (I < 32 ? 1 : 0)] - H[k - (I > 0 ? 1 : 0)]) / 64, dz = (H[k + (J < 32 ? 33 : 0)] - H[k - (J > 0 ? 33 : 0)]) / 64, l = Math.hypot(dx, 1, dz); id.push(g.v(I * 32, H[k], J * 32, -dx / l, 1 / l, -dz / l, 0x5b5670, M.ASF, 0, 0, I * 32, J * 32, 0)); }
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const k = j * 9 + i; g.t(id[k], id[k + 1], id[k + 9]); g.t(id[k + 1], id[k + 10], id[k + 9]); }
  }
  // zona de avenida: franja alrededor de vialidades principales
  const via = new Uint8Array(128 * 128); { let o = 0; for (let i = 0; i < a.en.length; i++) { let x = 0, y = 0, px = 0, py = 0; const c = a.ec[i], hf = a.eh[i] / 10; for (let q = 0; q < a.en[i]; q++) { x += a.ex[o + q]; y += a.ey[o + q]; const X = x / 10, Y = y / 10; if (q && (c === 1 || c === 2 || c === 5) && !(a.ef[i] & 2)) { const L = Math.hypot(X - px, Y - py), n = Math.ceil(L / 6) || 1, r = Math.ceil((hf + 11) / 8); for (let k = 0; k <= n; k++) { const u = (px + (X - px) * k / n) / 8 | 0, v = (py + (Y - py) * k / n) / 8 | 0; for (let d = -r; d <= r; d++) for (let e = -r; e <= r; e++) if (u + d >= 0 && v + e >= 0 && u + d < 128 && v + e < 128 && Math.hypot(d, e) * 8 <= hf + 13) via[(v + e) * 128 + u + d] = Math.max(via[(v + e) * 128 + u + d], c === 1 ? 1 : 2); } } px = X; py = Y; } o += a.en[i]; } }
  const esVia = (x, z) => x < 0 || z < 0 || x >= T || z >= T ? 0 : via[(z >> 3) * 128 + (x >> 3)];
  // manzanas
  const mz = rings(a, 'm'), hs = rings(a, 'h'), hol = {}; a.hi.forEach((b, i) => (hol[b] = hol[b] || []).push(hs[i]));
  const COL = { 0: 0xcdbfae, 1: 0x74b54a, 2: 0x5fa044, 3: 0xc6bdb8, 4: 0xb3a99f, 5: 0xcaa24a, 6: 0x86a86a, 7: 0xc2b99c, 8: 0xcdbfae, 9: 0xc79a62, 23: 0xa8a4ab };
  const AR = mz.map(r => Math.abs(areaDe(r))), monte = mz.map((r, i) => a.mt[i] === 0 && AR[i] > 60000);
  const arboles = [], puestos = [], luces = [], senal = [];
  mz.forEach((r, b) => {
    let per = 0; for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) per += Math.hypot(r[i] - r[j], r[i + 1] - r[j + 1]);
    const ancho = 2 * AR[b] / per, cam = ancho < 9 && AR[b] > 25 && AR[b] < 9000 && esVia(r[0], r[1]) && esVia(r[r.length >> 2 << 1], r[(r.length >> 2 << 1) + 1]) ? 1 : 0;
    const t = a.mt[b], R = [r, ...(hol[b] || [])], mo = monte[b], gr = t === 1 || t === 2 || t === 6 || mo || cam && ancho > 1.6, sd = rnd() * 255 | 0;
    fill(R, k => { ras[k] = gr || t === 5 ? 3 : 1; bid[k] = b + 1; });
    if (cam) { let s = 4; for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) { const L = Math.hypot(r[i] - r[j], r[i + 1] - r[j + 1]); if (L < .5) continue; const w = areaDe(r) > 0 ? 1 : -1, nx = -(r[i + 1] - r[j + 1]) / L * w, nz = (r[i] - r[j]) / L * w, me = Math.min(ancho / 2, 2.2); for (; s < L; s += 9 + rnd() * 3) { const x = r[j] + (r[i] - r[j]) * s / L + nx * me, z = r[j + 1] + (r[i + 1] - r[j + 1]) * s / L + nz * me; if (x > 0 && z > 0 && x < T && z < T && ancho > 1.6) arboles.push(x, z, .7 + rnd() * .5, rnd() < .35 ? 3 : rnd() < .4 ? 1 : 0); } s = Math.max(2, s - L); } }
    manto(R, .15, cam && gr ? 0x5f9a3f : mo ? 0x8fa04a : COL[t] ?? 0xcdbfae, gr ? M.PASTO : t === 5 ? M.MILPA : M.BAN, sd);
    const cur = cam ? 0xf2b920 : t === 5 || mo ? 0x8a7a55 : rnd() < .25 ? 0xf2b920 : 0xefe6d8;
    for (const q of R) for (let i = 0, n = q.length, j = n - 2; i < n; j = i, i += 2) {
      let ax = q[j], az = q[j + 1], bx = q[i], bz = q[i + 1]; if (ax === bx && (ax <= 0 || ax >= T) || az === bz && (az <= 0 || az >= T)) continue;
      const L = Math.hypot(bx - ax, bz - az), s = Math.max(1, Math.ceil(L / 24)), nx = (bz - az) / L, nz = -(bx - ax) / L, g = at((ax + bx) / 2, (az + bz) / 2);
      for (let k = 0; k < s; k++) { const x0 = ax + (bx - ax) * k / s, z0 = az + (bz - az) * k / s, x1 = ax + (bx - ax) * (k + 1) / s, z1 = az + (bz - az) * (k + 1) / s, u = hy(x0, z0), v = hy(x1, z1); g.q(g.v(x0, u - .1, z0, nx, 0, nz, cur, M.OBJ, 1, 0, 0, 0, 0), g.v(x1, v - .1, z1, nx, 0, nz, cur, M.OBJ, 1, 0, 0, 0, 0), g.v(x1, v + .15, z1, nx, 0, nz, cur, M.OBJ, 1, 0, 0, 0, 0), g.v(x0, u + .15, z0, nx, 0, nz, cur, M.OBJ, 1, 0, 0, 0, 0)); }
    }
    if (gr) { const n = Math.min(260, AR[b] / (mo ? 420 : 150)); let lx = 1e9, lz = 1e9, hx = 0, hz = 0; for (let i = 0; i < r.length; i += 2) { lx = Math.min(lx, r[i]); hx = Math.max(hx, r[i]); lz = Math.min(lz, r[i + 1]); hz = Math.max(hz, r[i + 1]); } const m = Math.min(700, n * (hx - lx) * (hz - lz) / AR[b]); for (let i = 0; i < m; i++) { const x = lx + rnd() * (hx - lx), z = lz + rnd() * (hz - lz); if (bid[(z | 0) * T + (x | 0)] === b + 1) arboles.push(x, z, .8 + rnd() * .8, H[0] > 2500 ? 2 : rnd() < .12 ? 1 : 0); } }
  });
  // verdes, plazas, agua
  for (const [k, up, col, mat, v] of [['g', .21, 0x6fb347, M.PASTO, 3], ['s', .21, 0xe2c9a6, M.PLAZA, 1], ['r', .21, 0x77738a, M.ASF, 1], ['w', .25, 0x2fa7c9, M.AGUA, 4]]) {
    const R = rings(a, k), hh = rings(a, k + 'h'), ix = a[k + 'i'], hm = {}; ix.forEach((b, i) => (hm[b] = hm[b] || []).push(hh[i]));
    R.forEach((r, i) => { const q = [r, ...(hm[i] || [])]; fill(q, c => { if (ras[c] || v === 4) ras[c] = v; }); manto(q, up, col, mat, i & 255); if (k === 'g' && !monte.some(Boolean)) { const A = Math.abs(areaDe(r)), n = Math.min(120, A / 170); for (let t = 0, c = 0; t < n * 3 && c < n; t++) { const x = r[0] + (rnd() - .5) * Math.sqrt(A) * 2.4, z = r[1] + (rnd() - .5) * Math.sqrt(A) * 2.4; if (x > 0 && z > 0 && x < T && z < T && ras[(z | 0) * T + (x | 0)] === 3) { arboles.push(x, z, .8 + rnd() * .7, rnd() < .15 ? 1 : 0); c++; } } } });
  }
  // edificios reales
  const eds = rings(a, 'b'), FM = new Map((FT || []).filter(f => f[4] >= 0).map(f => [f[4], f]));
  eds.forEach((r, i) => {
    const k = a.bk[i] & 15, alto = a.bh[i] / 10, sd = rnd() * 255 | 0; if (r.length < 6) return; fill([r], c => { ras[c] = 2; }); if (FM.has(i)) return;
    const mat = k === 4 ? M.NAVE : alto > 24 ? M.TORRE : M.MURO, P = mat === M.TORRE ? TORR : k === 3 || k === 6 ? GRIS : k === 5 ? [0xb56a55, 0xd8c5a0, 0x9c5a4c] : CASA;
    // huellas reales sin foto: alto del mapa y carácter de su zona
    const zo = k === 5 ? [[1, 19, 0, 0, 0, [0x9a8f85, 0xb5a58a, 0x8a6a58]]] : k === 4 ? null : zona(h.i * T + r[0], h.j * T + r[1], alto > 26);
    if (zo) { const g = rnd(), C_ = zo.filter(q => alto > 26 ? q[1] > 15 && q[1] < 18 : q[1] !== 16 || alto > 14), Z = C_.find(q => g <= q[0]) || C_[C_.length - 1]; if (Z) { const p = edificio(r, alto, k, Z[5][sd % Z[5].length], Z[1], Z[1] === 15 ? (Z[5][0] === 0x8a4a42 ? 60 : 150) + sd % 50 : Z[1] === 2 ? sd & 1 ? 158 : 168 : sd, k !== 5 && Z[1] !== 16 && Z[1] !== 17 && Z[1] !== 19 && rnd() < .45 ? 1 + (rnd() * 16 | 0) : 0); if (alto < 14 && k < 3 && rnd() < .5) tinaco(p[0], p[1], p[2], rnd() < .75); return; } }
    const p = edificio(r, alto, k, P[sd % P.length], mat, sd, k === 5 || k === 6 ? 0 : (k === 3 || rnd() < .42) ? 1 + (rnd() * 16 | 0) : 0);
    if (alto < 14 && k < 3 && ras[(p[2] | 0) * T + (p[0] | 0)] === 2 && rnd() < .5) tinaco(p[0], p[1], p[2], rnd() < .75);
  });
  // alrededor de los edificios vistos no se inventan casas que los tapen
  const nov = new Uint8Array(T * T), libre = (r, R) => { for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) { const L = Math.hypot(r[i] - r[j], r[i + 1] - r[j + 1]), k = Math.ceil(L / Math.max(2, R * .6)); for (let q = 0; q <= k; q++) { const X = r[j] + (r[i] - r[j]) * q / k | 0, Z = r[j + 1] + (r[i + 1] - r[j + 1]) * q / k | 0; for (let z = Math.max(0, Z - R); z <= Math.min(T - 1, Z + R); z++) for (let x = Math.max(0, X - R); x <= Math.min(T - 1, X + R); x++) if ((x - X) ** 2 + (z - Z) ** 2 <= R * R) nov[z * T + x] = 1; } } };
  FM.forEach((f, i) => { if (f[0] === 'X') return; const A = Math.abs(areaDe(eds[i])); libre(eds[i], f[0] === 'K' ? 95 : f[0] === 'B' ? 60 : f[0] === 'I' ? 24 : A > 3000 ? 26 : A > 1200 ? 14 : 2); foto(eds[i], f); });
  // vistos en foto pero sin huella en el mapa: se ponen al borde de la manzana más cercana
  for (const f of FT || []) {
    if (f[4] >= 0) continue; const [, x, z] = [0, f[5], f[6]]; let B = null, bd = 60;
    mz.forEach((r, b) => { for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const ax = r[j * 2], az = r[j * 2 + 1], dx = r[i * 2] - ax, dz = r[i * 2 + 1] - az, L = Math.hypot(dx, dz); if (L < 9 || !dx && (ax <= 0 || ax >= T) || !dz && (az <= 0 || az >= T)) continue; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L / L)), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < bd) { bd = d; B = [ax, az, dx / L, dz / L, L, t * L, b, areaDe(r) > 0 ? 1 : -1]; } } });
    if (!B) continue; const [ax, az, dx, dz, L, s0, b, w] = B, nx = -dz * w, nz = dx * w, W0 = { V: 34, T: 34, M: 30, I: 22, K: 40, H: 11, D: 17 }[f[0]] || 22; let ok = 0;
    for (const k of [1, .75, .55, .4]) { for (const o of [0, 6, -6, 13, -13, 21, -21, 30, -30]) {
      const W = Math.min(W0 * k, L - 2), D = W0 * k * .85, u = Math.max(1, Math.min(L - 1 - W, s0 - W / 2 + o)); let bad = 0; for (let p = 0; p < 6 && !bad; p++) for (let q = 0; q < 6; q++) { const s = u + W * p / 5, d = 2.1 + D * q / 5, X = ax + dx * s + nx * d | 0, Z = az + dz * s + nz * d | 0; if (X < 0 || Z < 0 || X >= T || Z >= T || bid[Z * T + X] !== b + 1 || ras[Z * T + X] === 2) { bad = 1; break; } }
      if (bad) continue; const c = (s, d) => [ax + dx * s + nx * d, az + dz * s + nz * d], q = Float32Array.from([c(u, 2), c(u + W, 2), c(u + W, 2 + D), c(u, 2 + D)].flat()); fill([q], c => { ras[c] = 2; }); foto(q, f); ok = 1; break;
    } if (ok) break; }
  }
  // debajo y al lado de puentes y segundos pisos tampoco, para que no atraviesen el tablero
  rings(a, 'e').forEach((r, i) => { if (a.ef[i] & 2 || a.ec[i] === 3 || a.ec[i] === 4 || !(a.nz[a.ea[i]] || a.nz[a.eb[i]])) return; const R = a.eh[i] / 10 + 1.6; for (let q = 2; q < r.length; q += 2) { const L = Math.hypot(r[q] - r[q - 2], r[q + 1] - r[q - 1]), n = Math.ceil(L / 3) || 1; for (let k = 0; k <= n; k++) { const x = r[q - 2] + (r[q] - r[q - 2]) * k / n, z = r[q - 1] + (r[q + 1] - r[q - 1]) * k / n; for (let v = Math.max(0, z - R | 0); v <= Math.min(T - 1, z + R); v++) for (let u = Math.max(0, x - R | 0); u <= Math.min(T - 1, x + R); u++) if ((u - x) ** 2 + (v - z) ** 2 < R * R) nov[v * T + u] = 1; } } });
  // casas inventadas donde el mapa abierto no tiene edificios
  mz.forEach((r, b) => {
    const t = a.mt[b], A = AR[b]; if (!(t === 0 || t === 3 || t === 4 || t === 8) || A < 130 || A > 60000) return;
    const w = areaDe(r) > 0 ? 1 : -1, n = r.length / 2;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ax = r[j * 2], az = r[j * 2 + 1], bx = r[i * 2], bz = r[i * 2 + 1], L = Math.hypot(bx - ax, bz - az); if (L < 6 || ax === bx && (ax <= 0 || ax >= T) || az === bz && (az <= 0 || az >= T)) continue;
      const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz * w, nz = dx * w, st = t === 8 ? 2.4 : 2;
      for (let u = 1.5; u < L - 5;) {
        const av = esVia(ax + dx * (u + 4), az + dz * (u + 4)), W = Math.min(L - 1 - u, av ? 9 + rnd() * 13 : 6 + rnd() * 6.5); let ok = 0; if (W < 5) break;
        for (const D of [(av ? 14 : 9) + rnd() * 7, 6.5, 4.5]) {
          let bad = 0; for (let p = 0; p < 4 && !bad; p++) for (let q = 0; q < 4; q++) { const s = u + .25 + (W - .5) * p / 3, d = st + .3 + (D - .4) * q / 3, x = ax + dx * s + nx * d | 0, z = az + dz * s + nz * d | 0; if (x < 0 || z < 0 || x >= T || z >= T || bid[z * T + x] !== b + 1 || ras[z * T + x] === 2 || nov[z * T + x]) { bad = 1; break; } }
          if (bad) continue;
          const c = (s, d) => [ax + dx * s + nx * d, az + dz * s + nz * d], q = [c(u, st), c(u + W, st), c(u + W, st + D), c(u, st + D)].flat(), f = Float32Array.from(q), sd = rnd() * 255 | 0, v = rnd();
          const pisos = av && t !== 4 && D > 6 ? (v < .22 ? 2 : v < .5 ? 3 + (rnd() * 2 | 0) : v < .8 ? 5 + (rnd() * 3 | 0) : v < .95 ? 8 + (rnd() * 4 | 0) : 12 + (rnd() * 8 | 0)) : t === 3 ? 2 + (rnd() * 4 | 0) : t === 4 ? 2 : v < .2 ? 1 : v < .7 ? 2 : v < .93 ? 3 : 4 + (rnd() * 2 | 0), al = pisos * 2.9 + .7, zo = t === 4 ? null : zona(h.i * T + f[0], h.j * T + f[1], av);
          if (zo) { const g = rnd(), Z = zo.find(q => g <= q[0]), n = Math.min(Z[2] + (rnd() * (Z[3] - Z[2] + 1) | 0), W < 9 ? 6 : 99), p = edificio(f, n * Z[4] + .7, 0, Z[5][rnd() * Z[5].length | 0], Z[1], Z[1] === 15 ? (Z[5][0] === 0x8a4a42 ? 60 : 150) + rnd() * 50 | 0 : Z[1] === 2 ? rnd() < .5 ? 158 : 168 : sd, Z[1] !== 16 && Z[1] !== 17 && rnd() < (av ? .75 : .4) ? 1 + (rnd() * 16 | 0) : 0); fill([f], c => { ras[c] = 2; }); if (n < 6 && rnd() < .5) tinaco(p[0], p[1], p[2], rnd() < .75); ok = 1; break; }
          const p = edificio(f, al, 0, av && pisos > 4 ? (pisos > 7 && sd & 1 ? TORR[sd % TORR.length] : GRIS[sd % GRIS.length]) : CASA[sd % CASA.length], t === 4 ? M.NAVE : pisos > 7 && sd & 1 ? M.TORRE : M.MURO, sd, rnd() < (av ? .9 : t === 3 ? .8 : .24) ? 1 + (rnd() * 16 | 0) : 0); fill([f], c => { ras[c] = 2; });
          if (pisos < 6 && rnd() < .6) tinaco(p[0] + (rnd() - .5) * 2, p[1], p[2] + (rnd() - .5) * 2, rnd() < .75); ok = 1; break;
        }
        u += ok ? W + (rnd() < .12 ? 2.5 : .05) : 2.5;
      }
    }
  });
  // qué fachadas dan a la calle y qué les cuelga: [x, y, z, giro, ancho, tipo, color, azar]
  const bal = []; { const ve = (x, z) => x < 0 || z < 0 || x >= T || z >= T ? 9 : ras[(z | 0) * T + (x | 0)], TO = [0xb5302a, 0x1f6b45, 0x24508f, 0xd9822b, 0xe4d9c0, 0x7a2f5a, 0xd8b23a];
    for (const [ax, az, bx, bz, L, nx, nz, u, g0, alto, mat, sd, sg, col] of FA) {
      const mx = (ax + bx) / 2, mz_ = (az + bz) / 2; let da = 0; if (ve(mx + nx * .9, mz_ + nz * .9) === 2) continue; for (let d = 1.5; d < 11; d += 1.5) { const q = ve(mx + nx * d, mz_ + nz * d); if (q === 2) break; if (q === 0) { da = 1; break; } } if (!da) continue;
      const an = Math.atan2(nx, nz), cw = L / u, pie = mat === M.PIEDRA, fn = mat === M.MURO ? 0 : Math.max(1, Math.floor((alto - .7) / (pie ? 4.5 : 3.2) + .5)), fh = fn ? (alto - .7) / fn : 2.9, pisos = fn || Math.floor((alto - .9) / 2.9), si = sd / 255, v = (sd * 7 + (L * 13 | 0)) % 17 / 17;
      const pon = (k, y, w, t, c) => { const s = (k + .5) / u; bal.push(ax + (bx - ax) * s, y, az + (bz - az) * s, an, w, t, c, rnd()); };
      const lleva = mat === M.MURO ? si > .55 && v < .75 : pie ? si < .5 || v < .5 : v < .55; if (lleva && pisos > 1) { const t = pie ? 0 : mat === M.DECO ? (sd & 1 ? 1 : 0) : v < .3 ? 1 : 0; for (let f = 1; f < Math.min(pisos, 7); f++) for (let k = 0; k < u; k++) { if (mat === M.DECO && (k + (sd >> 2)) % 2) continue; pon(k, g0 + f * fh + (pie ? .02 : .05), Math.min(cw * (pie ? .66 : .82), 3.4), t, t ? col : 0x1d1d21); } }
      if (sg && v > .22 && u > 0) { const c = TO[(sd + (L | 0)) % TO.length], t = sd & 1 ? 2 : 3; for (let k = 0; k < u; k++) if ((sd >> 3) % 3 || k % 2 === 0) pon(k, g0 + 2.46, cw * .92, t, c); }
      else if (mat === M.MURO && si <= .55 && v < .3 && pisos > 1) pon((sd >> 1) % u, g0 + 2.9 * (1 + sd % Math.max(1, Math.min(pisos - 1, 4))) + .12, .85, 4, 0xd5d6d2);
    } }
  // calles
  const ed = rings(a, 'e'), ne = ed.length, off = new Uint32Array(ne + 1), len = new Float32Array(ne); ed.forEach((r, i) => { off[i + 1] = off[i] + r.length; let s = 0; for (let q = 2; q < r.length; q += 2) s += Math.hypot(r[q] - r[q - 2], r[q + 1] - r[q - 1]); len[i] = s; });
  const pts = new Float32Array(off[ne]); ed.forEach((r, i) => pts.set(r, off[i]));
  const deg = new Uint8Array(a.ni.length), pd = new Uint8Array(a.ni.length), veh = c => c < 3 || c === 5 || c === 6; for (let i = 0; i < ne; i++) { const c = a.ec[i]; if (veh(c)) { deg[a.ea[i]]++; deg[a.eb[i]]++; } if (c === 3 && a.ef[i] & 1) { pd[a.ea[i]]++; pd[a.eb[i]]++; } }
  // camina una línea en pasos cortos: f(x,z,tx,tz,s)
  const paso = (r, st, f) => { let s = 0; for (let q = 2; q < r.length; q += 2) { const ax = r[q - 2], az = r[q - 1], bx = r[q], bz = r[q + 1], L = Math.hypot(bx - ax, bz - az); if (L < .01) continue; const n = Math.ceil(L / st), tx = (bx - ax) / L, tz = (bz - az) / L; if (q === 2) f(ax, az, tx, tz, 0); for (let k = 1; k <= n; k++) { let ux = tx, uz = tz; if (k === n && q + 2 < r.length) { const cx = r[q + 2] - bx, cz = r[q + 3] - bz, l = Math.hypot(cx, cz) || 1; ux += cx / l; uz += cz / l; const m = Math.hypot(ux, uz) || 1; ux /= m; uz /= m; } f(ax + (bx - ax) * k / n, az + (bz - az) * k / n, ux, uz, s + L * k / n); } s += L; } };
  function cinta(r, o, w, y, col, mat, s0 = 0, s1 = 1e9, dash = 0) { let P = null; paso(r, dash ? 1.5 : 7, (x, z, tx, tz, s) => { const g = at(x, z), px = x - tz * o, pz = z + tx * o, h = y(px, pz, s); const Q = [px + tz * w, pz - tx * w, px - tz * w, pz + tx * w, h, s, g]; if (P && P[5] >= s0 && s <= s1 && (!dash || (s % 9) < 3.5)) { const G_ = g; G_.q(G_.v(P[0], P[4], P[1], 0, 1, 0, col, mat, 0, 0, 0, P[5], 0), G_.v(P[2], P[4], P[3], 0, 1, 0, col, mat, 0, 0, 1, P[5], 0), G_.v(Q[2], Q[4], Q[3], 0, 1, 0, col, mat, 0, 0, 1, s, 0), G_.v(Q[0], Q[4], Q[1], 0, 1, 0, col, mat, 0, 0, 0, s, 0)); } P = Q; }); }
  const TB = []; for (let i = 0; i < ne; i++) { if (a.ef[i] & 2 || !veh(a.ec[i])) continue; const za = a.nz[a.ea[i]] / 10, zb = a.nz[a.eb[i]] / 10; if (za > 0 || zb > 0) { const r = ed[i], L = len[i]; let s = 0; for (let q = 2; q < r.length; q += 2) { const l = Math.hypot(r[q] - r[q - 2], r[q + 1] - r[q - 1]); TB.push([r[q - 2], r[q - 1], r[q], r[q + 1], za + (zb - za) * s / L, za + (zb - za) * (s + l) / L, a.eh[i] / 10, i]); s += l; } } }
  const junta = (x, z, e, i) => { for (const [ax, az, bx, bz, ea, eb, h, k] of TB) { if (k === i || x < Math.min(ax, bx) - h || x > Math.max(ax, bx) + h || z < Math.min(az, bz) - h || z > Math.max(az, bz) + h) continue; const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = ((x - ax) * dx + (z - az) * dz) / l; if (t < -.02 || t > 1.02) continue; if (Math.abs((z - az) * dx - (x - ax) * dz) / Math.sqrt(l) < h - .1 && Math.abs(ea + (eb - ea) * t - e) < 1.3) return true; } return false; };
  const dk = [], piso = (x, z) => { const i = (z | 0) * T + (x | 0); return x >= 0 && z >= 0 && x < T && z < T && ras[i] ? 1 : 0; };
  for (let i = 0; i < ne; i++) {
    const r = ed[i], c = a.ec[i], f = a.ef[i], hf = a.eh[i] / 10, L = len[i], A = a.ea[i], B = a.eb[i]; if (f & 2) continue;
    if (veh(c)) {
      const za = a.nz[A] / 10, zb = a.nz[B] / 10, up = za > 0 || zb > 0, Y = up ? (x, z, s) => hy(x, z) + za + (zb - za) * s / L : (x, z) => hy(x, z);
      if (up) {
        let P = null; const cc = 0xb8b0b8;
        paso(r, 8, (x, z, tx, tz, s) => {
          const e = za + (zb - za) * s / L, y0 = hy(x, z), y = y0 + e + .02, Q = { x, z, tx, tz, y, y0, e, s };
          if (P) {
            const g = at(x, z), S = (p, o, yy, nx, ny, nz, col, mat) => g.v(p.x - p.tz * o, yy, p.z + p.tx * o, nx, ny, nz, col, mat, 9, 0, 0, p.s, 0), nx = -tz, nz = tx;
            g.q(S(P, -hf, P.y, 0, 1, 0, 0x5b5670, M.ASF), S(P, hf, P.y, 0, 1, 0, 0x5b5670, M.ASF), S(Q, hf, Q.y, 0, 1, 0, 0x5b5670, M.ASF), S(Q, -hf, Q.y, 0, 1, 0, 0x5b5670, M.ASF));
            const b0 = P.e > 3.4 ? P.y - 1.1 : P.y0 - .2, b1 = Q.e > 3.4 ? Q.y - 1.1 : Q.y0 - .2, ra = Math.min(.9, P.e * .5), rb = Math.min(.9, Q.e * .5);
            for (const o of [-1, 1]) { const w = (hf + .25) * o; if (junta((P.x + Q.x) / 2 - (P.tz + Q.tz) / 2 * w, (P.z + Q.z) / 2 + (P.tx + Q.tx) / 2 * w, (P.e + Q.e) / 2, i)) continue; g.q(S(P, w, b0, nx * o, 0, nz * o, cc, M.PUENTE), S(Q, w, b1, nx * o, 0, nz * o, cc, M.PUENTE), S(Q, w, Q.y + rb, nx * o, 0, nz * o, cc, M.PUENTE), S(P, w, P.y + ra, nx * o, 0, nz * o, cc, M.PUENTE)); g.q(S(P, w, P.y + ra, 0, 1, 0, 0xe6dfd6, M.PUENTE), S(Q, w, Q.y + rb, 0, 1, 0, 0xe6dfd6, M.PUENTE), S(Q, hf * o, Q.y + rb, 0, 1, 0, 0xe6dfd6, M.PUENTE), S(P, hf * o, P.y + ra, 0, 1, 0, 0xe6dfd6, M.PUENTE)); }
            if (P.e > 3.4 || Q.e > 3.4) g.q(S(P, -hf, b0, 0, -1, 0, 0x8b8496, M.PUENTE), S(P, hf, b0, 0, -1, 0, 0x8b8496, M.PUENTE), S(Q, hf, b1, 0, -1, 0, 0x8b8496, M.PUENTE), S(Q, -hf, b1, 0, -1, 0, 0x8b8496, M.PUENTE));
            dk.push(P.x, P.z, P.y, x, z, y, hf);
            if (Q.e > 4 && (s / 32 | 0) !== (P.s / 32 | 0)) caja(x, y0 - .3, z, Math.min(2.4, hf), Q.e - .8, 1.5, Math.atan2(tx, -tz), 0xa79fac, M.PUENTE, 9, false);
          } P = Q;
        });
      }
      const y = (x, z, s) => Y(x, z, s) + .05, s0 = deg[A] > 2 ? 5 : 0, s1 = L - (deg[B] > 2 ? 5 : 0), ln = c === 0 && a.eo[i] && a.el[i] === 2 && hf < 4.7 ? 1 : a.el[i], bi = a.ek[i];
      if (s1 > s0 && c !== 6) {
        if (a.eo[i]) { for (let k = 1; k < ln; k++) cinta(r, -hf + 2 * hf * k / ln, .085, y, 0xf6f0e4, M.PINT, s0, s1, 1); }
        if (a.eo[i] && c && hf > 3) { cinta(r, -hf + .35, .07, y, 0xffc21a, M.PINT, s0, s1); cinta(r, hf - .35, .07, y, 0xf6f0e4, M.PINT, s0, s1); }
        if (!a.eo[i] && hf > 2.8 && c) { cinta(r, -.14, .06, y, 0xffc21a, M.PINT, s0, s1); cinta(r, .14, .06, y, 0xffc21a, M.PINT, s0, s1); for (let k = 1; k < ln; k++) for (const o of [-1, 1]) cinta(r, o * hf * k / ln, .07, y, 0xf6f0e4, M.PINT, s0, s1, 1); }
        if (bi & 1) { cinta(r, hf - 1, .75, y, 0x2fae66, M.PINT, s0, s1); cinta(r, hf - 1.9, .1, (x, z, s) => y(x, z, s) + .01, 0xfff7e8, M.PINT, s0, s1); }
        if (bi & 2) { cinta(r, -hf + 1, .75, y, 0x2fae66, M.PINT, s0, s1); cinta(r, -hf + 1.9, .1, (x, z, s) => y(x, z, s) + .01, 0xfff7e8, M.PINT, s0, s1); }
        if (bi & 4) cinta(r, hf - 1.6, .09, y, 0xffc21a, M.PINT, s0, s1);
      }
      if (!up && (c === 1 || c === 2 || c === 5) && a.eo[i] && ln > 1 && L > 45 && a.em[i] >= 0 && (h.i * 31 + h.j * 17 + i) % 4 === 0) { let ok = 0; paso(r, 4, (x, z, tx, tz, s) => { if (ok || s < L * .5) return; ok = 1; const y = hy(x, z), an = Math.atan2(tx, -tz), w = hf + 1; for (const o of [-1, 1]) caja(x - tz * w * o, y, z + tx * w * o, .3, 7, .3, an, 0x77738a, M.OBJ, 8, false); for (const e of [6.2, 6.9]) caja(x, y + e, z, .16, .14, w * 2, an, 0x77738a, M.OBJ, 8); senal.push(x, y + 6.4, z, Math.atan2(-tx, -tz), a.em[i], Math.min(w * 1.1, 6.5)); }); }
      if (!up && c < 3) for (const [N, sg] of [[A, 1], [B, -1]]) if (a.ns[N] && deg[N] > 2) {
        let w = 0; for (let k = 0; k < ne; k++) if (k !== i && a.ec[k] < 3 && (a.ea[k] === N || a.eb[k] === N)) w = Math.max(w, a.eh[k] / 10); const d0 = Math.min(w + 1, L * .45), S = sg > 0 ? d0 : L - d0 - 3; let done = 0;
        if (L > 14) paso(r, 1, (x, z, tx, tz, s) => { if (done || s < S) return; done = 1; const g = at(x, z); for (let o = -hf + .5; o < hf - .4; o += 1.05) { const q = [[0, o], [0, o + .52], [3, o + .52], [3, o]].map(([u, v]) => { const X = x + tx * u - tz * v, Z = z + tz * u + tx * v; return g.v(X, hy(X, Z) + .055, Z, 0, 1, 0, 0xfff7e8, M.PINT, 0, 0, 0, 0, 0); }); g.q(...q); } });
      }
      // postes con cables, luminarias
      if (!up && L > 16 && (c === 0 || c === 1 || c === 2)) {
        let P = null, nxt = 6 + rnd() * 5, sd = rnd() < .5 ? 1 : -1, lum = c > 0, cab = c === 0 && rnd() < .75;
        if (lum || cab) paso(r, 2, (x, z, tx, tz, s) => {
          if (s < nxt || s > L - 4) return; nxt = s + (lum ? 26 : 29); const px = x - tz * (hf + .7) * sd, pz = z + tx * (hf + .7) * sd; if (!(px > 0 && pz > 0 && px < T && pz < T) || ![1, 3].includes(ras[(pz | 0) * T + (px | 0)])) { P = null; return; }
          const y = hy(px, pz); if (lum) { caja(px, y, pz, .16, 8.4, .16, 0, 0x4d4a63, M.OBJ, 3, false); const ox = tz * sd, oz = -tx * sd; caja(px + ox * .9, y + 8.35, pz + oz * .9, 2, .12, .14, Math.atan2(oz, ox), 0x4d4a63, M.OBJ, 3); caja(px + ox * 1.9, y + 8.2, pz + oz * 1.9, .8, .16, .34, Math.atan2(oz, ox), 0xffe9a8, M.FOCO, 3); luces.push(px + ox * 1.9, y + 8.2, pz + oz * 1.9); sd = -sd; }
          else { caja(px, y, pz, .2, 7.6, .2, .3, 0x8d8577, M.OBJ, 4, false); caja(px, y + 6.9, pz, 1.5, .1, .1, Math.atan2(tx, -tz), 0x6d655c, M.OBJ, 4); if (rnd() < .22) caja(px + .32, y + 5.4, pz, .55, .85, .55, 0, 0x9aa0a8, M.OBJ, 5); if (P) for (const [o, dy] of [[-.6, 7.02], [.6, 7.02], [0, 6.1]]) { const g = at(px, pz); let l = null; for (let k = 0; k <= 5; k++) { const t = k / 5, X = P[0] + (px - P[0]) * t - tz * o, Z = P[2] + (pz - P[2]) * t + tx * o, yy = P[1] + (y - P[1]) * t + dy - 2.6 * t * (1 - t), n = [g.v(X, yy, Z, tz, 0, -tx, 0x1a1230, M.OBJ, 6, 0, 0, 0, 0), g.v(X, yy + .055, Z, tz, 0, -tx, 0x1a1230, M.OBJ, 6, 0, 0, 0, 0)]; if (l) g.q(l[0], n[0], n[1], l[1]); l = n; } } P = [px, y, pz]; }
          if (rnd() < .3) { const X = px + tx * 5, Z = pz + tz * 5; if (piso(X, Z) && ras[(Z | 0) * T + (X | 0)] === 1) arboles.push(X, Z, .55 + rnd() * .5, rnd() < .4 ? 1 : 0); }
        });
      }
    } else {
      if (c === 3 && f & 1) { const e = 5.6, ra = pd[A] < 2, rb = pd[B] < 2, y = (x, z, s) => hy(x, z) + Math.min(e, ra ? .3 + s * .62 : e, rb ? .3 + (L - s) * .62 : e); cinta(r, 0, 1.3, y, 0xd8d2c8, M.PUENTE); for (const o of [-1.3, 1.3]) for (const k of [0, .45, .95]) cinta(r, o, .06, (x, z, s) => y(x, z, s) + k, 0xffc21a, M.OBJ); }
      else if (hf > 1 || c === 4) cinta(r, 0, c === 4 ? 1.1 : hf, (x, z) => hy(x, z) + (piso(x, z) ? .27 : .06), c === 4 ? 0x2fae66 : 0xe0cba9, c === 4 ? M.PINT : M.PLAZA);
    }
  }
  for (let i = 0; i < a.trx.length; i++) { const x = a.trx[i] / 10, z = a.try[i] / 10, k = (z | 0) * T + (x | 0); if (ras[k] !== 2) arboles.push(x, z, .8 + rnd() * .5, rnd() < .3 ? 1 : 0); }
  // puestos de comida en esquinas
  for (let i = 0; i < a.ni.length; i++) if (deg[i] > 2 && rnd() < .3) { const x0 = a.nx[i] / 10, z0 = a.ny[i] / 10, q = rnd() * 6.28; for (let k = 0; k < 10; k++) { const d = 5 + k, x = x0 + Math.cos(q + k) * d, z = z0 + Math.sin(q + k) * d; if (x > 1 && z > 1 && x < T - 2 && z < T - 2 && [0, 1, T, T + 1, -1, -T].every(o => ras[(z | 0) * T + (x | 0) + o] === 1)) { puestos.push(x, z, q, rnd() * 6 | 0); break; } } }
  const ch = G.map(g => g.done()), E = { off, pts, len, a: Uint32Array.from(a.ea, k => a.ni[k]), b: Uint32Array.from(a.eb, k => a.ni[k]), c: a.ec.slice(), o: a.eo.slice(), l: a.el.slice(), h: a.eh.slice(), m: a.em.slice(), f: a.ef.slice(), nb: a.en_.slice() }, N = { id: a.ni.slice(), x: Float32Array.from(a.nx, v => v / 10), z: Float32Array.from(a.ny, v => v / 10), s: a.ns.slice(), y: Float32Array.from(a.nz, v => v / 10) };
  const out = { id, i: h.i, j: h.j, names: h.n, H, ras, ch, E, N, dk: Float32Array.from(dk), tr: Float32Array.from(arboles), pu: Float32Array.from(puestos), lu: Float32Array.from(luces), bl: Float32Array.from(bal), se: Float32Array.from(senal) };
  const tf = [H.buffer, ras.buffer, out.dk.buffer, out.tr.buffer, out.pu.buffer, out.lu.buffer, out.bl.buffer, out.se.buffer]; for (const c of ch) tf.push(c.p.buffer, c.u.buffer, c.c.buffer, c.a.buffer, c.o.buffer, c.i.buffer); for (const o of [E, N]) for (const k in o) tf.push(o[k].buffer);
  return [out, tf];
}
onmessage = async e => {
  const d = e.data;
  try {
    const p = parse(await inflate(d.buf));
    if (d.map) { const o = { id: d.id, h: p.h }; for (const k of ['e', 'a', 'c', 'g', 'w']) o[k] = rings(p.a, k).map(r => r.map(v => v * 20)); for (const k of ['ec', 'em', 'ai', 'r']) o[k] = p.a[k].slice(); postMessage(o); return; }
    const [o, t] = build(p, d.id, d.ft); postMessage(o, t);
  } catch (x) { postMessage({ id: d.id, err: String(x && x.stack || x) }); }
};
