// Pês — publica a Gala com os vencedores escolhidos pelo criador (a pedido dele). Só contagens no registo.
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore(); const d = process.env.GALA || "2026-12-12";
const ownerKey = (await db.doc("config/app").get()).data()?.ownerKey; const man = (await db.doc("reads/" + ownerKey).get()).data()?.galaManual?.[d];
if (!man?.awards) { console.log("Sem vencedores guardados: nada publicado."); process.exit(1); }
const g = (await db.collection("groups").get()).docs.find(x => (x.data().galas || []).includes(d)); if (!g) { console.log("Grupo não encontrado."); process.exit(1); }
if (g.data().galaStarted?.[d]) { console.log("A Gala já estava publicada."); process.exit(0); }
const res = { manual: true, awards: Object.fromEntries(Object.entries(man.awards).map(([k, x]) => [k, { w: x.w, c: {}, tie: false }])), order: man.order || [], n: 0, at: Date.now() };
await g.ref.update({ ["galaRes." + d]: res, ["galaStarted." + d]: Date.now(), ["galaVote." + d + ".closedAt"]: Date.now() });
console.log(`Gala publicada: ${Object.keys(res.awards).length} prémios.`);
