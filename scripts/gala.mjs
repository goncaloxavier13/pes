// Pês — abre a votação final da Gala (a pedido do criador). Imprime só contagens.
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore(); const d = process.env.GALA || "2026-12-12";
const gs = (await db.collection("groups").get()).docs.filter(x => (x.data().galas || []).includes(d) || x.data().gala === d);
for (const g of gs) { const v = g.data().galaVote?.[d]; if (v?.open && !v?.closedAt) { console.log("Já estava aberta."); continue; } await g.ref.update({ ["galaVote." + d]: { open: true, openedAt: Date.now(), closedAt: null } }); console.log("Votação final aberta."); }
console.log("Grupos:", gs.length);
