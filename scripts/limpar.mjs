// Pês — apaga os prémios de grupos que já não existem (restos da fase de teste). Imprime só contagens.
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
const gids = new Set((await db.collection("groups").get()).docs.map(d => d.id));
const orf = (await db.collection("awards").get()).docs.filter(d => !gids.has(d.data().groupId));
console.log(`Prémios de grupos que não existem: ${orf.length}.`);
if (orf.length > 4) { console.log("Mais do que os 4 esperados: não apago nada."); process.exit(1); }
for (const d of orf) await d.ref.delete();
console.log(`Apagados: ${orf.length}. Prémios que ficam: ${(await db.collection("awards").get()).size}.`);
