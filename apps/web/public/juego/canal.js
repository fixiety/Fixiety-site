// Canal de la sala en vivo sobre Supabase Realtime (solo Broadcast: no guarda nada ni toca tablas).
// Proyecto propio del juego, aparte del sitio. La llave es la publicable, hecha para estar en el navegador. Nunca poner aquí una llave secreta.
const URL_ = 'wss://sdiumlanbewmxexkmfjo.supabase.co/realtime/v1/websocket', LLAVE = 'sb_publishable_7aJ7H-D5YIB_bdKejnvORA_OEYoqINd';
export const TOPE = 8; // jugadores por sala
const LATE = 25000, SENAL = 10000, OLVIDO = 70000, GRANDE = 6000;
// cada mensaje cuenta una vez por quien lo manda y una por cada quien lo recibe: con más gente se manda más espaciado
const pausa = n => 1000 / Math.min(5, Math.max(1.25, 48 / (n * n)));
const nuevoId = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');

// una conexión con las mismas funciones que usa Sala: connected, onConnection, join
export function abreCanal() {
  let ws = null, viva = false, ref = 0, latido = 0, espera = 0, reint = 0, sinResp = 0, T = null; const oyen = new Set(), pend = new Map();
  const manda = (topic, event, payload, join_ref) => { if (ws?.readyState !== 1) return null; const r = String(++ref); ws.send(JSON.stringify({ topic, event, payload, ref: r, join_ref })); return r; };
  const avisa = v => { if (v !== viva) { viva = v; for (const f of oyen) f(v); } };
  const cae = s => { if (s !== ws) return; ws = null; clearInterval(latido); for (const f of pend.values()) f(false); pend.clear(); if (T) T.unida = false; avisa(false); if (T || oyen.size) { clearTimeout(espera); espera = setTimeout(conecta, Math.min(15000, 800 * 2 ** reint++) * (.7 + Math.random() * .6)); } };
  function conecta() {
    clearTimeout(espera); if (ws) return; let s; try { s = new WebSocket(`${URL_}?apikey=${LLAVE}&vsn=1.0.0`); } catch { return; } ws = s;
    s.onopen = () => { reint = 0; sinResp = 0; clearInterval(latido); latido = setInterval(() => { if (sinResp > 1) { s.close(); cae(s); return; } sinResp++; manda('phoenix', 'heartbeat', {}); }, LATE); avisa(true); T?.une(); };
    s.onclose = s.onerror = () => cae(s);
    s.onmessage = e => {
      if (typeof e.data !== 'string' || e.data.length > GRANDE) return; let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.topic === 'phoenix') { sinResp = 0; return; }
      if (!T || m.topic !== T.topic) return;
      if (m.event === 'phx_reply') { const f = pend.get(m.ref); pend.delete(m.ref); f?.(m.payload?.status === 'ok'); }
      else if (m.event === 'phx_error' || m.event === 'phx_close') { if (T.unida && (!m.join_ref || m.join_ref === T.jr)) { T.unida = false; const t = T; setTimeout(() => T === t && t.une(), 1500); } }
      else if (m.event === 'broadcast') T.oye(m.payload?.payload);
    };
  }
  async function join(nombre) {
    if (T) await T.leave(); const id = nuevoId(), P = new Map(), L = new Set(); let yo = {}, sucio = {}, reloj = 0, ult = 0, senal = 0, fuera = false, av = 0, pidio = 0;
    const topic = 'realtime:' + nombre;
    const di = x => t.unida && manda(topic, 'broadcast', { type: 'broadcast', event: 'j', payload: { id, ...x } }, t.jr);
    const cambia = () => { if (!av) av = setTimeout(() => { av = 0; for (const f of L) f({ peers: peers() }); }, 30); };
    const peers = () => [{ peer: id, isMe: true, sameTab: true, kind: 'viewer', presence: yo, updatedAt: Date.now() }, ...P.values()];
    const envia = () => { reloj = 0; if (fuera || !t.unida) return; const d = sucio; sucio = {}; if (Object.keys(d).length) { ult = Date.now(); di({ d }); } };
    const pide = () => { const n = Date.now(); if (n - pidio > 2000) { pidio = n; di({ hola: 1, p: yo }); } };
    const limpia = () => { const n = Date.now(); let q = 0; for (const [k, p] of P) if (n - p.visto > OLVIDO) { P.delete(k); q = 1; } if (q) cambia(); };
    const vuelve = () => { if (!document.hidden) pide(); }, adios = () => di({ bye: 1 });
    const t = {
      topic, unida: false, jr: null, listo: null,
      une() { const r = manda(topic, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { enabled: false, key: '' }, postgres_changes: [], private: false } }, String(ref + 1)); if (!r) return; t.jr = r; pend.set(r, ok => { if (fuera) return; t.unida = ok; if (ok) { pidio = 0; pide(); t.listo?.(true); } else setTimeout(() => !fuera && !t.unida && t.une(), 1500); }); },
      oye(x) {
        if (fuera || !x || typeof x !== 'object' || typeof x.id !== 'string' || !/^[0-9a-f]{16}$/.test(x.id) || x.id === id) return;
        if (x.bye) { if (P.delete(x.id)) cambia(); return; }
        let p = P.get(x.id); const n = Date.now(), todo = x.p && typeof x.p === 'object' ? x.p : null, d = x.d && typeof x.d === 'object' ? x.d : null;
        if (!p) { if (P.size >= TOPE + 2) return; P.set(x.id, p = { peer: x.id, isMe: false, sameTab: false, kind: 'viewer', presence: {}, updatedAt: n }); if (!todo) setTimeout(pide, Math.random() * 400); }
        p.visto = n; if (todo) { p.presence = todo; p.updatedAt = n; } else if (d) { const q = { ...p.presence }; for (const k in d) if (d[k] === null) delete q[k]; else q[k] = d[k]; p.presence = q; if (d.p) p.updatedAt = n; }
        if (x.hola) setTimeout(() => di({ p: yo }), Math.random() * 250); cambia();
      },
      peers,
      async presence(o) { for (const k in o) { if (o[k] === null) delete yo[k]; else yo = { ...yo, [k]: o[k] }; sucio[k] = o[k]; } if (!reloj) reloj = setTimeout(envia, Math.max(0, pausa(P.size + 1) - (Date.now() - ult))); },
      onPeers(f) { L.add(f); cambia(); return () => L.delete(f); },
      async leave() { if (fuera) return; di({ bye: 1 }); if (t.unida) manda(topic, 'phx_leave', {}, t.jr); fuera = true; t.unida = false; clearTimeout(reloj); clearInterval(senal); document.removeEventListener('visibilitychange', vuelve); removeEventListener('pagehide', adios); L.clear(); P.clear(); if (T === t) T = null; }
    };
    T = t; const ok = await new Promise(q => { const f = setTimeout(() => q(false), 8000); t.listo = v => { clearTimeout(f); q(v); }; t.une(); }); t.listo = null;
    if (!ok) { await t.leave(); throw { code: 'sin_conexion' }; }
    // se espera a que contesten los que ya estaban para saber si cabe
    await new Promise(q => setTimeout(q, 900)); if (P.size >= TOPE) { await t.leave(); throw { code: 'limit_reached' }; }
    senal = setInterval(() => { limpia(); if (Date.now() - ult > SENAL - 500) { ult = Date.now(); di({ d: {} }); } }, SENAL); document.addEventListener('visibilitychange', vuelve); addEventListener('pagehide', adios); return t;
  }
  conecta(); return { connected: () => viva, onConnection(f) { oyen.add(f); if (viva) setTimeout(() => f(true), 0); return () => oyen.delete(f); }, join, cierra() { oyen.clear(); clearTimeout(espera); clearInterval(latido); const s = ws; ws = null; viva = false; s?.close(); } };
}
