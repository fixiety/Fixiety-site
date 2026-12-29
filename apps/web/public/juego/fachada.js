// Lo que cuelga de las fachadas cerca del jugador: balcones, toldos y minisplits. Ancho 1 en x, sale hacia +z.
import * as THREE from 'three';
import { une } from './modelos.js';
const I = 0xff00ff, G = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
export function colgar(k) {
  const L = [], D = .72;
  if (k === 0) { // herrería: losa delgada, barrotes y pasamanos
    L.push([G(1, .09, D, 0, -.045, D / 2), 0xb9b2a4], [G(.94, .05, D - .08, 0, -.11, D / 2 - .04), 0x8f897d]);
    for (const y of [.12, .92]) L.push([G(1, .035, .035, 0, y, D - .03), I], [G(.012, .035, D, -.49, y, D / 2), I], [G(.012, .035, D, .49, y, D / 2), I]);
    for (let i = 0; i <= 16; i++) L.push([G(.007, .82, .016, -.49 + i * .98 / 16, .51, D - .03), I]); for (const s of [-1, 1]) for (let i = 1; i < 5; i++) L.push([G(.007, .82, .016, s * .49, .51, i * D / 5), I]);
    for (const x of [-.34, .30]) { L.push([G(.12, .2, .2, x, .1, D - .2), 0xb0623a]); for (let i = 0; i < 5; i++) { const g = new THREE.IcosahedronGeometry(.13, 0); g.scale(.55, .9 + (i % 3) * .25, 1); g.translate(x + Math.sin(i * 2.1) * .05, .3 + (i % 3) * .07, D - .2 + Math.cos(i * 2.1) * .08); L.push([g, i & 1 ? 0x4f7a3a : 0x3f6a34]); } }
  } else if (k === 1) { // antepecho de concreto con macetas y ropa tendida
    L.push([G(1, .14, D + .1, 0, -.07, (D + .1) / 2), 0xbdb6a9], [G(1, .72, .1, 0, .36, D + .03), I], [G(.03, .72, D, -.485, .36, D / 2), I], [G(.03, .72, D, .485, .36, D / 2), I], [G(1.02, .05, .16, 0, .745, D + .03), 0xd9d3c6]);
    for (let i = 0; i < 4; i++) { const x = -.36 + i * .24; L.push([G(.07, .15, .15, x, .84, D + .03), 0xa85a36]); const g = new THREE.IcosahedronGeometry(.13, 0); g.scale(.6, 1.1, 1); g.translate(x, 1.0, D + .03); L.push([g, [0x4f7a3a, 0x6f8f3f, 0x3f6a34, 0xb0446a][i]]); }
    L.push([G(.96, .008, .008, 0, 1.75, .45), 0x2a2a2e]); [0xe8e4da, 0x5b83b0, 0xc8483f, 0xe8e4da].forEach((c, i) => L.push([G(.15, .55 - (i % 2) * .12, .012, -.33 + i * .21, 1.47 + (i % 2) * .06, .45), c]));
  } else if (k === 2) { // toldo curvo de lona con faldón
    const n = 7, A = 1.15, P = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; P.push([-.52 * (1 - Math.cos(a)) , A * Math.sin(a)]); } for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const x0 = -.5 + j / 8, x1 = x0 + 1 / 8, g = new THREE.BufferGeometry(), [y0, z0] = P[i], [y1, z1] = P[i + 1]; g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, z0, x0, y1, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x1, y0, z0], 3)); g.computeVertexNormals(); L.push([g, j & 1 ? 0xece6d8 : I]); }
    for (let j = 0; j < 8; j++) L.push([G(.123, .2, .012, -.5 + (j + .5) / 8, -.62, A), j & 1 ? 0xece6d8 : I]); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([s * .5, P[i][0], P[i][1], s * .5, -.52, 0, s * .5, P[i + 1][0], P[i + 1][1]], 3)); g.computeVertexNormals(); L.push([g, I]); }
  } else if (k === 3) { // toldo recto con tirantes
    const A = 1.45, pl = new THREE.PlaneGeometry(1, A, 8, 1); pl.rotateX(-Math.PI / 2 + .34); pl.translate(0, -.25, A / 2 - .03); L.push([pl, I], [G(1, .24, .012, 0, -.6, A - .08), I], [G(1, .05, .014, 0, -.71, A - .078), 0xece6d8]); for (const x of [-.47, .47]) L.push([G(.012, .025, A - .08, x, -.52, A / 2 - .04), 0x8f9298]); L.push([G(1, .025, .025, 0, -.5, A - .09), 0x8f9298]);
  } else { L.push([G(1, .55, .3, 0, .3, .2), I], [G(.9, .04, .34, 0, .0, .18), 0x55565c]); const d = new THREE.CylinderGeometry(.21, .21, .02, 16); d.rotateX(Math.PI / 2); d.scale(1.15, 1, 1); d.translate(-.14, .3, .355); L.push([d, 0x3a3b40]); for (let i = 0; i < 3; i++) L.push([G(.5, .012, .01, -.14, .18 + i * .12, .37), 0xb8bab6]); L.push([G(.02, 1.4, .04, .42, -.6, .03), 0xe0ddd4]); }
  return une(L);
}
