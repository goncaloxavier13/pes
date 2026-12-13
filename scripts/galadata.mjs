// Pês — marca a data da próxima Gala (a pedido do criador). Mantém as Galas anteriores.
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore(); const d = (process.env.DATA || "").trim(); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { console.log("Data inválida."); process.exit(0); }
for (const g of (await db.collection("groups").get()).docs) { const gl = g.data().galas || []; if (!gl.length || gl.includes(d)) continue;
  const keep = gl.filter(x => x < d); await g.ref.update({ galas: [...new Set([...keep, d])].sort() }); console.log("Gala marcada. Galas:", keep.length + 1); }
