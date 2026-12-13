// Pês — inventário só de leitura (contagens, sem nomes nem textos) para identificar dados da fase de teste.
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore(); const out = {};
const ms = v => v?.toMillis ? v.toMillis() : (typeof v === "number" ? v : null); const day = t => t ? new Date(t).toISOString().slice(0, 10) : null;
const cols = await db.listCollections();
for (const c of cols) { const docs = (await c.get()).docs; const ts = docs.map(d => ms(d.data().createdAt)).filter(Boolean).sort((a, b) => a - b);
  out[c.id] = { docs: docs.length, criado_mais_antigo: day(ts[0]), criado_mais_recente: day(ts[ts.length - 1]) }; }
const groups = (await db.collection("groups").get()).docs; const people = Object.fromEntries((await db.collection("people").get()).docs.map(d => [d.id, d.data()]));
out.grupos = groups.map(g => { const x = g.data(); const joins = (x.members || []).map(k => ms(people[k]?.createdAt) || ms(people[k]?.joinedAt)).filter(Boolean).sort((a, b) => a - b);
  return { id: g.id, membros: (x.members || []).length, criado: day(ms(x.createdAt)), inicio_epoca: x.seasonStart || null, entradas_membros: joins.map(day) }; });
const ev = (await db.collection("events").get()).docs.map(d => d.data()); out.eventos_por_grupo = {};
for (const e of ev) { const k = e.groupId || "?"; const o = out.eventos_por_grupo[k] = out.eventos_por_grupo[k] || { n: 0, datas: [] }; o.n++; o.datas.push(e.date || null); }
for (const o of Object.values(out.eventos_por_grupo)) { o.datas.sort(); o.mais_antigo = o.datas[0]; o.mais_recente = o.datas[o.datas.length - 1]; delete o.datas; }
const aw = (await db.collection("awards").get()).docs.map(d => d.data()); out.premios_por_grupo = {}; aw.forEach(a => { out.premios_por_grupo[a.groupId || "?"] = (out.premios_por_grupo[a.groupId || "?"] || 0) + 1; });
const ch = (await db.collection("chats").get()).docs.map(d => d.data()); out.chats_por_grupo_tipo = {}; ch.forEach(c => { const k = (c.groupId || "?") + ":" + (c.type || "chat"); out.chats_por_grupo_tipo[k] = (out.chats_por_grupo_tipo[k] || 0) + 1; });
const peopleIds = Object.keys(people); const inGroup = new Set(groups.flatMap(g => g.data().members || [])); out.pessoas_sem_grupo = peopleIds.filter(k => !inGroup.has(k)).length;
const rk = (await db.collection("rankings").get()).docs; const wk = {}; rk.forEach(d => Object.keys(d.data().weeks || {}).forEach(w => { wk[w] = (wk[w] || 0) + 1; })); const wks = Object.keys(wk).sort(); out.rankings_semanas = { primeira: wks[0], ultima: wks[wks.length - 1], n: wks.length, primeiras: wks.slice(0, 6).map(w => w + ":" + wk[w]) };
const gids = new Set(groups.map(g => g.id)); const awIds = new Set((await db.collection("awards").get()).docs.filter(d => gids.has(d.data().groupId)).map(d => d.id));
let rkOrf = 0; rk.forEach(d => Object.values(d.data().weeks || {}).forEach(w => Object.keys(w || {}).forEach(g => { if (!gids.has(g)) rkOrf++; })));
let vOrf = 0, vOrfW = new Set(); (await db.collection("votes").get()).docs.forEach(d => Object.entries(d.data().weeks || {}).forEach(([w, v]) => Object.keys(v || {}).forEach(k => { if (!k.startsWith("q:") && !k.startsWith("pf:") && !awIds.has(k)) { vOrf++; vOrfW.add(w); } })));
out.orfaos = { rankings_de_grupos_que_nao_existem: rkOrf, votos_em_premios_que_nao_existem: vOrf, semanas_desses_votos: [...vOrfW].sort(), eventos_de_grupos_que_nao_existem: ev.filter(e => !gids.has(e.groupId)).length, chats_de_grupos_que_nao_existem: ch.filter(c => c.groupId && !gids.has(c.groupId)).length };
console.log(JSON.stringify(out, null, 1));
