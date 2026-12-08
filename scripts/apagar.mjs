// Pês — apaga uma mensagem de um cantinho, a pedido do dono do cantinho. Não imprime textos nem nomes.
// HASHES: sha256 (hex) de palavras normalizadas (minúsculas, sem acentos) que a mensagem tem de conter TODAS.
// HOST_OWNER=1: só procura nos cantinhos do criador da app. APAGAR=1: apaga (senão só conta).
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { createHash } from "crypto";
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
const want = (process.env.HASHES || "").split(",").map(s => s.trim()).filter(Boolean); if (!want.length) { console.log("Sem HASHES."); process.exit(0); }
const go = process.env.APAGAR === "1"; const owner = (await db.doc("config/app").get()).data()?.ownerKey;
const norm = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter(Boolean);
const h = w => createHash("sha256").update(w).digest("hex");
const chats = (await db.collection("chats").where("type", "==", "cantinho").get()).docs.filter(d => !owner || d.data().host === owner);
let found = 0;
for (const c of chats) { const ms = await db.collection(`chats/${c.id}/msgs`).get();
  for (const m of ms.docs) { const words = new Set(norm(m.data().text).map(h)); if (!want.every(x => words.has(x))) continue; found++;
    if (go) { await m.ref.delete(); const cd = c.data(); if (cd.lastText && want.every(x => new Set(norm(cd.lastText).map(h)).has(x))) await c.ref.update({ lastText: "" }); } } }
console.log(`Mensagens encontradas: ${found}. ${go ? "Apagadas." : "Nada apagado (só contagem)."}`);
