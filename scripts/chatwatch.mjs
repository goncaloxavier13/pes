// Pês — vigia do chat: verifica as conversas a cada minuto e envia as notificações de mensagens novas quase na hora.
// Corre no GitHub Actions em blocos de ~50 minutos, uns atrás dos outros. Quando o Cantinho mexe, corre também o Anfitrião.
// Gasta poucas leituras: com o chat parado, faz só 1 consulta por minuto.
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import webpush from "web-push";
import { spawnSync } from "node:child_process";

const SA = process.env.FIREBASE_SERVICE_ACCOUNT, VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY, VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY;
if (!SA || !VAPID_PRIVATE) { console.log("Faltam os segredos."); process.exit(0); }
initializeApp({ credential: cert(JSON.parse(SA)) });
const db = getFirestore();
webpush.setVapidDetails("mailto:goncaloxavier13@gmail.com", VAPID_PUBLIC, VAPID_PRIVATE);

const MINUTES = +(process.env.MINUTES || 50), TICK = +(process.env.TICK_SECONDS || 60) * 1000;
const end = Date.now() + MINUTES * 60e3;
const stRef = db.doc("system/chatwatch");
let cursor = (await stRef.get()).data()?.cursor || Date.now() - 15 * 60e3;
let sent = 0, ticks = 0;
const ownerKey = (await db.doc("config/app").get()).data()?.ownerKey || null;
const authorOf = async m => m.as === "claude" && ownerKey && m.from === ownerKey ? "Cláudio" : await nameOf(m.from);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const peopleCache = {};
const nameOf = async k => peopleCache[k] ??= ((await db.doc("people/" + k).get()).data()?.name || "Alguém");
const first = s => s.split(" ")[0];

async function send(key, rd, payload) {
  const push = rd?.push; if (!push || push.prefs?.messages === false) return;
  for (const [h, sub] of Object.entries(push.subs || {})) {
    try { await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify(payload), { TTL: 86400 }); sent++; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await db.doc("reads/" + key).update({ [`push.subs.${h}`]: FieldValue.delete() }).catch(() => {}); else console.warn("push falhou", e.statusCode || e.message); }
  }
}

// momentos marcados (Lisboa): cantinho (20:00), Preferias Flash (20:30 e 21:30) e prazos do Tribunal (10:00, 15:00, 17:00, 20:00, 21:00).
// Nesses minutos corre o cantinho.mjs logo, sem esperar pelo agendamento de 5 em 5 minutos.
const lxHM = () => new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Lisbon", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()).replace("24:", "00:");
// Tribunal (e Preferias/Adivinha): quando alguém mexe no que é do tribunal no seu reads/{key} (acusar, levar a julgamento,
// veredicto, reação, recurso, pena cumprida), corre o cantinho.mjs no minuto seguinte. Só lê os documentos que mudam.
const tribSig = {}; let tribDirty = false, tribReady = false;
const RD = {};
const unsubReads = db.collection("reads").onSnapshot(snap => { for (const d of snap.docs) { const x = d.data() || {}; RD[d.id] = x; const sig = JSON.stringify([x.trib || null, x.ideas || null, x.ideaVotes || null, x.ideaSign || null, x.ideaDone || null, x.galaVote || null, Object.fromEntries(Object.entries(x.ideasInbox || {}).map(([k, v]) => [k, v?.st || null]))]); // tribunal + 💡 ideias a votos
  if (tribReady && tribSig[d.id] !== sig) tribDirty = true; tribSig[d.id] = sig; } tribReady = true; }, e => console.warn("vigia do tribunal:", e.message));
let cantPending = false, lastCantRun = 0;
// ⚡ Impêstor e Pê de Escolha: cada fase tem um prazo (dl). Quando um prazo (ou o lembrete 3 h antes) passa, corre o cantinho.mjs.
let dues = []; const doneDue = new Set(); const GD = {}; const readySent = new Set();
// ⚡ Só corre o cantinho.mjs quando uma fase de um jogo fica completa (todos responderam) — não a cada resposta, para poupar leituras.
const gamesReady = () => { const out = [];
  for (const [gid, g] of Object.entries(GD)) { const mem = g.members || [];
    for (const sl of ["cur", "cur2"]) { const c = g.imp?.[sl]; if (!c || !["c1", "v1", "c2", "v2"].includes(c.phase)) continue; const w = c.w;
      const role = k => RD[k]?.imp?.w === w ? RD[k].imp : RD[k]?.imps?.[w]; const act = (c.players || []).filter(k => !(c.out || []).includes(k));
      const has = k => { const r = RD[k] || {}; if (c.phase === "c1" || c.phase === "c2") return !!String(r.impClue?.[w]?.[c.phase] || "").trim();
        const n = c.phase === "v1" ? 1 : 2; if (role(k)?.imp) { const x = r.impGuess?.[w]; return !!(typeof x === "string" ? (n === 1 && x) : x?.["g" + n]); } return !!r.impVote?.[w]?.["v" + n]; };
      if (act.length && act.every(has)) out.push(`imp:${gid}:${w}:${c.phase}`); }
    for (const c of Object.values(g.esc?.curs || {})) { if (!c || !["pick", "vote"].includes(c.phase)) continue;
      const caps = mem.filter(k => RD[k]?.esc?.id === c.id || RD[k]?.escs?.[c.id]);
      if (c.phase === "pick" && caps.length === 2 && caps.every(k => RD[k]?.escTeam?.[c.id])) out.push(`esc:${gid}:${c.id}:pick`);
      if (c.phase === "vote" && caps.length === 2) { const vs = mem.filter(k => !caps.includes(k)); if (vs.every(k => ["A", "B"].includes(RD[k]?.escVote?.[c.id]))) out.push(`esc:${gid}:${c.id}:vote`); } } }
  return out; };
const unsubGroups = db.collection("groups").onSnapshot(snap => { const ds = []; for (const d of snap.docs) { const g = d.data() || {}; GD[d.id] = g;
  for (const c of [g.imp?.cur, g.imp?.cur2, ...Object.values(g.esc?.curs || {})]) if (c?.dl && c.phase !== "final") ds.push(c.dl, c.dl - 3 * 3600e3); } dues = ds; }, e => console.warn("vigia dos prazos:", e.message));
const MARKS = ["10:00", "15:00", "17:00", "20:00", "20:30", "21:00", "21:30"]; let lastMark = null;
while (Date.now() < end) {
  ticks++;
  for (const t of dues) if (Date.now() >= t + 5e3 && Date.now() - t < 30 * 60e3 && !doneDue.has(t)) { doneDue.add(t); cantPending = true; }
  for (const r of gamesReady()) if (!readySent.has(r)) { readySent.add(r); cantPending = true; }
  // o cantinho.mjs lê muita coisa: no máximo uma vez a cada 2 minutos (os pedidos acumulam-se e correm juntos)
  if ((tribDirty || cantPending) && Date.now() - lastCantRun >= 120e3) { tribDirty = false; cantPending = false; lastCantRun = Date.now(); const r = spawnSync("node", ["scripts/cantinho.mjs"], { stdio: "inherit", env: process.env }); if (r.status) console.log("cantinho terminou com", r.status); }
  { const hm = lxHM(); const mk = MARKS.find(m => hm >= m && hm < m.slice(0, 3) + String(+m.slice(3) + 3).padStart(2, "0"));
    if (mk && lastMark !== mk + new Date().toDateString()) { lastMark = mk + new Date().toDateString(); lastCantRun = Date.now(); const r = spawnSync("node", ["scripts/cantinho.mjs"], { stdio: "inherit", env: process.env }); if (r.status) console.log("cantinho terminou com", r.status); } }
  try {
    const changed = (await db.collection("chats").where("lastAt", ">", cursor).get()).docs;
    if (changed.length) {
      const since = cursor; cursor = Math.max(cursor, ...changed.map(d => d.data().lastAt || 0));
      let cantinho = false;
      for (const c of changed) {
        const chat = c.data();
        if (chat.type === "cantinho") { cantinho = true; continue; }
        const msgs = (await db.collection(`chats/${c.id}/msgs`).where("at", ">", since).get()).docs.map(m => m.data()).sort((a, b) => a.at - b.at);
        if (!msgs.length) continue;
        const groupName = chat.type === "direct" ? null : (chat.name || (await db.doc("groups/" + chat.groupId).get()).data()?.name || "Grupo");
        for (const k of chat.members || []) {
          const rd = (await db.doc("reads/" + k).get()).data();
          const mine = msgs.filter(m => m.from !== k && m.at > (rd?.chats?.[c.id] || 0)); if (!mine.length) continue;
          const last = mine[mine.length - 1]; const who = first(await authorOf(last));
          await send(k, rd, { title: groupName || await authorOf(last),
            body: (mine.length === 1 ? `${groupName ? who + ": " : ""}${last.text}` : `${mine.length} mensagens novas · ${who}: ${last.text}`).slice(0, 180),
            tag: "chat-" + c.id, url: `./?g=${chat.groupId}&t=gap&c=${c.id}` });
        }
      }
      await stRef.set({ cursor, at: Date.now() }, { merge: true });
      if (cantinho) cantPending = true;
    }
    if (ticks % 5 === 1) await stRef.set({ alive: Date.now(), cursor }, { merge: true }); // sinal de vida para o notify.mjs
  } catch (e) { console.warn("erro no ciclo:", e.message); }
  await sleep(TICK);
}
unsubReads(); console.log(`Feito: ${ticks} verificações, ${sent} notificações enviadas.`);
process.exit(0);
