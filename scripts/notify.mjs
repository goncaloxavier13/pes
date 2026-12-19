// Pês — envia notificações push. Corre no GitHub Actions a cada ~10 minutos.
// Segredos necessários: FIREBASE_SERVICE_ACCOUNT (JSON da conta de serviço) e VAPID_PRIVATE_KEY.
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue, FieldPath } from "firebase-admin/firestore";
import webpush from "web-push";
const SEASON_START_W = { "2026-12-12": "2026-W50" }; // a votação da semana da Gala 2026 já conta para a época 2027

const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY;
const SA = process.env.FIREBASE_SERVICE_ACCOUNT, VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY;
if (!SA || !VAPID_PRIVATE) { console.log("Faltam os segredos FIREBASE_SERVICE_ACCOUNT / VAPID_PRIVATE_KEY — nada a fazer."); process.exit(0); }

initializeApp({ credential: cert(JSON.parse(SA)) });
const db = getFirestore();
webpush.setVapidDetails("mailto:goncaloxavier13@gmail.com", VAPID_PUBLIC, VAPID_PRIVATE);

// ── time (Portugal) ──
const ymd = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const hourLx = () => +new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Lisbon", hour: "2-digit", hour12: false }).format(new Date());
const weekdayLx = () => new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Lisbon", weekday: "short" }).format(new Date());
function weekOf(s) { const [y, m, d] = s.split("-").map(Number); const dt = new Date(Date.UTC(y, m - 1, d)); const day = (dt.getUTCDay() + 6) % 7; dt.setUTCDate(dt.getUTCDate() - day + 3);
  const fy = dt.getUTCFullYear(); const jan4 = new Date(Date.UTC(fy, 0, 4)); const w = 1 + Math.round(((dt - jan4) / 864e5 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7); return `${fy}-W${String(w).padStart(2, "0")}`; }
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const fmtDay = s => { const [, m, d] = s.split("-").map(Number); return `${d} ${MONTHS[m - 1]}`; };

// ── weekly questions (copied from the app: same list and same order) ──
const QUESTIONS=["Quem é o mais provável de se esquecer do próprio aniversário?", "Bateste com o carro: a quem ligas primeiro?", "Tens um cão e vais de férias: a quem o deixas?", "Quem é o mais provável de ficar famoso?", "Quem sobreviveria mais tempo numa ilha deserta?", "Ficaste fechado fora de casa às 3h: a quem ligas?", "Quem é o mais provável de chegar atrasado ao próprio casamento?", "A quem confiarias o PIN do teu cartão?", "Quem é o mais provável de ganhar o Euromilhões e perder o bilhete?", "Precisas de um álibi: quem escolhes?", "Quem é o mais provável de adormecer num concerto?", "Quem levarias para uma entrevista de emprego como teu advogado?", "Quem é o mais provável de se perder com o GPS ligado?", "A quem pedias conselhos amorosos?", "Quem é o mais provável de abrir um restaurante?", "Vais mudar de casa: quem ajuda de certeza?", "Quem é o mais provável de chorar num filme da Disney?", "A quem deixavas as chaves de casa durante um mês?", "Quem é o mais provável de ser presidente da Junta?", "Quem é o mais provável de desaparecer de uma festa sem dizer nada?", "Precisas de 500€ emprestados hoje: a quem pedes?", "Quem é o mais provável de fazer uma tatuagem de que se arrepende?", "Quem escolhias para fazer equipa num quiz?", "Quem é o mais provável de se meter numa discussão com um árbitro?", "Quem cozinha o melhor jantar do grupo?", "Quem é o mais provável de ir viver para o estrangeiro?", "Ficaste sem bateria numa cidade desconhecida: quem queres ao teu lado?", "Quem é o mais provável de comer a última fatia sem perguntar?", "A quem contarias um segredo que não podes contar a ninguém?", "Quem é o mais provável de ser preso por algo ridículo?", "Quem levarias para uma viagem de mochila às costas?", "Quem é o mais provável de se casar primeiro?", "Quem é o mais provável de esquecer onde estacionou?", "Quem deveria ser o padrinho do teu casamento?", "Quem é o mais provável de entrar num reality show?", "Estás doente em casa: quem te leva canja?", "Quem é o mais provável de ganhar uma discussão sem ter razão?", "Quem escolhias para conduzir numa fuga?", "Quem é o mais provável de responder a uma mensagem só 3 dias depois?", "Quem é o mais provável de ter um segundo emprego secreto?", "A quem confiavas a escolha do restaurante para o jantar de Natal?", "Quem é o mais provável de cantar no karaoke sem ser preciso pedir?", "Quem é o mais provável de adotar 5 gatos?", "Quem levavas para um apocalipse zombie?", "Quem é o mais provável de mandar mensagem para a pessoa errada?", "Precisas de alguém que fale com o senhorio por ti: quem?", "Quem é o mais provável de começar uma dieta e desistir no mesmo dia?", "Quem é o mais provável de se tornar milionário?", "Quem é o melhor a contar histórias à mesa?", "A quem pedias para escolher a tua roupa para um casamento?", "Quem é o mais provável de ser o último a sair da festa?", "Quem é o mais provável de fazer uma maratona?", "Ficaste preso num elevador durante 3 horas: com quem queres estar?", "Quem é o mais provável de se esquecer de um jantar marcado?", "Quem tem o pior sentido de orientação?", "Quem é o mais provável de abrir um podcast?", "Quem escolhias para negociar a compra do teu carro?", "Quem é o mais provável de dizer 'só mais uma' e ficar até às 6h?", "A quem pedias ajuda para montar um móvel do IKEA?", "Quem é o mais provável de ter uma conta secreta no TikTok?", "Quem é o mais provável de ser apanhado a dormir no trabalho?", "Quem levavas para ver um jogo decisivo do teu clube?", "Quem é o mais provável de mudar de clube de futebol?", "Quem tem o melhor gosto musical?", "Quem é o mais provável de fazer uma surpresa que corre mal?", "Precisas de um discurso emocionante: quem o escreve?", "Quem é o mais provável de se esquecer do nome de alguém a meio da conversa?", "Quem é o mais provável de ganhar um concurso de dança?", "A quem ligavas para ir buscar-te ao aeroporto às 5h?", "Quem é o mais provável de ser influencer?", "Quem é o mais provável de fazer as compras de Natal no dia 24?", "Quem é o mais provável de perder o telemóvel numa noite de copos?", "Quem escolhias como colega de casa?", "Quem é o mais provável de chorar no jantar de Natal?", "Quem é o mais provável de mentir sobre a idade?", "Quem tem a gargalhada mais contagiante?", "Quem é o mais provável de ser expulso de um bar?", "A quem confiavas a organização da tua despedida de solteiro?", "Quem é o mais provável de ficar com a conta toda do jantar por engano?", "Quem é o mais provável de saber os mexericos antes de toda a gente?", "Quem levavas a um casino com 100€?", "Quem é o mais provável de ter um plano para tudo?", "Quem é o mais provável de fazer amizade com um desconhecido no comboio?", "A quem pedias para tomar conta de uma planta durante um ano?", "Quem é o mais provável de ganhar um prémio Nobel?", "Quem é o mais provável de esquecer-se do aniversário da namorada?", "Quem é o mais provável de aparecer de fato de treino num casamento?", "Quem escolhias para fazer contigo o Caminho de Santiago?", "Quem é o mais provável de comprar algo inútil na Internet às 3h?", "Quem é o mais provável de se atirar à piscina vestido?", "Precisas de alguém para te defender numa discussão: quem chamas?", "Quem é o mais provável de ser o primeiro a ter filhos?", "Quem é o mais provável de ter um blogue de culinária?", "Quem dá os melhores abraços?", "Quem é o mais provável de esquecer-se da carteira no jantar?", "A quem pedias para escolher o teu próximo carro?", "Quem é o mais provável de fazer bungee jumping?", "Quem é o mais provável de ser o primeiro a desistir numa caminhada?", "Quem é o mais provável de escrever um livro?", "Quem levavas para um fim de semana em Paris?", "Quem é o mais provável de ainda estar a dormir ao meio-dia de sábado?", "Quem é o mais provável de te ligar só para conversar?", "Quem seria o melhor professor?", "Quem é o mais provável de fazer uma tatuagem com o nome do grupo?", "Tens um problema às 4h da manhã: quem atende o telefone?", "Quem é o mais provável de ganhar um jogo de póquer a fazer bluff?", "Quem é o mais provável de se candidatar a um programa de culinária?", "Quem é o mais provável de ser o mais velho a jogar futebol de 5?", "Quem é o mais provável de organizar a próxima viagem do grupo?", "Quem é o mais provável de inventar uma desculpa genial para faltar?", "A quem deixavas escolher o filme de sexta à noite?", "Quem é o mais provável de se esquecer de que tem um jantar marcado e aparecer de pijama?", "Quem é o mais provável de adormecer no sofá às 22h num sábado?", "Quem é o mais provável de ganhar um concurso de comer cachorros-quentes?", "Quem é o mais provável de mandar um áudio de 7 minutos?", "Quem é o mais provável de ficar amigo do empregado de mesa?", "Quem é o mais provável de pedir sempre o mesmo prato?", "Quem é o mais provável de se perder num centro comercial?", "Quem é o mais provável de mudar de penteado e ninguém reparar?", "Quem é o mais provável de ter 4000 emails por ler?", "Quem é o mais provável de chegar cedo a tudo?", "Quem é o mais provável de se rir num funeral?", "Quem é o mais provável de comprar um carro só pela cor?", "Quem é o mais provável de ir a um festival e não ver nenhum concerto?", "Quem é o mais provável de fazer uma folha de Excel para dividir a conta?", "Quem é o mais provável de ter uma playlist para cada estado de espírito?", "Quem é o mais provável de pedir desculpa a uma porta depois de chocar com ela?", "Quem é o mais provável de ser reconhecido na rua por algo vergonhoso?", "Quem é o mais provável de ganhar uma aposta impossível?", "Quem é o mais provável de ficar viciado numa série coreana?", "Quem é o mais provável de começar um negócio de criptomoedas?", "Quem é o mais provável de esquecer-se do passaporte no dia da viagem?", "Quem é o mais provável de fazer uma dança no meio da rua sem vergonha?", "Quem é o mais provável de ser o DJ da festa sem ninguém pedir?", "Quem é o mais provável de ficar com a roupa de outra pessoa depois de uma viagem?", "Quem é o mais provável de ter um alarme às 6h e desligá-lo cinco vezes?", "Quem é o mais provável de criar um grupo de WhatsApp novo para cada coisa?", "Quem é o mais provável de falar com os animais como se fossem pessoas?", "Quem é o mais provável de ser o primeiro a ir para a pista de dança?", "Quem é o mais provável de se inscrever num ginásio e nunca ir?", "Quem é o mais provável de ter uma teoria da conspiração favorita?", "Quem é o mais provável de se esquecer de pagar a parte dele no jantar?", "Quem é o mais provável de dormir em qualquer sítio, até de pé?", "Quem é o mais provável de fazer um discurso sem ninguém pedir?", "Quem é o mais provável de conhecer alguém famoso por acaso?", "Quem é o mais provável de levar comida de casa para um restaurante?", "Quem é o mais provável de pedir o livro de reclamações?", "Quem é o mais provável de ficar a falar ao telefone duas horas seguidas?", "Quem é o mais provável de gastar o ordenado todo num fim de semana?", "Quem é o mais provável de saber o horóscopo de toda a gente?", "Quem é o mais provável de se esquecer de que já contou a mesma história?", "Quem é o mais provável de ficar preso numa casa de banho?", "Quem é o mais provável de ir às compras e voltar sem o que foi buscar?", "Quem é o mais provável de ser o padrinho de todos os filhos do grupo?", "Quem é o mais provável de fazer uma viagem de carro sem planear nada?", "Quem é o mais provável de ter uma alcunha que ninguém sabe de onde veio?", "Quem é o mais provável de ser apanhado pelo radar?", "Quem é o mais provável de comprar bilhetes para o concerto errado?", "Quem é o mais provável de perder um voo por estar no duty-free?", "Quem é o mais provável de fazer uma tatuagem num impulso de férias?", "Quem é o mais provável de convencer o grupo a fazer uma asneira?", "Quem é o mais provável de se tornar vegetariano de um dia para o outro?", "Quem é o mais provável de pedir comida ao domicílio três vezes por semana?", "Quem é o mais provável de nunca ter visto um clássico do cinema?", "Quem é o mais provável de chorar num casamento de um amigo?", "Quem é o mais provável de gritar com a televisão durante um jogo?", "Quem é o mais provável de saber de cor as falas de um filme inteiro?", "Quem é o mais provável de ter uma coleção estranha?", "Quem é o mais provável de ir a um encontro e trazer um amigo?", "Quem é o mais provável de ser o último a saber das notícias do grupo?", "Quem é o mais provável de esquecer-se de que estava a cozinhar?", "Quem é o mais provável de ter mais seguidores do que amigos?", "Quem é o mais provável de voltar com um ex?", "Quem é o mais provável de ser parado na alfândega?", "Quem é o mais provável de se meter numa briga por causa de um lugar de estacionamento?", "Quem é o mais provável de mandar uma mensagem às 4h e apagá-la a seguir?", "Quem é o mais provável de fazer uma surpresa de aniversário perfeita?", "Quem é o mais provável de ficar rico com uma ideia parva?", "Quem é o mais provável de se candidatar a deputado?", "Quem é o mais provável de fugir de uma aranha aos gritos?", "Quem é o mais provável de ser campeão de um jogo de tabuleiro?", "Quem é o mais provável de ler o livro antes de ver o filme?", "Quem é o mais provável de inventar uma palavra e pô-la toda a gente a dizê-la?", "Quem é o mais provável de esquecer-se do nome do próprio chefe?", "Quem é o mais provável de mudar de emprego três vezes num ano?", "Quem é o mais provável de trazer o grupo todo para casa às 5h?", "Quem é o mais provável de fazer uma viagem sozinho à volta do mundo?", "Quem é o mais provável de ser o primeiro a reformar-se?", "Quem é o mais provável de nunca responder no grupo, mas ler tudo?", "Quem é o mais provável de ter o telemóvel sempre com 3% de bateria?", "Quem é o mais provável de esquecer-se do guarda-chuva no dia em que chove?", "Quem é o mais provável de pedir para pôr a música dele no carro?", "Quem é o mais provável de fazer um churrasco para 30 pessoas?", "Quem é o mais provável de ser o primeiro a ficar com cabelos brancos?", "Quem é o mais provável de abrir uma garrafa de champanhe e acertar em alguém?", "Quem é o mais provável de comer algo do chão por causa da regra dos 5 segundos?", "Quem é o mais provável de dar uma gorjeta exagerada?", "Quem é o mais provável de ficar de castigo aos 30 anos?", "Quem é o mais provável de ganhar um jogo de futebol de 5 sozinho?", "Quem é o mais provável de saber o nome de todos os vizinhos?", "Quem é o mais provável de ficar a ver vídeos de gatos até às 3h?", "Quem é o mais provável de esquecer-se do cartão de cidadão em casa?", "Quem é o mais provável de se meter numa aposta e perder o carro?", "Quem é o mais provável de fazer um bolo e queimar a cozinha?", "Quem é o mais provável de ficar viciado num jogo de telemóvel?", "Quem é o mais provável de pedir um prato e depois querer o do vizinho?", "Quem é o mais provável de fazer amigos numa fila de supermercado?", "Quem é o mais provável de ser o melhor pai ou a melhor mãe do grupo?", "Quem é o mais provável de esquecer a prenda no dia da festa?", "Quem é o mais provável de saber falar cinco línguas daqui a dez anos?", "Quem é o mais provável de desmaiar ao ver sangue?", "Quem é o mais provável de convencer um polícia a não o multar?", "Quem é o mais provável de ir ao cinema sozinho?", "Quem é o mais provável de esquecer-se do aniversário da mãe?", "Quem é o mais provável de ter uma tatuagem escondida?", "Quem é o mais provável de pedir para o grupo esperar \"só cinco minutos\" e demorar uma hora?", "Quem é o mais provável de comprar uma casa no campo e criar galinhas?", "Quem é o mais provável de ganhar um concurso de karaoke?", "Quem é o mais provável de se esquecer do próprio número de telemóvel?", "Quem é o mais provável de fazer um vídeo viral sem querer?", "Quem é o mais provável de ser o mais rabugento aos 80 anos?", "Quem é o mais provável de ter uma crise de meia-idade com mota?", "Quem é o mais provável de fazer o Caminho de Santiago descalço?", "Quem é o mais provável de ter um diário secreto?", "Quem é o mais provável de comer pizza com ananás e defender até à morte?", "Quem é o mais provável de dar spoilers sem querer?", "Quem é o mais provável de esquecer-se da senha do Wi-Fi da própria casa?", "Quem é o mais provável de ser o organizador da reunião dos 20 anos de amizade?", "Quem é o mais provável de fazer uma proposta de casamento num estádio?", "Quem é o mais provável de ficar a dormir num banco de jardim depois de uma noitada?", "Quem é o mais provável de ir a um programa de televisão como público?", "Quem é o mais provável de devolver tudo o que compra online?", "Quem é o mais provável de fazer um podcast sobre futebol?", "Quem é o mais provável de pedir ajuda ao ChatGPT para escrever uma mensagem de amor?", "Quem é o mais provável de se enganar no nome da namorada de outro?", "Quem é o mais provável de esquecer-se da chave do carro dentro do carro?", "A quem pedias para escolher o nome do teu primeiro filho?", "A quem ligavas se ganhasses o Euromilhões?", "A quem pedias para te ensinar a cozinhar?", "A quem confiavas o comando da televisão numa final?", "A quem pedias para fazer o teu currículo?", "A quem davas a password do teu Netflix sem pensar duas vezes?", "A quem pedias para te cortar o cabelo numa emergência?", "A quem pedias para escrever o teu discurso de casamento?", "A quem pedias boleia às 4h sem medo de ouvir um sermão?", "A quem pedias para tomar conta dos teus filhos um fim de semana?", "Quem escolhias para te representar num debate na televisão?", "Quem escolhias para fazer equipa num jogo de paintball?", "Quem escolhias para planear a tua festa de anos surpresa?", "Quem escolhias para ir contigo a uma entrevista de emprego difícil?", "Quem escolhias como sócio num negócio?", "Quem escolhias para fazer uma viagem de 10 horas de carro?", "Quem escolhias para dividir uma tenda num festival?", "Quem escolhias para te ajudar a esconder uma prenda de Natal?", "Quem é o melhor a imitar outras pessoas?", "Quem é o melhor a dar conselhos sobre dinheiro?", "Quem é o melhor a escolher vinhos?", "Quem é o melhor a organizar jantares de grupo?", "Quem é o melhor a contar anedotas?", "Quem é o melhor a acalmar uma discussão?", "Quem é o melhor a tirar fotografias?", "Quem é o melhor a fazer amigos novos?", "Quem é o melhor condutor do grupo?", "Quem é o pior a guardar segredos?", "Quem é o pior a escolher filmes?", "Quem é o pior a responder a mensagens?", "Quem tem a melhor memória do grupo?", "Quem tem o melhor estilo a vestir?", "Quem tem a casa mais arrumada?", "Quem tem as histórias mais absurdas para contar?", "Quem se veste melhor para um casamento?", "Quem seria o melhor primeiro-ministro?", "Quem seria o melhor treinador de futebol?", "Quem seria o melhor vilão de um filme?", "Quem seria o melhor apresentador de televisão?", "Quem seria o melhor guia turístico de Lisboa?", "Quem seria o melhor detetive privado?", "Quem seria o primeiro a ser eliminado no Big Brother?", "Quem ganharia o Big Brother?"];
function hashStr2(t){ let h=2166136261; for(const c of t){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; }
const Q_START="2026-W47"; // first week with questions
// Perguntas da semana. Até à semana 48 de 2026: a ordem antiga (111 perguntas, baralhadas por ano), para o histórico não mudar.
// A partir de Q_CUT: uma ordem única por grupo que nunca repete uma pergunta já feita (nem entre anos); novas perguntas entram em blocos no fim.
const Q_CUT="2026-W49", Q_N0=111, Q_OLD=["2026-W47","2026-W48"], Q_CHUNKS=[0,111];
function qShuf(arr,s){ const a=[...arr]; let seed=hashStr2(s); for(let i=a.length-1;i>0;i--){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; const j=seed%(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function qWeekAbs(w){ const y=+w.slice(0,4), n=+w.slice(6); const j4=Date.UTC(y,0,4); const dow=(new Date(j4).getUTCDay()+6)%7; return Math.round((j4-dow*864e5)/(7*864e5))+n-1; }
function qOld(gid,w){ const y=+w.slice(0,4), n=+w.slice(6); const idx=qShuf([...Array(Q_N0).keys()],gid+"|"+y); return [0,1].map(o=>idx[((n-1)*2+o)%Q_N0]); }
const Q_ORD={};
function qOrder(gid){ if(Q_ORD[gid]) return Q_ORD[gid]; const used=new Set(Q_OLD.flatMap(w=>qOld(gid,w))); const ch=[...Q_CHUNKS,QUESTIONS.length]; let out=[];
  for(let c=0;c<ch.length-1;c++){ const part=[]; for(let i=ch[c];i<ch[c+1];i++) if(!used.has(i)) part.push(i); out=out.concat(qShuf(part,gid+"|q2|"+c)); }
  return Q_ORD[gid]=out.concat([...used]); }
function weekQuestions(gid,w){ if(!w||w<Q_START) return [];
  const ids=w<Q_CUT?qOld(gid,w):(()=>{ const o=qOrder(gid), k=qWeekAbs(w)-qWeekAbs(Q_CUT); return [0,1].map(x=>o[(k*2+x)%o.length]); })();
  return ids.map(i=>({id:"q:"+i,text:QUESTIONS[i]})); }

// ── load state ──
const now = Date.now();
const stRef = db.doc("system/notify");
const st = (await stRef.get()).data() || {};
const since = Math.max(st.lastRun || now - 15 * 6e4, now - 6 * 3600e3); // never look back more than 6 h
const all = async c => Object.fromEntries((await db.collection(c).get()).docs.map(d => [d.id, d.data()]));
const [people, groups, reads] = await Promise.all([all("people"), all("groups"), all("reads")]);
const name = k => people[k]?.name || "Alguém";
const first = k => name(k).split(" ")[0];

let sent = 0;
async function send(key, pref, payload) {
  const push = reads[key]?.push; if (!push || push.prefs?.[pref] === false) return;
  for (const [h, sub] of Object.entries(push.subs || {})) {
    try { await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify(payload), { TTL: 86400 }); sent++; }
    catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await db.doc("reads/" + key).update({ [`push.subs.${h}`]: FieldValue.delete() }).catch(() => {});
      else console.warn("push falhou", key, e.statusCode || e.message);
    }
  }
}

// 1) eventos novos
for (const d of (await db.collection("events").where("createdAt", ">", since).get()).docs) {
  const e = d.data(); const g = groups[e.groupId]; if (!g) continue;
  for (const k of Object.keys(e.att || {})) {
    if (k === e.createdBy || e.att[k] === "no") continue;
    await send(k, "events", { title: `Novo evento em ${g.name}`, body: `${first(e.createdBy)} adicionou-te a “${e.title}” · ${fmtDay(e.date)}${e.time ? " às " + e.time : ""}`, tag: "ev-" + d.id, url: `./?g=${e.groupId}&t=events` });
  }
}

// 2) mensagens novas (agrupadas por conversa) — só se o vigia do chat (chatwatch.mjs) não estiver a correr
const cw = (await db.doc("system/chatwatch").get()).data() || {};
const watcherAlive = cw.alive && Date.now() - cw.alive < 12 * 60e3;
if (watcherAlive) console.log("Mensagens: tratadas pelo vigia do chat.");
for (const c of watcherAlive ? [] : (await db.collection("chats").where("lastAt", ">", since).get()).docs) {
  const chat = c.data();
  if (chat.type === "cantinho") continue; // o cantinho tem as suas próprias notificações (scripts/cantinho.mjs)
  const msgs = (await db.collection(`chats/${c.id}/msgs`).where("at", ">", since).get()).docs.map(m => m.data()).sort((a, b) => a.at - b.at);
  if (!msgs.length) continue;
  const title = chat.type === "direct" ? null : (chat.name || groups[chat.groupId]?.name || "Grupo");
  for (const k of chat.members || []) {
    const mine = msgs.filter(m => m.from !== k && m.at > (reads[k]?.chats?.[c.id] || 0)); if (!mine.length) continue;
    const last = mine[mine.length - 1];
    await send(k, "messages", {
      title: title || name(last.from),
      body: (w => mine.length === 1 ? `${title ? w + ": " : ""}${last.text}`.slice(0, 180) : `${mine.length} mensagens novas · ${w}: ${last.text}`.slice(0, 180))(last.as === "claude" ? "Cláudio" : first(last.from)),
      tag: "chat-" + c.id, url: `./?g=${chat.groupId}&t=gap&c=${c.id}`,
    });
  }
}

// 3) lembrete na véspera (a partir das 18h em Portugal)
const tomorrow = (() => { const [y, m, d] = ymd().split("-").map(Number); return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10); })();
if (hourLx() >= 18) {
  for (const d of (await db.collection("events").where("date", "==", tomorrow).get()).docs) {
    const e = d.data(); if (e.reminded) continue;
    for (const k of Object.keys(e.att || {})) {
      if (e.att[k] === "no") continue;
      await send(k, "reminders", { title: `Amanhã: ${e.title}`, body: [e.time && `às ${e.time}`, e.place].filter(Boolean).join(" · ") || "Não te esqueças!", tag: "rem-" + d.id, url: `./?g=${e.groupId}&t=events` });
    }
    await d.ref.update({ reminded: true });
  }
}

// 4) votação de domingo: às 18h lembrete e às 22h última chamada (com FOMO)
const wk = weekOf(ymd());
// a semana de votação fecha ao domingo às 21h: a partir daí, a "semana de votação" já é a seguinte
const wkV = weekOf(ymd(new Date(Date.now() + 3 * 3600e3)));
const FULL_VOTE_FROM = "2026-W47";
const tsMs = x => x == null ? 0 : typeof x === "number" ? x : x.toMillis ? x.toMillis() : +new Date(x);
function wkMonday(w) { const y = +w.slice(0, 4), n = +w.slice(6); const j4 = new Date(Date.UTC(y, 0, 4)); const m = new Date(j4); m.setUTCDate(j4.getUTCDate() - ((j4.getUTCDay() + 6) % 7) + (n - 1) * 7); return m; }
let VR = null; const loadVR = async () => VR || (VR = await Promise.all([all("awards"), all("votes"), all("rankings")]));
function complete([awards, votes, rankings], gid, k, w) { // mesma regra da app
  if (!rankings[k]?.weeks?.[w]?.[gid]) return false; if (w < FULL_VOTE_FROM) return true;
  const v = votes[k]?.weeks?.[w] || {}; const end = wkMonday(w).getTime() + 7 * 864e5 - 3 * 3600e3; // domingo às 21h
  const aw = Object.entries(awards).filter(([, a]) => a.groupId === gid && (!a.createdAt || tsMs(a.createdAt) < end)).map(([id]) => id);
  return [...aw, ...weekQuestions(gid, w).map(q => q.id), ...(w >= "2026-W48" ? ["reg:irrit", "reg:expert", "reg:coro", "reg:mom"] : [])].every(id => v[id]);
}
const stage = weekdayLx() === "Sun" && hourLx() < 21 ? (hourLx() >= 20 ? "22" : hourLx() >= 17 ? "18" : null) : null; // 17h aviso, 20h última chamada
if (stage && st.weekly !== wk + ":" + stage && !(stage === "18" && st.weekly === wk + ":22")) {
  const vr = await loadVR();
  for (const [gid, g] of Object.entries(groups)) {
    if ((g.galas || []).some(d => d < ymd() && weekOf(d) === wk && !(SEASON_START_W[d] && SEASON_START_W[d] <= wk))) continue; // época fechada depois da Gala
    const mem = g.members || []; if (mem.length < 2) continue;
    const done = mem.filter(k => complete(vr, gid, k, wk)); const miss = mem.filter(k => !done.includes(k));
    for (const k of miss) {
      const others = miss.length - 1;
      const p = stage === "18"
        ? { title: `⏳ A votação do ${g.name} fecha hoje às 21h`, body: `Já votaram ${done.length} de ${mem.length}. Se não votares, às 21h ficas sem ranking, sem resumo da semana e sem Cantinho 🔒` }
        : { title: "🚨 Última chamada: falta 1 hora", body: others ? `Só faltas tu e mais ${others}. Às 21h fecha e ficas de fora a semana toda 😬` : `Só faltas TU. O grupo todo já votou… às 21h ficas sozinho de fora 😬` };
      await send(k, "votes", { ...p, tag: "votes-" + wk, url: `./?g=${gid}&t=dash` });
    }
  }
  st.weekly = wk + ":" + stage;
}

// 4a) Registos da semana: quando a semana fecha, os textos passam para uma lista anónima e baralhada no grupo
//     e são apagados dos votos de cada pessoa (fica só "1" = respondeu, para as regras de acesso continuarem a funcionar)
{ const pw0 = weekOf(new Date(wkMonday(wkV).getTime() - 3 * 864e5).toISOString().slice(0, 10));
  const late = pw0 === "2026-W48" && st.regs === pw0 && Date.now() < Date.parse("2026-11-30T03:00:00Z"); // votos de última hora (prolongamento até à meia-noite)
  if (pw0 >= "2026-W48" && (st.regs !== pw0 || late)) {
    const vr = await loadVR(); const votesAll = vr[1]; const RK = { "reg:irrit": "irrit", "reg:coro": "coro", "reg:mom": "mom" };
    for (const [gid, g] of Object.entries(groups)) {
      const prev = late ? (g.regs?.[pw0] || {}) : {}; const lists = { irrit: [...(prev.irrit || [])], coro: [...(prev.coro || [])], mom: [...(prev.mom || [])] }; const touched = [];
      for (const k of g.members || []) { const v = votesAll[k]?.weeks?.[pw0] || {};
        for (const [id, key] of Object.entries(RK)) { const t = v[id]; if (typeof t !== "string" || t === "1") continue; if (t !== "∅" && t.trim()) { const [tx, au] = t.split("\u241F"); if (!tx.trim()) continue; lists[key].push(key === "coro" && au && (g.members || []).includes(au) ? { t: tx.trim().slice(0, 400), a: au } : tx.trim().slice(0, 400)); } touched.push([k, id]); } }
      if (late && !touched.length) continue;
      for (const key in lists) lists[key].sort(() => Math.random() - .5);
      await db.doc("groups/" + gid).update(new FieldPath("regs", pw0), lists);
      for (const [k, id] of touched) await db.doc("votes/" + k).update(new FieldPath("weeks", pw0, id), "1");
      console.log(`${g.name}: registos da semana anonimizados (${touched.length}).`);
    }
    st.regs = pw0;
  } }

// 4b) segunda-feira: quem não completou a votação da semana passada fica a saber que ficou de fora (uma vez por semana)
if (st.locked !== wkV && (wkV !== wk || weekdayLx() !== "Sun")) {
  const vr = await loadVR(); const pw = weekOf(new Date(wkMonday(wkV).getTime() - 3 * 864e5).toISOString().slice(0, 10));
  for (const [gid, g] of Object.entries(groups)) {
    if ((g.galas || []).some(d => weekOf(d) === pw || weekOf(d) === wkV)) continue; // semana da Gala: sem castigos
    const mem = g.members || []; if (mem.length < 2) continue;
    const inside = mem.filter(k => complete(vr, gid, k, pw)); if (!inside.length) continue;
    for (const k of mem.filter(k => !inside.includes(k)))
      await send(k, "votes", { title: "🔒 Esta semana ficaste de fora", body: `${inside.length} ${inside.length === 1 ? "amigo já está" : "amigos já estão"} a ver o ranking, o resumo e o Cantinho do ${g.name}. Tu não 😬 Completa já a votação desta semana e voltas a ver tudo na hora 🔓`, tag: "locked-" + wk, url: `./?g=${gid}&t=dash` });
  }
  st.locked = wkV;
}

const PF={
rotina:[
["Nunca mais beber café","Nunca mais dormir uma sesta"],["Acordar todos os dias às 6h","Só conseguir jantar depois das 23h"],["Viver sem telemóvel um mês","Viver sem televisão nem streaming um ano"],
["Comer sopa ao pequeno-almoço todos os dias","Comer cereais ao jantar todos os dias"],["Fazer a cama todos os dias","Nunca mais ter de lavar a loiça"],["Ter sempre 5 minutos de atraso","Chegar sempre 30 minutos adiantado"],
["Tomar só banhos frios","Só poder tomar banho à noite"],["Ir ao ginásio todos os dias às 7h","Correr 10 km todos os domingos"],["Nunca mais comer pizza","Nunca mais comer hambúrgueres"],
["Trabalhar 4 dias por semana com 10h por dia","5 dias por semana com 8h"],["Ter um despertador que toca uma música que odeias","Acordar sem despertador mas sempre às 5h"],["Viver no centro da cidade num T0","Viver no campo numa casa enorme"],
["Ter o frigorífico sempre cheio","Ter a casa sempre arrumada sem esforço"],["Só poder ouvir uma música para o resto da vida","Só poder ver um filme para o resto da vida"],["Conduzir sempre no trânsito da 2.ª Circular","Andar sempre de autocarro cheio"],
["Ter Wi-Fi lento para sempre","Ter bateria do telemóvel sempre a 10%"],["Nunca mais poder comer fora","Nunca mais poder cozinhar em casa"],["Passar as férias sempre na praia","Passar as férias sempre na neve"],
["Ter um fim de semana de 3 dias com segunda a trabalhar o dobro","Fim de semana normal"],["Dormir só 5 horas e sentir-te bem","Dormir 10 horas e sentir-te sempre cansado"],["Nunca mais usar meias","Nunca mais usar sapatos fechados"],
["Ter um vizinho que toca bateria","Um vizinho que faz obras ao sábado de manhã"],["Ficar sem internet um fim de semana","Ficar sem água quente uma semana"],["Ter de responder a todos os emails no próprio dia","Nunca mais poder enviar áudios"],
["Comer sempre a mesma coisa ao almoço","Nunca repetir um almoço"],["Ir às compras ao sábado à tarde","Ir às compras às 8h de segunda"],["Ter sempre a mochila pesada","Ter sempre os bolsos cheios de coisas"],
["Passar o domingo inteiro no sofá","Passar o domingo inteiro fora de casa"],["Ter de cozinhar para o grupo todo todas as semanas","Ter de lavar a loiça do grupo todo todas as semanas"],["Ser sempre o condutor da noite","Pagar sempre o Uber de toda a gente"],
["Ter um cão que ladra a noite toda","Um gato que te acorda às 5h"],["Viver sem ar condicionado no verão","Sem aquecimento no inverno"],["Ver todos os jogos do teu clube no estádio à chuva","Ver todos no sofá sem som"],
["Esquecer sempre onde estacionaste","Esquecer sempre as chaves de casa"],["Ir trabalhar de fato todos os dias","Ir trabalhar de fato de treino mas com reuniões por vídeo o dia todo"],["Ter sempre fome às 3h da manhã","Nunca ter fome ao pequeno-almoço"],
["Ter um chefe que manda mensagens ao domingo","Um chefe que marca reuniões às 18h de sexta"],["Nunca mais ver séries","Nunca mais ver futebol"],["Fazer uma maratona","Fazer um mês sem açúcar"],
["Viver numa casa sem espelhos","Numa casa sem cortinas"],["Comer só comida picante","Comer só comida sem sal"],["Acordar sempre com o cabelo perfeito","Nunca mais ter olheiras"],
["Ter um carro velho que nunca avaria","Um carro novo que avaria todos os meses"],["Passar o Natal sozinho numa praia tropical","Passar o Natal com a família toda e 40 primos"],["Ter de ler um livro por semana","Não poder ler nada durante um ano"],
["Ir sempre a pé para todo o lado","Ir sempre de trotinete"],["Ter um colega de casa que nunca limpa","Um colega de casa que limpa às 7h com música alta"],["Beber só água para sempre","Beber só sumos para sempre"],
["Jantar sempre às 19h","Jantar sempre às 22h30"],["Ter de cantar sempre que entras num elevador","Ter de dançar sempre que ouves música"],
],
erotico:[
["Que o teu histórico de pesquisas fosse lido em voz alta no jantar de Natal","Que os teus pais vissem as tuas últimas 50 mensagens"],["Um primeiro encontro perfeito sem beijo no fim","Um encontro desastroso que acaba na melhor noite da tua vida"],
["Só poder namorar com quem o grupo escolhesse","Ter de apresentar cada pessoa com quem sais ao grupo todo no primeiro encontro"],["Beijar alguém com mau hálito","Beijar alguém que não pára de falar"],
["Uma noite de paixão inesquecível que nunca podes contar a ninguém","Uma noite banal que podes contar a toda a gente"],["Ser apanhado pelos pais num momento íntimo","Ser apanhado pelo grupo de amigos"],
["Mandar uma mensagem atrevida para o grupo errado","Receber uma mensagem atrevida no ecrã do telemóvel durante uma reunião"],["Saber exatamente o que o teu par pensa de ti na cama","Nunca saber e viver na dúvida"],
["Um encontro às escuras escolhido pela tua mãe","Um encontro às escuras escolhido pelo teu melhor amigo"],["Namorar alguém muito bonito sem piada nenhuma","Alguém com imensa piada mas sem química nenhuma"],
["Ter o teu ex como vizinho da porta ao lado","Ter o teu ex como colega de trabalho"],["Ser sempre tu a dar o primeiro passo","Esperar sempre que dêem o primeiro passo"],
["Perder o telemóvel com as fotos todas","Perder a carteira com todos os documentos"],["Um beijo à chuva","Um beijo ao pôr do sol na praia"],
["Que o teu par ressonasse como um trator","Que roubasse sempre o edredão todo"],["Uma relação à distância com a pessoa certa","Viver ao lado da pessoa quase certa"],
["Ter de ler em voz alta a tua última conversa de engate","Ter de mostrar a tua galeria de fotos ao grupo durante 1 minuto"],["Um encontro num restaurante de luxo com conversa chata","Um encontro numa bifana com a melhor conversa da tua vida"],
["Saber dançar slow na perfeição","Saber fazer massagens na perfeição"],["Um flirt num casamento","Um flirt num avião"],
["Que o teu par fosse ciumento","Que o teu par fosse completamente indiferente"],["Uma noite num hotel de cinco estrelas","Uma noite numa tenda debaixo das estrelas"],
["Ter um par que canta no duche todas as manhãs","Um par que fala a dormir e conta segredos"],["Nunca mais poder usar emojis para namorar","Só poder namorar por áudios"],
["Ser engatado com a pior frase de engate do mundo","Seres tu a usar essa frase e resultar"],["Ir a um speed dating com o grupo a ver","Ter o grupo a escolher o teu perfil numa app de encontros"],
["Ficar preso num elevador com o teu crush","Com o teu ex"],["Fazer uma serenata à janela de alguém","Receber uma serenata à frente de toda a gente"],
["Que soubessem todos os teus crushes de sempre","Que soubessem todas as tuas desculpas para não sair"],["Uma paixão de verão intensa que acaba em setembro","Uma relação morna que dura para sempre"],
["Ter química com toda a gente mas não te apaixonares","Apaixonares-te facilmente sem química nenhuma"],["Um jantar romântico cozinhado por ti","Um jantar romântico cozinhado por quem amas mas que sabe mal"],
["Que o teu par fosse dez anos mais velho","Dez anos mais novo"],["Ter um encontro com alguém famoso que não conheces","Com alguém normal que conheces muito bem"],
["Beijar com os olhos abertos","Ser beijado por alguém de olhos abertos"],["Ter de mandar uma mensagem picante ao último contacto com quem falaste","Ter de ler em voz alta a última mensagem picante que recebeste"],
["Dormir de conchinha a noite toda","Dormir cada um no seu lado da cama"],["Um par que manda mensagens de bom dia todos os dias","Um par que só responde ao fim do dia"],
["Conhecer o amor da tua vida numa app","Num bar às 4h da manhã"],["Que o teu par tivesse cócegas em todo o lado","Que não tivesse cócegas em lado nenhum"],
["Ir a um casamento sozinho e conhecer alguém","Ir acompanhado e passar a noite a dançar com o grupo"],["Ter sempre as mãos frias","Ter sempre os pés frios na cama"],
["Uma lingerie ou boxers ridículos que adoras","Uns que odeias mas que o teu par adora"],["Que o teu par fosse muito romântico em público","Só romântico quando estão sozinhos"],
["Ter de recriar o teu primeiro beijo com o grupo a ver","Ter de contar como foi ao pormenor"],["Um encontro num museu","Um encontro num karaoke"],
["Um par que adora o teu grupo de amigos","Um par que o grupo adora mas que não aguenta o grupo"],["Saber sempre quando alguém está interessado em ti","Saber sempre quando alguém está a mentir"],
["Fazer um strip ao som do Quim Barreiros","Fazer uma dança sensual ao som do hino nacional"],["Ter o primeiro encontro numa feira popular","Numa aula de dança de salão"],
],
filosofia:[
["Saber a data em que vais morrer","Saber a forma como vais morrer"],["Ser muito feliz sem ninguém se lembrar de ti","Ser lembrado para sempre e nunca ser totalmente feliz"],["Poder voltar ao passado","Poder ver o futuro"],
["Viver 200 anos com saúde média","Viver 70 anos com saúde perfeita"],["Saber sempre a verdade","Ser sempre feliz"],["Ser o mais inteligente da sala","Ser o mais divertido da sala"],
["Ter muito dinheiro sem amigos","Ter amigos incríveis sem dinheiro"],["Esquecer as tuas piores memórias","Lembrar-te para sempre das melhores com todo o pormenor"],["Ser famoso sem talento","Ter talento e ninguém saber"],
["Viver uma vida tranquila e previsível","Uma vida cheia de aventuras e altos e baixos"],["Mudar o passado do mundo","Mudar o futuro do mundo"],["Ler mentes","Ser invisível"],
["Nunca mais mentir","Nunca mais ouvir uma mentira"],["Ser imortal sozinho","Morrer com quem gostas"],["Conhecer o sentido da vida","Ter uma vida com sentido sem nunca saber qual é"],
["Ter um botão de pausa na vida","Um botão de avançar"],["Ser lembrado como boa pessoa","Ser lembrado como génio"],["Perder todas as memórias de infância","Nunca mais criar memórias novas por um ano"],
["Ter sempre razão","Ser sempre amado"],["Viver numa utopia aborrecida","Num mundo caótico mas emocionante"],["Saber o que todos pensam de ti","Que ninguém nunca saiba o que pensas"],
["Ser capaz de falar com animais","Falar todas as línguas do mundo"],["Viver no ano 1500","No ano 2500"],["Começar a vida de novo com o que sabes hoje","Continuar a vida sem arrependimentos"],
["Ter coragem total","Ter calma total"],["Ver o mundo todo e não ter casa","Ter a casa perfeita e nunca viajar"],["Ser o primeiro humano em Marte","O último humano na Terra"],
["Dizer sempre o que pensas","Nunca mais falar"],["Ter memória perfeita","Ter imaginação infinita"],["Ser jovem para sempre por fora","Sábio para sempre por dentro"],
["Viver sem música","Viver sem cores"],["Saber como o universo começou","Saber como vai acabar"],["Perdoar tudo","Nunca precisar de ser perdoado"],
["Ganhar o Euromilhões","Encontrar a tua vocação"],["Ser uma pessoa normal num mundo de génios","Um génio num mundo de pessoas normais"],["Ter um amigo que te diz sempre a verdade","Um amigo que te apoia sempre, mesmo sem razão"],
["Viver sem medo","Viver sem dor"],["Ter tempo infinito e pouco dinheiro","Dinheiro infinito e pouco tempo"],["Nunca mais sentir tristeza","Nunca mais sentir saudade"],
["Saber tudo sobre o passado","Saber tudo sobre ti próprio"],["Ser lembrado por uma única coisa grandiosa","Por mil pequenas coisas boas"],["Viver num sonho perfeito sem saberes","Na realidade dura, a saber tudo"],
["Ter a vida decidida por outro e ser feliz","Decidir tudo e falhar muitas vezes"],["Ser o mais rico do cemitério","O mais feliz do bairro"],["Ser admirado","Ser compreendido"],
["Ter um dom que te isola","Ser comum e muito acompanhado"],["Voltar a ter 10 anos por um dia","Ter 80 anos por um dia"],["Nunca mais ter de dormir","Nunca mais ter de comer"],
["Escolher o teu destino","Ser surpreendido pelo destino"],["Viver numa cidade onde todos te conhecem","Numa onde ninguém te conhece"],
],
membros:[
["Ficar fechado num elevador 5 horas com o {A}","Fazer uma viagem de 10 horas de carro com o {B} ao volante"],["Que o {A} escolhesse a tua roupa durante um mês","Que o {B} escolhesse todas as tuas refeições"],
["Ter o sentido de humor do {A}","Ter a lábia do {B}"],["Ir de férias uma semana só com o {A}","Partilhar casa um mês com o {B}"],["Que o {A} organizasse o teu aniversário","Que o {B} escrevesse o teu discurso de casamento"],
["Ter o estilo do {A}","Ter a sorte do {B}"],["Que o {A} lesse as tuas mensagens","Que o {B} visse o teu histórico do YouTube"],["Ser treinado pelo {A} no ginásio","Aprender a cozinhar com o {B}"],
["Que o {A} fosse o teu advogado","Que o {B} fosse o teu médico"],["Ter o {A} como chefe","Ter o {B} como colega de secretária"],["Dançar um slow com o {A} no próximo jantar","Cantar um dueto no karaoke com o {B}"],
["Fazer uma maratona de séries com o {A}","Fazer uma caminhada de 20 km com o {B}"],["Que o {A} conduzisse o teu carro um mês","Que o {B} tomasse conta da tua casa um mês"],["Ter a energia do {A} às 4h da manhã","Ter a calma do {B} numa discussão"],
["Que o {A} fosse o teu padrinho de casamento","Que o {B} fosse o padrinho do teu filho"],["Jogar à bola na equipa do {A}","Ter o {B} como guarda-redes da tua equipa"],["Ir a um casino com o {A}","Ir a um festival de verão com o {B}"],
["Que o {A} escolhesse o teu corte de cabelo","Que o {B} escolhesse a tua próxima tatuagem"],["Ter o telemóvel do {A} durante um dia","Ter a carteira do {B} durante um dia"],["Ser o melhor amigo do {A} numa ilha deserta","Ser o melhor amigo do {B} num apocalipse zombie"],
["Que o {A} te desse conselhos amorosos","Que o {B} te desse conselhos financeiros"],["Ir às compras de Natal com o {A}","Montar um móvel do IKEA com o {B}"],["Ter a memória do {A}","Ter a pontualidade do {B}"],
["Ser fotografado pelo {A} para o teu perfil","Que o {B} escrevesse a tua biografia"],["Que o {A} planeasse a próxima viagem do grupo","Que o {B} tratasse do orçamento"],["Passar a noite de Ano Novo com o {A}","Passar o dia de anos com o {B}"],
["Ter o gosto musical do {A}","Ter o gosto para filmes do {B}"],["Que o {A} fosse o teu DJ de casamento","Que o {B} fosse o fotógrafo"],["Cozinhar um jantar para o {A}","Que o {B} cozinhasse para ti"],
["Que o {A} te acordasse todos os dias","Que o {B} te deitasse todos os dias com uma história"],["Ser o par do {A} numa competição de dança","Ser a dupla do {B} num quiz de cultura geral"],["Fazer o Caminho de Santiago com o {A}","Uma road trip pela Europa com o {B}"],
["Trocar de vida com o {A} durante uma semana","Trocar de casa com o {B} durante um mês"],["Que o {A} fosse presidente da Câmara","Que o {B} fosse primeiro-ministro"],["Que o {A} gerisse as tuas redes sociais","Que o {B} respondesse às tuas mensagens"],
["Ter a paciência do {A}","Ter a coragem do {B}"],["Ir a um jantar de família com o {A} como teu par","Levar o {B} à tua entrevista de emprego"],["Ser o colega de quarto do {A} num Erasmus","Ser o colega de tenda do {B} num festival"],
["Que o {A} contasse a tua história mais embaraçosa no jantar de Natal","Que o {B} mostrasse a tua foto mais embaraçosa"],["Ter o carro do {A}","Ter a casa do {B}"],["Ser defendido pelo {A} numa discussão","Ser acalmado pelo {B} depois dela"],
["Que o {A} escolhesse o teu próximo destino de férias","Que o {B} escolhesse o hotel"],["Aprender uma língua com o {A}","Aprender a tocar guitarra com o {B}"],["Ter o {A} como vizinho","Ter o {B} como senhorio"],
["Fazer um podcast com o {A}","Abrir um restaurante com o {B}"],["Que o {A} fosse o teu treinador de vida","Que o {B} fosse o teu personal shopper"],["Passar 24 horas sem telemóvel com o {A}","24 horas a pão e água com o {B}"],
["Ter o talento do {A} para engatar","Ter o talento do {B} para desenrascar"],["Ser herdeiro do {A}","Ser o confidente do {B}"],["Ir num cruzeiro com o {A}","Num safari com o {B}"],
],
};
const PF_CATS=[["rotina","☕ Rotina"],["erotico","🌶️ Picante"],["filosofia","🧠 Filosofia"],["membros","👥 Malta"]];
const PF_START = "2026-W48";
function weekPFIds(gid, w) { if (w < PF_START) return []; const y = +w.slice(0, 4), n = +w.slice(6);
  return PF_CATS.map(([cat]) => { const N = PF[cat].length; const idx = [...Array(N).keys()]; let seed = hashStr2(gid + "|" + y + "|" + cat);
    for (let i = N - 1; i > 0; i--) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; const j = seed % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return `pf:${cat}:${idx[(n - 1) % N]}`; }); }
// 4c) Preferias Flash: os avisos (lançamento às 21:30 e lembrete às 20:30) estão no cantinho.mjs

// 5) aniversários (a partir das 9h; uma vez por dia)
const today = ymd(), md = today.slice(5);
if (hourLx() >= 9 && st.bday !== today) {
  const told = new Set(); // one notification per (recipient, birthday person), even if they share several groups
  for (const [gid, g] of Object.entries(groups)) {
    for (const b of (g.members || []).filter(k => people[k]?.birthday === md)) {
      for (const k of g.members || []) {
        const id = k + "|" + b; if (told.has(id)) continue; told.add(id);
        await send(k, "birthdays", k === b
          ? { title: `Parabéns, ${first(b)}! 🎉`, body: `Hoje o dia é teu. Todo o ${g.name} está a celebrar contigo 🥳`, tag: "bday-" + b, url: `./?g=${gid}&t=dash` }
          : { title: `🎂 Hoje é o aniversário do ${first(b)}!`, body: `Dá-lhe os parabéns no GAP 🥳`, tag: "bday-" + b, url: `./?g=${gid}&t=gap` });
      }
    }
  }
  st.bday = today;
}

// 6) toques anónimos ("ainda não votaste 👀"): no máximo 1 por pessoa, por grupo, por dia
const nudges = [];
for (const [key, r] of Object.entries(reads)) for (const [gid, n] of Object.entries(r.nudges || {})) if (n?.at > since && n.wk === wk) nudges.push({ from: key, gid });
if (nudges.length) {
  const [awards, votes, rankings] = await Promise.all([all("awards"), all("votes"), all("rankings")]);
  const done = st.nudged && st.nudged.day === today ? st.nudged.list || [] : [];
  for (const { from, gid } of nudges) {
    const g = groups[gid]; if (!g) continue;
    if ((g.galas || []).some(d => d < today && weekOf(d) === wk && !(SEASON_START_W[d] && SEASON_START_W[d] <= wk))) continue;
    const aw = [...Object.entries(awards).filter(([, a]) => a.groupId === gid).map(([id]) => id), ...weekQuestions(gid, wk).map(q => q.id)];
    for (const k of g.members || []) {
      if (k === from || done.includes(k + "|" + gid)) continue;
      const missing = !rankings[k]?.weeks?.[wk]?.[gid] || aw.some(id => !votes[k]?.weeks?.[wk]?.[id]);
      if (!missing) continue;
      done.push(k + "|" + gid);
      await db.doc("reads/" + k).set({ nudged: { [gid]: { at: now, wk } } }, { merge: true });
      await send(k, "votes", { title: `👀 Alguém do ${g.name} deu-te um toque`, body: "Ainda não votaste esta semana. Vai lá, demora 1 minuto!", tag: "nudge-" + gid, url: `./?g=${gid}&t=dash` });
    }
  }
  st.nudged = { day: today, list: done };
}

await stRef.set({ lastRun: now, weekly: st.weekly || null, locked: st.locked || null, pf: st.pf || null, regs: st.regs || null, bday: st.bday || null, nudged: st.nudged || null }, { merge: true });
console.log(`Feito: ${sent} notificações enviadas.`);
process.exit(0);
