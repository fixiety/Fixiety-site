// Rodar con otros: sala en vivo (presencia de la página) y retos que viajan en un código de texto.
import * as THREE from 'three';
import { Bici, BIKE0, COL0, PER0, marcaDe } from './modelos.js';
import { abreCanal } from './canal.js';
const N = (v, a, b, d = 0) => { v = +v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; }, ang = a => Math.atan2(Math.sin(a), Math.cos(a));
export const FRASES = ['¡Arre!', '¡Espérenme!', '¡Por acá!', '¡Buena rodada!', '¡Aguas!', '¡Otra vuelta!'];
// texto de otras personas: corto, sin controles ni caracteres invisibles
export const limpio = (s, n = 14) => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N}\p{P}\p{Zs}\p{Sc}+]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);
const PER = Object.keys(PER0), COLS = [...new Set([...Object.keys(BIKE0.col), ...Object.keys(COL0)])];
// lo que otro jugador dice de su bici se revisa campo por campo
export function sanaCfg(c) {
  c = c && typeof c === 'object' ? c : {}; const p = c.per && typeof c.per === 'object' ? c.per : {}, k = c.col && typeof c.col === 'object' ? c.col : {}, per = { ...PER0 }, col = { ...BIKE0.col, ...COL0 };
  for (const q of PER) if (typeof PER0[q] === 'boolean') per[q] = p[q] === true; else if (typeof p[q] === 'string' && /^[a-z_]{1,16}$/.test(p[q])) per[q] = p[q];
  for (const q of COLS) if (Number.isInteger(k[q]) && k[q] >= 0 && k[q] <= 0xffffff) col[q] = k[q];
  return { per, col, tipo: N(c.tipo, 0, 3) | 0, rueda: N(c.rueda, 0, 4) | 0, manubrio: N(c.manubrio, 0, 3) | 0, texto: limpio(c.texto), bandas: c.bandas === true, freno: c.freno === true, canasta: c.canasta === true, placa: c.placa === true, dientes: N(c.dientes, 36, 56, 48), pinon: N(c.pinon, 12, 20, 17) };
}
// nombre flotante
function etiqueta(tx, col = '#f4f1ea') { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'); x.font = '700 54px "Barlow Condensed","Arial Narrow",sans-serif'; const w = Math.min(490, x.measureText(tx).width + 40); x.fillStyle = '#0d0f12cc'; x.fillRect(256 - w / 2, 10, w, 76); x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tx, 256, 51, 470); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); s.scale.set(1.9, .356, 1); s.renderOrder = 6; return s; }
const tira = s => { if (s) { s.parent?.remove(s); s.material.map.dispose(); s.material.dispose(); } };
// otro ciclista en la calle
export class Otro {
  constructor(esc, m, nom, cfg) { this.esc = esc; this.m = m; this.nom = nom; this.b = new Bici(cfg); this.b.g.visible = false; esc.add(this.b.g); this.et = etiqueta(nom); this.b.g.add(this.et); this.et.position.y = 2.25; this.x = null; this.cr = 0; this.ru = 0; this.v = 0; this.yaw = 0; this.sk = 0; }
  dice(tx) { tira(this.gl); this.gl = etiqueta(tx, '#ffc21a'); this.gl.position.y = 2.72; this.b.g.add(this.gl); this.gt = 3.4; }
  // o: posición que se quiere alcanzar; k: qué tan rápido se corrige
  lleva(o, dt, k = 9) {
    if (this.x == null || Math.hypot(o.x - this.x, o.z - this.z) > 40) { this.x = o.x; this.z = o.z; this.y = o.y ?? this.m.suelo(o.x, o.z).y; this.yaw = o.yaw; } const f = Math.min(1, dt * k); this.x += (o.x - this.x) * f; this.z += (o.z - this.z) * f; this.v += (o.v - this.v) * Math.min(1, dt * 6); this.yaw += ang(o.yaw - this.yaw) * Math.min(1, dt * 8);
    const y = this.m.suelo(this.x, this.z, o.y ?? this.y).y; this.y += (y - this.y) * Math.min(1, dt * 10); this.sk = o.sk; const d = this.v * dt / .335; if (!o.sk) { this.ru += d; this.cr += d * 17 / 48; }
    const b = this.b; b.g.position.set(this.x, this.y, this.z); const wh = o.wh || 0; { const be = o.be || 0; this.sq_ = o.sk ? (this.sq_ || 0) + dt : 0; b.be = be; b.st = this.sq_; b.inc = N(o.in, -.8, .8) - be * .52; b.g.position.x += (Math.sin(this.yaw) - Math.sin(this.yaw + be)) * .575; b.g.position.z += (Math.cos(this.yaw) - Math.cos(this.yaw + be)) * .575; b.g.rotation.set(-wh, this.yaw + be, o.pie ? 0 : b.inc, 'YXZ'); } if (wh) { b.g.position.y += .4 * Math.sin(wh); const d_ = -.4 * (1 - Math.cos(wh)); b.g.position.x += Math.sin(this.yaw) * d_; b.g.position.z += Math.cos(this.yaw) * d_; } b.lp = Math.min(.45, dt * 7); if (b.g.visible) { if (o.pie) { this.pf = (this.pf || 0) + this.v * dt * 4; b.anda(this.pf, this.v, dt); this.ap = 1; } else { if (this.ap) { b.monta(); this.ap = 0; } b.pon(this.cr, 0, o.sk ? 2 : wh > .12 ? 3 : o.de ? 1 : 0); } b.gira(this.ru, o.sk ? 0 : this.v / .335); }
    if (this.gl && (this.gt -= dt) < 0) { tira(this.gl); this.gl = null; }
  }
  fuera() { tira(this.et); tira(this.gl); this.esc.remove(this.b.g); this.b.cu.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
}
// ---- sala en vivo: en el sitio va por Supabase (canal.js); dentro de claude.ai, por el canal de la página
export const PROPIO = !window.claude?.use;
export class Sala {
  constructor(esc, m) { this.esc = esc; this.m = m; this.estado = 'nada'; this.cod = ''; this.O = new Map(); this.yo = {}; this.te = 0; this.sq = 0; this.al = null; }
  // consigue el canal; responde true solo si de verdad hay con quién hablar
  async abre() {
    if (this.r && (!PROPIO || this.r.connected())) return true; if (this.estado === 'no') return false; this.estado = 'conectando';
    try { this.r = await Promise.race([PROPIO ? this.r || abreCanal() : window.claude.use('room'), new Promise(q => setTimeout(() => q(null), 12000))]); } catch { this.r = null; } if (!this.r) { this.estado = 'no'; return false; }
    const ok = await new Promise(q => { const f = setTimeout(() => q(this.r.connected()), 9000); try { this.r.onConnection(c => { this.con = c; if (c) { clearTimeout(f); q(true); } this.al?.(); }, () => { clearTimeout(f); this.muere(); q(false); }); } catch { clearTimeout(f); q(false); } }); if (!ok) { this.r?.cierra?.(); this.r = null; this.estado = PROPIO ? 'nada' : 'no'; return false; } this.estado = 'lista'; return true;
  }
  muere() { this.estado = 'no'; this.r = null; this.s = null; this.cod = ''; this.vacia(); this.al?.(); }
  async entra(cod, yo) {
    if (!await this.abre()) return 'no'; await this.sal(); try { this.s = await this.r.join('fx-' + cod); } catch (e) { if (PROPIO) this.estado = 'nada'; return e?.code === 'limit_reached' ? 'lleno' : 'no'; }
    this.cod = cod; this.estado = 'dentro'; this.yo = yo; this.un = this.s.onPeers(() => this.al?.(), () => { this.cod = ''; this.s = null; this.vacia(); this.estado = 'lista'; this.al?.('fin'); }); try { this.ul = this.r.onPeers?.(() => this.al?.(), () => 0); } catch { this.ul = null; } this.pon({ n: yo.n, c: yo.c, q: Date.now() }); return 'si';
  }
  async sal() { const s = this.s; this.un?.(); this.un = null; this.ul?.(); this.ul = null; try { this.r?.presence?.({ s: null, p: null, n: null, c: null, e: null, q: null })?.catch?.(() => 0); } catch { /* sin canal común */ } this.s = null; this.cod = ''; this.vacia(); if (this.estado === 'dentro') this.estado = 'lista'; try { await s?.leave(); } catch { /* ya estaba fuera */ } }
  vacia() { for (const o of this.O.values()) o.a?.fuera(); this.O.clear(); }
  pon(p) { if (!this.s) return; this.s.presence(p).catch(() => 0); try { this.r?.presence?.({ ...p, s: this.cod })?.catch?.(() => 0); } catch { /* sin canal común */ } }
  diag() { const f = o => { try { return o?.peers?.().map(q => [q.peer.slice(0, 4), q.isMe ? 1 : 0, q.sameTab ? 1 : 0, Object.keys(q.presence || {}).join('')]); } catch (e) { return String(e); } }; return { con: this.r?.connected?.(), comun: f(this.r), sala: f(this.s), cod: this.cod }; }
  dice(i) { this.pon({ e: [i, ++this.sq] }); }
  // gente en la sala además de mí, ya revisada
  gente() { const L = [], T_ = new Map(); if (this.s) { for (const p of this.s.peers()) T_.set(p.peer, p); let c = []; try { c = this.r?.peers?.() || []; } catch { c = []; } for (const p of c) if (p.presence?.s === this.cod) { const q = T_.get(p.peer); if (!q || p.updatedAt > q.updatedAt) T_.set(p.peer, p); } } for (const p of T_.values()) { if (p.sameTab || p.kind !== 'viewer') continue; const d = p.presence || {}, a = Array.isArray(d.p) ? d.p : null; L.push({ id: p.peer, nom: limpio(d.n) || 'Ciclista', d, a, en: p.updatedAt }); } return L; }
  tic(dt, J, extra) {
    if (!this.s) return; this.te -= dt; if (this.te < 0) { this.te = .1; const r = (v, k) => Math.round(v * k) / k, p = [r(J.x, 20), r(J.z, 20), r(J.y, 10), r(ang(J.yaw), 100), r(J.v, 10), J.skid ? 1 : 0, r(J.incl, 100), J.dale ? 1 : 0, r(J.wh || 0, 100), J.pie ? 1 : 0, r(J.be || 0, 100)], s = p.join(); if (s !== this.ua) { this.ua = s; this.pon({ p }); } }
    const G_ = this.gente(), viv = new Set(), now = Date.now(), cerca = G_.filter(g => g.a && Math.hypot(N(g.a[0], -9e4, 9e4) - J.x, N(g.a[1], -9e4, 9e4) - J.z) < 230).sort((a, b) => Math.hypot(a.a[0] - J.x, a.a[1] - J.z) - Math.hypot(b.a[0] - J.x, b.a[1] - J.z)).slice(0, 9);
    for (const g of G_) { let o = this.O.get(g.id); if (!o) this.O.set(g.id, o = { e: null, nuevo: 1 }); o.g = g; viv.add(g.id); o.nom = g.nom; if (g.a) { o.x = N(g.a[0], -9e4, 9e4); o.z = N(g.a[1], -9e4, 9e4); } const e = Array.isArray(g.d.e) ? g.d.e : null; if (e && o.e !== null && e[1] !== o.e) { const i = e[0] | 0; extra?.dice?.(o, i); if (i >= 0 && FRASES[i]) o.a?.dice(FRASES[i]); } o.e = e ? e[1] : 0; }
    for (const [id, o] of this.O) if (!viv.has(id)) { o.a?.fuera(); this.O.delete(id); }
    const ver = new Set(cerca.map(g => g.id)); for (const [id, o] of this.O) {
      if (!ver.has(id)) { if (o.a) { o.a.fuera(); o.a = null; } continue; } const cj = o.g.d.c; if (!o.a || o.cj !== cj || o.a.nom !== o.nom) { o.a?.fuera(); o.cj = cj; o.a = new Otro(this.esc, this.m, o.nom, sanaCfg(cj)); }
      const a = o.g.a, v = N(a[4], 0, 24), yw = N(a[3], -7, 7), ed = Math.min(1, Math.max(0, (now - o.g.en) / 1000)); o.a.b.g.visible = true; o.a.lleva({ x: o.x + Math.sin(yw) * v * ed, z: o.z + Math.cos(yw) * v * ed, y: N(a[2], 0, 6000, J.y) + .5, yaw: yw, v, sk: a[5] === 1, in: a[6], de: a[7] === 1, wh: N(a[8], 0, 1.2), pie: a[9] === 1, be: N(a[10], -1, 1) }, dt); }
  }
}
// ---- retos en un código: salida, meta, tiempo, trayecto por segundo y la bici de quien lo hizo
const GOR = ['gorra_atras', 'gorra', 'ciclista', 'gorro', 'pescador', 'casco', 'panuelo', 'ninguno'], ROP = ['chamarra', 'sudadera', 'playera', 'jersey', 'camisa', 'tirantes'], BOL = ['mensajera', 'mochila', 'caja', 'cangurera', 'ninguna'], PEL = ['corto', 'rapado', 'medio', 'bob', 'largo', 'chongo', 'chino', 'coleta', 'trenzas', 'mohawk', 'calvo'], CK = ['cuadro', 'tijera', 'rin', 'chamarra', 'pantalon', 'mochila', 'gorra', 'cuadro2', 'piel'];
const suma = B => { let a = 7; for (const b of B) a = a * 31 + b & 0xffff; return a & 255; };
export function codifica({ nom, cfg, x, z, gx, gz, t, pts }) {
  const B = [1], i24 = v => { v = Math.round(v * 10) + 0x800000; B.push(v >> 16 & 255, v >> 8 & 255, v & 255); }, tx = s => { const u = [...new TextEncoder().encode(limpio(s))].slice(0, 40); B.push(u.length, ...u); }, ix = (L, v) => Math.max(0, L.indexOf(v)); i24(x); i24(z); i24(gx); i24(gz); const ds = Math.min(65535, Math.round(t * 10)); B.push(ds >> 8, ds & 255); tx(nom); tx(marcaDe(cfg)); B.push(cfg.tipo | cfg.rueda << 2 | cfg.manubrio << 5, ix(GOR, cfg.per.gorro) | ix(ROP, cfg.per.ropa) << 3, ix(BOL, cfg.per.bolsa) | (cfg.per.figura === 'mujer' ? 8 : 0) | ix(PEL, cfg.per.pelo) << 4); for (const k of CK) { const c = cfg.col[k] ?? COL0[k] ?? 0; B.push(c >> 16 & 255, c >> 8 & 255, c & 255); }
  const n = Math.min(600, pts.length); B.push(n >> 8, n & 255); let qx = Math.round(x * 2), qz = Math.round(z * 2); for (let i = 0; i < n; i++) { const a = Math.max(-127, Math.min(127, Math.round(pts[i][0] * 2) - qx)), b = Math.max(-127, Math.min(127, Math.round(pts[i][1] * 2) - qz)); qx += a; qz += b; B.push(a & 255, b & 255); } B.push(suma(B)); let s = ''; for (const b of B) s += String.fromCharCode(b); return 'FXR-' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decodifica(s) {
  try {
    const q = String(s).replace(/\s+/g, '').match(/FXR-([A-Za-z0-9_-]{60,2400})/); if (!q) return null; const B = Uint8Array.from(atob(q[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (B[0] !== 1 || suma(B.subarray(0, B.length - 1)) !== B[B.length - 1]) return null; let i = 1; const u = () => { if (i >= B.length) throw 0; return B[i++]; }, i24 = () => ((u() << 16 | u() << 8 | u()) - 0x800000) / 10, tx = () => { const n = u(), a = B.subarray(i, i += n); return limpio(new TextDecoder().decode(a)); }, i8 = () => (u() << 24) >> 24;
    const x = i24(), z = i24(), gx = i24(), gz = i24(), t = (u() << 8 | u()) / 10, nom = tx() || 'Ciclista', texto = tx(), a = u(), b = u(), c = u(), col = {}; for (const k of CK) col[k] = u() << 16 | u() << 8 | u(); const n = u() << 8 | u(); if (n < 3 || n > 600 || t < 3 || [x, z, gx, gz].some(v => Math.abs(v) > 6e4)) return null; const pts = []; let qx = Math.round(x * 2), qz = Math.round(z * 2); for (let k = 0; k < n; k++) { qx += i8(); qz += i8(); pts.push([qx / 2, qz / 2]); }
    return { x, z, gx, gz, t, nom, pts, cfg: sanaCfg({ tipo: a & 3, rueda: a >> 2 & 7, manubrio: a >> 5, texto, col, bandas: false, per: { ...PER0, gorro: GOR[b & 7], ropa: ROP[b >> 3] || ROP[0], bolsa: BOL[c & 7] || BOL[0], figura: c & 8 ? 'mujer' : 'hombre', pelo: PEL[c >> 4] || PEL[0] } }) };
  } catch { return null; }
}
// el rival de un reto repite su trayecto segundo por segundo
export class Fantasma {
  constructor(esc, m, r) { this.r = r; this.P = [[r.x, r.z], ...r.pts]; this.o = new Otro(esc, m, r.nom, r.cfg); this.o.b.g.visible = true; this.nom = r.nom; this.x = r.x; this.z = r.z; this.fin = false; }
  en(t) { const P = this.P, n = P.length - 1, i = Math.max(0, Math.min(n - 1, Math.floor(t))), f = Math.max(0, Math.min(1, t - i)), a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)], h = k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f), v = Math.hypot(c[0] - b[0], c[1] - b[1]); return { x: h(0), z: h(1), v, yaw: v > .3 ? Math.atan2(c[0] - b[0], c[1] - b[1]) : null, sk: false }; }
  tic(dt, t) { const p = this.en(t); p.yaw ??= this.o.yaw; p.y = this.o.y == null ? undefined : this.o.y + .5; this.o.lleva(p, dt, 14); this.x = p.x; this.z = p.z; this.fin = t >= this.r.t; if (this.fin) this.o.v = 0; }
  fuera() { this.o.fuera(); }
}
