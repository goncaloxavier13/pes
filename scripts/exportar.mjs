// Pês — exporta (cifrado) só o necessário para testar o resumo do ano localmente. Nada legível no registo público.
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import crypto from "node:crypto";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore(); const all = async c => Object.fromEntries((await db.collection(c).get()).docs.map(d => [d.id, d.data()]));
const conv = o => JSON.parse(JSON.stringify(o, (k, v) => v && typeof v === "object" && typeof v.toMillis === "function" ? v.toMillis() : v));
const [groups, awards, rankings, votes, events, people, chats] = await Promise.all(["groups", "awards", "rankings", "votes", "events", "people", "chats"].map(all));
const ownerKey = (await db.doc("config/app").get()).data()?.ownerKey; const or = (await db.doc("reads/" + ownerKey).get()).data() || {};
const ppl = Object.fromEntries(Object.entries(people).map(([k, p]) => [k, { name: p.name || null }]));
const ch = Object.fromEntries(Object.entries(chats).filter(([, c]) => c.type === "cantinho").map(([k, c]) => [k, { type: c.type, groupId: c.groupId, host: c.host, createdAt: c.createdAt, endsAt: c.endsAt, closed: !!c.closed, name: c.name }]));
const payload = conv({ groups, awards, rankings, votes, events, people: ppl, chats: ch, ownerKey, galaManual: or.galaManual || null });
const key = crypto.randomBytes(32), iv = crypto.randomBytes(12); const c = crypto.createCipheriv("aes-256-gcm", key, iv);
const data = Buffer.concat([c.update(JSON.stringify(payload)), c.final()]);
const ek = crypto.publicEncrypt({ key: Buffer.from(process.env.PUBKEY, "base64").toString(), oaepHash: "sha256" }, key);
const all64 = [ek, iv, c.getAuthTag(), data].map(b => b.toString("base64")).join("."); for (let i = 0; i < all64.length; i += 3000) console.log("P" + String(i / 3000).padStart(4, "0") + ":" + all64.slice(i, i + 3000)); console.log("FIM");
