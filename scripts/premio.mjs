// Pês — muda o emoji de um prémio (pelo nome do prémio). Uso pontual, a pedido do criador.
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore(); const label = (process.env.LABEL || "").trim().toLowerCase(); const emoji = (process.env.EMOJI || "").trim();
if (!label || !emoji) { console.log("Falta LABEL ou EMOJI."); process.exit(0); }
const docs = (await db.collection("awards").get()).docs.filter(d => String(d.data().label || "").trim().toLowerCase() === label);
for (const d of docs) await d.ref.update({ emoji });
console.log(`Prémios atualizados: ${docs.length}.`);
