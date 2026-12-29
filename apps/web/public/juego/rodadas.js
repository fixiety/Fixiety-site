// Calles capturadas por la comunidad: firma en el piso, manta sobre la calle y la persona que la rodó pedaleando ahí.
import * as THREE from 'three';
import { Bici } from './modelos.js';
const nor = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), TI = '#17102b', PA = '#fff7e8';
const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t; };
const letra = (x, s, X, Y, w, px, col, borde) => { x.font = `400 ${px}px Bangers, Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; if (borde) { x.strokeStyle = TI; x.lineWidth = px * .16; x.strokeText(s, X, Y, w); } x.fillStyle = col; x.fillText(s, X, Y, w); };
export class Rodadas {
  constructor(esc, m, L) { this.esc = esc; this.m = m; this.L = L; this.v = new Map(); this.f = 0; }
  // arma lo que haya cerca y suelta lo que quedó lejos
  tic(dt, J) {
    if ((this.f -= dt) < 0) { this.f = .6; this.L.forEach((r, i) => { const d = Math.hypot(r.x - J.x, r.z - J.z), y = this.v.get(i); if (!y && d < 420) { const o = this.pon(r); if (o) this.v.set(i, o); } else if (y && d > 620) { this.quita(y); this.v.delete(i); } }); }
    for (const o of this.v.values()) this.rueda(o, dt, J);
  }
  pon(r) {
    const n = nor(r.calle), c = this.m.cerca(r.x, r.z, e => e.c < 3 && nor(e.n).includes(n), 3); if (!c) return null; const e = c.e, g = new THREE.Group(), pts = [], col = '#' + (r.color || 0xe4007c).toString(16).padStart(6, '0');
    const piso = lienzo(512, 1024, x => { x.fillStyle = PA; x.fillRect(14, 10, 484, 1004); x.fillStyle = col; x.fillRect(30, 26, 452, 972); letra(x, r.num ? 'RODADA POR' : 'AQUÍ VA', 256, 130, 400, 130, '#ffb000', 1); letra(x, r.por, 256, 470, 430, 380, PA, 1); letra(x, r.calle, 256, 800, 420, 130, '#ffb000', 1); if (r.fecha) letra(x, r.fecha, 256, 935, 400, 90, PA, 1); });
    const manta = lienzo(2048, 384, x => { x.fillStyle = col; x.fillRect(0, 0, 2048, 384); x.fillStyle = TI; x.fillRect(0, 0, 2048, 14); x.fillRect(0, 370, 2048, 14); letra(x, r.por, 1024, 150, 1900, 210, PA, 1); letra(x, (r.num ? `Rodó y capturó ${r.calle}` : `Aquí va tu nombre · ${r.calle}`).toUpperCase(), 1024, 310, 1900, 92, '#ffffff', 1); });
    for (const s of [Math.max(8, c.s - 26), Math.min(e.L - 8, c.s + 26)].filter((s, i, a) => !i || s - a[0] > 20)) { const p = this.m.punto(e, s), k = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 17).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: piso, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); const o = e.o ? -e.h * .32 : e.h * .5; k.position.set(p.x - p.tz * o, this.m.suelo(p.x, p.z).y + .11, p.z + p.tx * o); k.rotation.y = Math.atan2(p.tx, p.tz); g.add(k); pts.push(k.position); }
    { const p = this.m.punto(e, Math.min(e.L - 3, c.s + 34)), y = this.m.suelo(p.x, p.z).y, an = e.h * 2 + 2.4, B = new THREE.Group(), T = new THREE.PlaneGeometry(an, Math.min(1.9, an * .19)); for (const a of [0, Math.PI]) { const q = new THREE.Mesh(T, new THREE.MeshBasicMaterial({ map: manta })); q.position.set(0, 6.3, a ? .02 : -.02); q.rotation.y = a; B.add(q); } for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 7.4, 10), new THREE.MeshBasicMaterial({ color: 0x2a2436 })); q.position.set(s * an / 2, 3.7, 0); B.add(q); } B.position.set(p.x, y, p.z); B.rotation.y = Math.atan2(p.tx, p.tz); g.add(B); }
    this.esc.add(g); const b = new Bici(r.bici || {}); this.esc.add(b.g); return { r, e, g, b, s: c.s, d: 1, cr: 0, tp: 0, yaw: null, y: null };
  }
  rueda(o, dt, J) {
    const lu = Math.round((this.luz ?? 1) * 20) / 20; if (o.lz !== lu) { o.lz = lu; o.g.traverse(q => { if (q.material?.map) q.material.color.setScalar(lu); }); }
    const v = 5.2, e = o.e; o.s += o.d * v * dt; if (o.s > e.L - 4 && o.d > 0 || o.s < 4 && o.d < 0) { const p = this.m.punto(e, o.s), n = o.d > 0 ? e.b : e.a, q = n?.e.find(k => k !== e && k.n === e.n && k.c < 3 && k.L > 9 && Math.hypot(n.x - o.r.x, n.z - o.r.z) < 170); if (q) { o.e = q; o.d = q.a === n ? 1 : -1; o.s = o.d > 0 ? .1 : q.L - .1; } else o.d *= -1; }
    const p = this.m.punto(o.e, o.s), h = Math.max(1, o.e.h - 1.5) * (o.e.o ? 1 : o.d), X = p.x - p.tz * h, Z = p.z + p.tx * h, k = Math.min(1, dt * 4); o.x = o.x == null ? X : o.x + (X - o.x) * k; o.z = o.z == null ? Z : o.z + (Z - o.z) * k; const y = this.m.suelo(o.x, o.z, o.y ?? 1e9).y; o.y = o.y == null ? y : o.y + (y - o.y) * Math.min(1, dt * 9);
    const ya = Math.atan2(p.tx * o.d, p.tz * o.d); o.yaw = o.yaw == null ? ya : o.yaw + Math.atan2(Math.sin(ya - o.yaw), Math.cos(ya - o.yaw)) * Math.min(1, dt * 3.4); o.cr += v / .335 * 17 / 48 * dt; o.rd = (o.rd || 0) + v / .335 * dt; o.tp -= dt; const g = o.b.g; g.visible = Math.hypot(o.x - J.x, o.z - J.z) < 170; g.position.set(o.x, o.y, o.z); if (g.visible && o.tp < 0) { o.tp = 1 / 12; g.rotation.set(0, o.yaw, 0, 'YXZ'); o.b.pon(o.cr, 0, 0); o.b.gira(o.rd); }
  }
  quita(o) { for (const g of [o.g, o.b.g]) { g.parent?.remove(g); g.traverse(q => { q.geometry?.dispose(); q.material?.map?.dispose(); q.material?.dispose?.(); }); } }
}
// los códigos de Fundador se guardan como huella, no en claro
export async function huella(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fixiety·' + String(s).toUpperCase().replace(/[^A-Z0-9]/g, ''))); return [...new Uint8Array(b)].slice(0, 10).map(x => x.toString(16).padStart(2, '0')).join(''); }
