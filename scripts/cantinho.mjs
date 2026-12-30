// Pês — o Cantinho: de 2 em 2 dias uma pessoa do grupo (sorteada, sem repetir até passarem todos) fica no cantinho.
// 3 secções: 💭 Pensamentos (escrita livre), ❓ Perguntas (o Anfitrião faz uma pergunta nova a cada resposta) e
// 🎯 Quanto conheces o …? (responde em segredo; o grupo adivinha entre 4 opções). No fim, o resumo (calculado na app).
// Corre no GitHub Actions. Segredos: FIREBASE_SERVICE_ACCOUNT e VAPID_PRIVATE_KEY.
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue, FieldPath } from "firebase-admin/firestore";
import webpush from "web-push";
import { PHILO, ROUTINE, PREF, PROV } from "./cantinho-temas.mjs";
import { QUIZ } from "./cantinho-quiz.mjs";
import { PARES, DICAS } from "./impostor-palavras.mjs";
import { MISSOES } from "./escolha-missoes.mjs";
const SEASON_START_W = { "2026-12-12": "2026-W50" }; // a votação da semana da Gala 2026 já conta para a época 2027

const SA = process.env.FIREBASE_SERVICE_ACCOUNT, VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY, VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY;
const DRY = !!(process.env.DRY_WEEK || process.env.DRY_DAY); // test: simulate a week without writing anything
if (!SA) { console.log("Falta FIREBASE_SERVICE_ACCOUNT."); process.exit(0); }
initializeApp({ credential: cert(JSON.parse(SA)) });
const db = getFirestore();
if (VAPID_PRIVATE) webpush.setVapidDetails("mailto:goncaloxavier13@gmail.com", VAPID_PUBLIC, VAPID_PRIVATE);

const Q_START = "2026-W47";
const CANT_START = "2026-W48", FULL_VOTE_FROM = "2026-W47", BOT = "bot";
const ymd = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const hourLx = () => +new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Lisbon", hour: "2-digit", hour12: false }).format(new Date());
function weekOf(s) { const [y, m, d] = s.split("-").map(Number); const dt = new Date(Date.UTC(y, m - 1, d)); const day = (dt.getUTCDay() + 6) % 7; dt.setUTCDate(dt.getUTCDate() - day + 3);
  const fy = dt.getUTCFullYear(); const jan4 = new Date(Date.UTC(fy, 0, 4)); const w = 1 + Math.round(((dt - jan4) / 864e5 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7); return `${fy}-W${String(w).padStart(2, "0")}`; }
function weekMonday(w) { const y = +w.slice(0, 4), n = +w.slice(6); const jan4 = new Date(Date.UTC(y, 0, 4)); const mon = new Date(jan4); mon.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() + 6) % 7) + (n - 1) * 7); return mon; }
const prevWeek = w => weekOf(new Date(weekMonday(w).getTime() - 3 * 864e5).toISOString().slice(0, 10));
const weekEndMs = w => weekMonday(w).getTime() + 7 * 864e5 - 3 * 3600e3; // domingo às 21h
const ms = x => x == null ? 0 : typeof x === "number" ? x : x.toMillis ? x.toMillis() : +new Date(x);

// ── weekly questions (same list and order as the app) ──
const QUESTIONS=["Quem é o mais provável de se esquecer do próprio aniversário?", "Bateste com o carro: a quem ligas primeiro?", "Tens um cão e vais de férias: a quem o deixas?", "Quem é o mais provável de ficar famoso?", "Quem sobreviveria mais tempo numa ilha deserta?", "Ficaste fechado fora de casa às 3h: a quem ligas?", "Quem é o mais provável de chegar atrasado ao próprio casamento?", "A quem confiarias o PIN do teu cartão?", "Quem é o mais provável de ganhar o Euromilhões e perder o bilhete?", "Precisas de um álibi: quem escolhes?", "Quem é o mais provável de adormecer num concerto?", "Quem levarias para uma entrevista de emprego como teu advogado?", "Quem é o mais provável de se perder com o GPS ligado?", "A quem pedias conselhos amorosos?", "Quem é o mais provável de abrir um restaurante?", "Vais mudar de casa: quem ajuda de certeza?", "Quem é o mais provável de chorar num filme da Disney?", "A quem deixavas as chaves de casa durante um mês?", "Quem é o mais provável de ser presidente da Junta?", "Quem é o mais provável de desaparecer de uma festa sem dizer nada?", "Precisas de 500€ emprestados hoje: a quem pedes?", "Quem é o mais provável de fazer uma tatuagem de que se arrepende?", "Quem escolhias para fazer equipa num quiz?", "Quem é o mais provável de se meter numa discussão com um árbitro?", "Quem cozinha o melhor jantar do grupo?", "Quem é o mais provável de ir viver para o estrangeiro?", "Ficaste sem bateria numa cidade desconhecida: quem queres ao teu lado?", "Quem é o mais provável de comer a última fatia sem perguntar?", "A quem contarias um segredo que não podes contar a ninguém?", "Quem é o mais provável de ser preso por algo ridículo?", "Quem levarias para uma viagem de mochila às costas?", "Quem é o mais provável de se casar primeiro?", "Quem é o mais provável de esquecer onde estacionou?", "Quem deveria ser o padrinho do teu casamento?", "Quem é o mais provável de entrar num reality show?", "Estás doente em casa: quem te leva canja?", "Quem é o mais provável de ganhar uma discussão sem ter razão?", "Quem escolhias para conduzir numa fuga?", "Quem é o mais provável de responder a uma mensagem só 3 dias depois?", "Quem é o mais provável de ter um segundo emprego secreto?", "A quem confiavas a escolha do restaurante para o jantar de Natal?", "Quem é o mais provável de cantar no karaoke sem ser preciso pedir?", "Quem é o mais provável de adotar 5 gatos?", "Quem levavas para um apocalipse zombie?", "Quem é o mais provável de mandar mensagem para a pessoa errada?", "Precisas de alguém que fale com o senhorio por ti: quem?", "Quem é o mais provável de começar uma dieta e desistir no mesmo dia?", "Quem é o mais provável de se tornar milionário?", "Quem é o melhor a contar histórias à mesa?", "A quem pedias para escolher a tua roupa para um casamento?", "Quem é o mais provável de ser o último a sair da festa?", "Quem é o mais provável de fazer uma maratona?", "Ficaste preso num elevador durante 3 horas: com quem queres estar?", "Quem é o mais provável de se esquecer de um jantar marcado?", "Quem tem o pior sentido de orientação?", "Quem é o mais provável de abrir um podcast?", "Quem escolhias para negociar a compra do teu carro?", "Quem é o mais provável de dizer 'só mais uma' e ficar até às 6h?", "A quem pedias ajuda para montar um móvel do IKEA?", "Quem é o mais provável de ter uma conta secreta no TikTok?", "Quem é o mais provável de ser apanhado a dormir no trabalho?", "Quem levavas para ver um jogo decisivo do teu clube?", "Quem é o mais provável de mudar de clube de futebol?", "Quem tem o melhor gosto musical?", "Quem é o mais provável de fazer uma surpresa que corre mal?", "Precisas de um discurso emocionante: quem o escreve?", "Quem é o mais provável de se esquecer do nome de alguém a meio da conversa?", "Quem é o mais provável de ganhar um concurso de dança?", "A quem ligavas para ir buscar-te ao aeroporto às 5h?", "Quem é o mais provável de ser influencer?", "Quem é o mais provável de fazer as compras de Natal no dia 24?", "Quem é o mais provável de perder o telemóvel numa noite de copos?", "Quem escolhias como colega de casa?", "Quem é o mais provável de chorar no jantar de Natal?", "Quem é o mais provável de mentir sobre a idade?", "Quem tem a gargalhada mais contagiante?", "Quem é o mais provável de ser expulso de um bar?", "A quem confiavas a organização da tua despedida de solteiro?", "Quem é o mais provável de ficar com a conta toda do jantar por engano?", "Quem é o mais provável de saber os mexericos antes de toda a gente?", "Quem levavas a um casino com 100€?", "Quem é o mais provável de ter um plano para tudo?", "Quem é o mais provável de fazer amizade com um desconhecido no comboio?", "A quem pedias para tomar conta de uma planta durante um ano?", "Quem é o mais provável de ganhar um prémio Nobel?", "Quem é o mais provável de esquecer-se do aniversário da namorada?", "Quem é o mais provável de aparecer de fato de treino num casamento?", "Quem escolhias para fazer contigo o Caminho de Santiago?", "Quem é o mais provável de comprar algo inútil na Internet às 3h?", "Quem é o mais provável de se atirar à piscina vestido?", "Precisas de alguém para te defender numa discussão: quem chamas?", "Quem é o mais provável de ser o primeiro a ter filhos?", "Quem é o mais provável de ter um blogue de culinária?", "Quem dá os melhores abraços?", "Quem é o mais provável de esquecer-se da carteira no jantar?", "A quem pedias para escolher o teu próximo carro?", "Quem é o mais provável de fazer bungee jumping?", "Quem é o mais provável de ser o primeiro a desistir numa caminhada?", "Quem é o mais provável de escrever um livro?", "Quem levavas para um fim de semana em Paris?", "Quem é o mais provável de ainda estar a dormir ao meio-dia de sábado?", "Quem é o mais provável de te ligar só para conversar?", "Quem seria o melhor professor?", "Quem é o mais provável de fazer uma tatuagem com o nome do grupo?", "Tens um problema às 4h da manhã: quem atende o telefone?", "Quem é o mais provável de ganhar um jogo de póquer a fazer bluff?", "Quem é o mais provável de se candidatar a um programa de culinária?", "Quem é o mais provável de ser o mais velho a jogar futebol de 5?", "Quem é o mais provável de organizar a próxima viagem do grupo?", "Quem é o mais provável de inventar uma desculpa genial para faltar?", "A quem deixavas escolher o filme de sexta à noite?", "Quem é o mais provável de se esquecer de que tem um jantar marcado e aparecer de pijama?", "Quem é o mais provável de adormecer no sofá às 22h num sábado?", "Quem é o mais provável de ganhar um concurso de comer cachorros-quentes?", "Quem é o mais provável de mandar um áudio de 7 minutos?", "Quem é o mais provável de ficar amigo do empregado de mesa?", "Quem é o mais provável de pedir sempre o mesmo prato?", "Quem é o mais provável de se perder num centro comercial?", "Quem é o mais provável de mudar de penteado e ninguém reparar?", "Quem é o mais provável de ter 4000 emails por ler?", "Quem é o mais provável de chegar cedo a tudo?", "Quem é o mais provável de se rir num funeral?", "Quem é o mais provável de comprar um carro só pela cor?", "Quem é o mais provável de ir a um festival e não ver nenhum concerto?", "Quem é o mais provável de fazer uma folha de Excel para dividir a conta?", "Quem é o mais provável de ter uma playlist para cada estado de espírito?", "Quem é o mais provável de pedir desculpa a uma porta depois de chocar com ela?", "Quem é o mais provável de ser reconhecido na rua por algo vergonhoso?", "Quem é o mais provável de ganhar uma aposta impossível?", "Quem é o mais provável de ficar viciado numa série coreana?", "Quem é o mais provável de começar um negócio de criptomoedas?", "Quem é o mais provável de esquecer-se do passaporte no dia da viagem?", "Quem é o mais provável de fazer uma dança no meio da rua sem vergonha?", "Quem é o mais provável de ser o DJ da festa sem ninguém pedir?", "Quem é o mais provável de ficar com a roupa de outra pessoa depois de uma viagem?", "Quem é o mais provável de ter um alarme às 6h e desligá-lo cinco vezes?", "Quem é o mais provável de criar um grupo de WhatsApp novo para cada coisa?", "Quem é o mais provável de falar com os animais como se fossem pessoas?", "Quem é o mais provável de ser o primeiro a ir para a pista de dança?", "Quem é o mais provável de se inscrever num ginásio e nunca ir?", "Quem é o mais provável de ter uma teoria da conspiração favorita?", "Quem é o mais provável de se esquecer de pagar a parte dele no jantar?", "Quem é o mais provável de dormir em qualquer sítio, até de pé?", "Quem é o mais provável de fazer um discurso sem ninguém pedir?", "Quem é o mais provável de conhecer alguém famoso por acaso?", "Quem é o mais provável de levar comida de casa para um restaurante?", "Quem é o mais provável de pedir o livro de reclamações?", "Quem é o mais provável de ficar a falar ao telefone duas horas seguidas?", "Quem é o mais provável de gastar o ordenado todo num fim de semana?", "Quem é o mais provável de saber o horóscopo de toda a gente?", "Quem é o mais provável de se esquecer de que já contou a mesma história?", "Quem é o mais provável de ficar preso numa casa de banho?", "Quem é o mais provável de ir às compras e voltar sem o que foi buscar?", "Quem é o mais provável de ser o padrinho de todos os filhos do grupo?", "Quem é o mais provável de fazer uma viagem de carro sem planear nada?", "Quem é o mais provável de ter uma alcunha que ninguém sabe de onde veio?", "Quem é o mais provável de ser apanhado pelo radar?", "Quem é o mais provável de comprar bilhetes para o concerto errado?", "Quem é o mais provável de perder um voo por estar no duty-free?", "Quem é o mais provável de fazer uma tatuagem num impulso de férias?", "Quem é o mais provável de convencer o grupo a fazer uma asneira?", "Quem é o mais provável de se tornar vegetariano de um dia para o outro?", "Quem é o mais provável de pedir comida ao domicílio três vezes por semana?", "Quem é o mais provável de nunca ter visto um clássico do cinema?", "Quem é o mais provável de chorar num casamento de um amigo?", "Quem é o mais provável de gritar com a televisão durante um jogo?", "Quem é o mais provável de saber de cor as falas de um filme inteiro?", "Quem é o mais provável de ter uma coleção estranha?", "Quem é o mais provável de ir a um encontro e trazer um amigo?", "Quem é o mais provável de ser o último a saber das notícias do grupo?", "Quem é o mais provável de esquecer-se de que estava a cozinhar?", "Quem é o mais provável de ter mais seguidores do que amigos?", "Quem é o mais provável de voltar com um ex?", "Quem é o mais provável de ser parado na alfândega?", "Quem é o mais provável de se meter numa briga por causa de um lugar de estacionamento?", "Quem é o mais provável de mandar uma mensagem às 4h e apagá-la a seguir?", "Quem é o mais provável de fazer uma surpresa de aniversário perfeita?", "Quem é o mais provável de ficar rico com uma ideia parva?", "Quem é o mais provável de se candidatar a deputado?", "Quem é o mais provável de fugir de uma aranha aos gritos?", "Quem é o mais provável de ser campeão de um jogo de tabuleiro?", "Quem é o mais provável de ler o livro antes de ver o filme?", "Quem é o mais provável de inventar uma palavra e pô-la toda a gente a dizê-la?", "Quem é o mais provável de esquecer-se do nome do próprio chefe?", "Quem é o mais provável de mudar de emprego três vezes num ano?", "Quem é o mais provável de trazer o grupo todo para casa às 5h?", "Quem é o mais provável de fazer uma viagem sozinho à volta do mundo?", "Quem é o mais provável de ser o primeiro a reformar-se?", "Quem é o mais provável de nunca responder no grupo, mas ler tudo?", "Quem é o mais provável de ter o telemóvel sempre com 3% de bateria?", "Quem é o mais provável de esquecer-se do guarda-chuva no dia em que chove?", "Quem é o mais provável de pedir para pôr a música dele no carro?", "Quem é o mais provável de fazer um churrasco para 30 pessoas?", "Quem é o mais provável de ser o primeiro a ficar com cabelos brancos?", "Quem é o mais provável de abrir uma garrafa de champanhe e acertar em alguém?", "Quem é o mais provável de comer algo do chão por causa da regra dos 5 segundos?", "Quem é o mais provável de dar uma gorjeta exagerada?", "Quem é o mais provável de ficar de castigo aos 30 anos?", "Quem é o mais provável de ganhar um jogo de futebol de 5 sozinho?", "Quem é o mais provável de saber o nome de todos os vizinhos?", "Quem é o mais provável de ficar a ver vídeos de gatos até às 3h?", "Quem é o mais provável de esquecer-se do cartão de cidadão em casa?", "Quem é o mais provável de se meter numa aposta e perder o carro?", "Quem é o mais provável de fazer um bolo e queimar a cozinha?", "Quem é o mais provável de ficar viciado num jogo de telemóvel?", "Quem é o mais provável de pedir um prato e depois querer o do vizinho?", "Quem é o mais provável de fazer amigos numa fila de supermercado?", "Quem é o mais provável de ser o melhor pai ou a melhor mãe do grupo?", "Quem é o mais provável de esquecer a prenda no dia da festa?", "Quem é o mais provável de saber falar cinco línguas daqui a dez anos?", "Quem é o mais provável de desmaiar ao ver sangue?", "Quem é o mais provável de convencer um polícia a não o multar?", "Quem é o mais provável de ir ao cinema sozinho?", "Quem é o mais provável de esquecer-se do aniversário da mãe?", "Quem é o mais provável de ter uma tatuagem escondida?", "Quem é o mais provável de pedir para o grupo esperar \"só cinco minutos\" e demorar uma hora?", "Quem é o mais provável de comprar uma casa no campo e criar galinhas?", "Quem é o mais provável de ganhar um concurso de karaoke?", "Quem é o mais provável de se esquecer do próprio número de telemóvel?", "Quem é o mais provável de fazer um vídeo viral sem querer?", "Quem é o mais provável de ser o mais rabugento aos 80 anos?", "Quem é o mais provável de ter uma crise de meia-idade com mota?", "Quem é o mais provável de fazer o Caminho de Santiago descalço?", "Quem é o mais provável de ter um diário secreto?", "Quem é o mais provável de comer pizza com ananás e defender até à morte?", "Quem é o mais provável de dar spoilers sem querer?", "Quem é o mais provável de esquecer-se da senha do Wi-Fi da própria casa?", "Quem é o mais provável de ser o organizador da reunião dos 20 anos de amizade?", "Quem é o mais provável de fazer uma proposta de casamento num estádio?", "Quem é o mais provável de ficar a dormir num banco de jardim depois de uma noitada?", "Quem é o mais provável de ir a um programa de televisão como público?", "Quem é o mais provável de devolver tudo o que compra online?", "Quem é o mais provável de fazer um podcast sobre futebol?", "Quem é o mais provável de pedir ajuda ao ChatGPT para escrever uma mensagem de amor?", "Quem é o mais provável de se enganar no nome da namorada de outro?", "Quem é o mais provável de esquecer-se da chave do carro dentro do carro?", "A quem pedias para escolher o nome do teu primeiro filho?", "A quem ligavas se ganhasses o Euromilhões?", "A quem pedias para te ensinar a cozinhar?", "A quem confiavas o comando da televisão numa final?", "A quem pedias para fazer o teu currículo?", "A quem davas a password do teu Netflix sem pensar duas vezes?", "A quem pedias para te cortar o cabelo numa emergência?", "A quem pedias para escrever o teu discurso de casamento?", "A quem pedias boleia às 4h sem medo de ouvir um sermão?", "A quem pedias para tomar conta dos teus filhos um fim de semana?", "Quem escolhias para te representar num debate na televisão?", "Quem escolhias para fazer equipa num jogo de paintball?", "Quem escolhias para planear a tua festa de anos surpresa?", "Quem escolhias para ir contigo a uma entrevista de emprego difícil?", "Quem escolhias como sócio num negócio?", "Quem escolhias para fazer uma viagem de 10 horas de carro?", "Quem escolhias para dividir uma tenda num festival?", "Quem escolhias para te ajudar a esconder uma prenda de Natal?", "Quem é o melhor a imitar outras pessoas?", "Quem é o melhor a dar conselhos sobre dinheiro?", "Quem é o melhor a escolher vinhos?", "Quem é o melhor a organizar jantares de grupo?", "Quem é o melhor a contar anedotas?", "Quem é o melhor a acalmar uma discussão?", "Quem é o melhor a tirar fotografias?", "Quem é o melhor a fazer amigos novos?", "Quem é o melhor condutor do grupo?", "Quem é o pior a guardar segredos?", "Quem é o pior a escolher filmes?", "Quem é o pior a responder a mensagens?", "Quem tem a melhor memória do grupo?", "Quem tem o melhor estilo a vestir?", "Quem tem a casa mais arrumada?", "Quem tem as histórias mais absurdas para contar?", "Quem se veste melhor para um casamento?", "Quem seria o melhor primeiro-ministro?", "Quem seria o melhor treinador de futebol?", "Quem seria o melhor vilão de um filme?", "Quem seria o melhor apresentador de televisão?", "Quem seria o melhor guia turístico de Lisboa?", "Quem seria o melhor detetive privado?", "Quem seria o primeiro a ser eliminado no Big Brother?", "Quem ganharia o Big Brother?"];
function hashStr2(t){ let h=2166136261; for(const c of t){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; }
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

// ── pedidos de admins para apagar eventos de outras pessoas (as regras só deixam o criador apagar diretamente) ──
if (!DRY) {
  const rs = await db.collection("reads").get();
  for (const d of rs.docs) { const req = d.data().delReq; if (!req || !Object.keys(req).length) continue;
    for (const [eid, r] of Object.entries(req)) {
      const ev = (await db.doc("events/" + eid).get()).data(); const g = ev && (await db.doc("groups/" + ev.groupId).get()).data();
      if (ev && g && (g.admins || []).includes(d.id)) { await db.doc("events/" + eid).delete(); console.log("Evento apagado a pedido de um admin."); }
      else console.log("Pedido de apagar evento ignorado (não é admin ou o evento já não existe).");
    }
    await db.doc("reads/" + d.id).update({ delReq: FieldValue.delete() });
  }
}

const today = ymd(); const wk = weekOf(today); const wkV = weekOf(ymd(new Date(Date.now() + 3 * 3600e3))); // semana de votação (fecha domingo 21h)
// ── períodos de 2 dias: o período 0 é 23–24 nov 2026 (o cantinho do Manel) ──
// ── períodos de 2 dias que mudam às 20:00 (Lisboa): o período 0 vai de 23 nov 20:00 a 25 nov 20:00 (o cantinho do Manel) ──
const lxOff = (t = Date.now()) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).formatToParts(new Date(t)).map(x => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - Math.floor(t / 1000) * 1000; };
const lxNow = process.env.DRY_DAY ? Date.UTC(+process.env.DRY_DAY.slice(0, 4), +process.env.DRY_DAY.slice(5, 7) - 1, +process.env.DRY_DAY.slice(8, 10), 21) : Date.now() + lxOff();
const P0 = Date.UTC(2026, 10, 23, 20), PLEN = 2 * 864e5;
const period = Math.floor((lxNow - P0) / PLEN);
const periodEndMs = p => { const local = P0 + (p + 1) * PLEN; return local - lxOff(local); }; // 20:00 em Lisboa

const all = async c => Object.fromEntries((await db.collection(c).get()).docs.map(d => [d.id, d.data()]));
const [people, groups, rankings, votes, awards, events, reads] = await Promise.all(["people", "groups", "rankings", "votes", "awards", "events", "reads"].map(all));
// eventos antigos: as presenças que já existem contam como marcadas pelo organizador (a partir de agora, quem se marca sozinho fica para o organizador confirmar)
if (!DRY) for (const [id, e] of Object.entries(events)) { if (Array.isArray(e.org)) continue;
  const org = Object.keys(e.att || {}).filter(k => k !== e.createdBy && e.att[k] === "yes"); try { await db.doc("events/" + id).update({ org }); e.org = org; } catch (err) { console.log("org", id, err.message); } }
const name = k => k === BOT ? "Anfitrião" : people[k]?.name || "Alguém"; const first = k => name(k).split(" ")[0];
const stRef = db.doc("system/cantinho"); const st = (await stRef.get()).data() || {};

// Same rule as the app: the vote of a week is complete = ranking (+ awards and questions from W47 on)
function weekComplete(gid, k, w) {
  if (!rankings[k]?.weeks?.[w]?.[gid]) return false; if (w < FULL_VOTE_FROM) return true;
  const v = votes[k]?.weeks?.[w] || {}; const end = weekEndMs(w);
  const aw = Object.entries(awards).filter(([, a]) => a.groupId === gid && (!a.createdAt || ms(a.createdAt) < end)).map(([id]) => id);
  return [...aw, ...weekQuestions(gid, w).map(q => q.id), ...(w >= "2026-W48" ? ["reg:irrit", "reg:expert", "reg:coro", "reg:mom"] : [])].every(id => v[id]);
}

const TRIB_REVEAL_W = "2027-W01";
let sent = 0; const sentTags = {};
// Cada notificação pertence a uma rubrica (pela tag) e respeita o interruptor dessa rubrica nas definições de cada um.
const catOf = tag => { const t = String(tag || ""); return t.startsWith("imp-") ? "imp" : t.startsWith("esc-") ? "esc" : t.startsWith("cant-") ? "cant" : t.startsWith("trib-") ? "trib" : t.startsWith("pf-") ? "pf" : (t.startsWith("idea-") || t.startsWith("portal")) ? "ideas" : null; };
// As notificações desta execução ficam em fila e saem no fim: se houver várias para a mesma pessoa, vai uma só que junta tudo.
const OUTQ = {};
async function send(key, payload) {
  if (DRY || !VAPID_PRIVATE) return; const push = reads[key]?.push; if (!push) return; const cat = catOf(payload.tag);
  if (cat && push.prefs?.[cat] === false) return; if ((!cat || cat === "cant") && push.prefs?.messages === false) return;
  const q = OUTQ[key] = OUTQ[key] || []; const i = q.findIndex(x => x.tag && x.tag === payload.tag); if (i >= 0) q[i] = payload; else q.push(payload);
}
async function pushNow(key, payload) { const push = reads[key]?.push; if (!push) return;
  for (const [h, sub] of Object.entries(push.subs || {})) {
    try { await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify(payload), { TTL: 86400 }); sent++; const tg = String(payload.tag || "sem-tag").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 30); sentTags[tg] = (sentTags[tg] || 0) + 1; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await db.doc("reads/" + key).update({ [`push.subs.${h}`]: FieldValue.delete() }).catch(() => {}); }
  } }
async function flushSends() { for (const [key, q] of Object.entries(OUTQ)) { if (!q.length) continue;
    const payload = q.length === 1 ? q[0] : { title: `🔔 ${q.length} novidades nos Pês`, body: q.map(x => x.title).join(" · ").slice(0, 230), tag: "pes-varios", url: q[0].url };
    await pushNow(key, payload); } }


// ── 💡 Portal da Criatividade: as ideias de rubrica (reads/{k}.ideas) vão para a caixa do criador da app ──
if (!DRY) { const ownerKey = (await db.doc("config/app").get()).data()?.ownerKey; if (ownerKey) { const box = reads[ownerKey]?.ideasInbox || {}; let nNew = 0, last = null;
  for (const [k, r] of Object.entries(reads)) for (const [id, x] of Object.entries(r?.ideas || {})) { if (!x || !x.name || box[k + "_" + id]) continue;
    const it = { from: k, name: String(x.name).slice(0, 80), desc: String(x.desc || "").slice(0, 2000), gid: x.gid || null, at: x.at || Date.now() };
    await db.doc("reads/" + ownerKey).set({ ideasInbox: { [k + "_" + id]: it } }, { merge: true }); box[k + "_" + id] = it; nNew++; last = it; }
  if (nNew) await send(ownerKey, { title: nNew === 1 ? `💡 Nova ideia de rubrica: ${last.name}` : `💡 ${nNew} ideias novas de rubrica`, body: nNew === 1 ? `Sugerida por ${first(last.from)}. Vê no Portal da Criatividade.` : "Vê no Portal da Criatividade.", tag: "portal", url: `./?g=${last.gid || ""}&t=rubricas&portal=1` }); } }

// ── perguntas do Anfitrião (❓): rodam entre 4 tipos e não se repetem por grupo até se esgotarem ──
const rnd = n => Math.floor(Math.random() * n);
const pick = (n, used) => { const free = [...Array(n).keys()].filter(i => !used.includes(i)); const pool = free.length ? free : [...Array(n).keys()]; return pool[rnd(pool.length)]; };
const QTYPES = [["P", PHILO.map(t => t[0])], ["R", ROUTINE.map(t => t[0])], ["F", PREF], ["M", PROV]];
// sem repetir: a mesma pessoa nunca recebe a mesma pergunta duas vezes (até esgotar o banco) e, no grupo, evita-se repetir até passarem todas
function freshIdx(len, used, mine) { let c = [...Array(len).keys()].filter(i => !mine.includes(i) && !used.includes(i)); if (!c.length) c = [...Array(len).keys()].filter(i => !mine.includes(i)); return c[rnd(c.length)]; }
function hostUsed(gs, host, k, len) { const H = (gs.qh = gs.qh || {})[host] = gs.qh[host] || {}; let m = H[k] || []; if (m.length >= len) m = []; H[k] = m; return H; }
function nextQ(gs, n, host) { const [k, arr] = QTYPES[n % QTYPES.length]; const key = "used" + k; let used = gs[key] || []; if (used.length >= arr.length) used = [];
  const H = hostUsed(gs, host || "?", k, arr.length); const i = freshIdx(arr.length, used, H[k]); gs[key] = [...used, i]; H[k] = [...H[k], i]; return { qk: k + i, text: arr[i] }; }
function nextQuiz(gs, host) { let used = gs.usedQuiz || []; if (used.length >= QUIZ.length) used = []; const H = hostUsed(gs, host || "?", "Z", QUIZ.length); const i = freshIdx(QUIZ.length, used, H.Z); gs.usedQuiz = [...used, i]; H.Z = [...H.Z, i]; return i; }
async function say(cid, msg, last) { const at = Date.now(); if (DRY) { console.log("[simulação] mensagem", msg.sec, msg.kind || ""); return; }
  await db.collection(`chats/${cid}/msgs`).add({ from: BOT, at, ...msg }); if (last) await db.doc("chats/" + cid).update({ lastAt: at, lastText: last.slice(0, 140), lastFrom: BOT }); }
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };

async function revealAll(cid, chat, gs, msgs) {
  msgs = msgs || (await db.collection(`chats/${cid}/msgs`).orderBy("at", "asc").get()).docs.map(d => ({ id: d.id, ...d.data() }));
  const z = msgs.filter(m => m.sec === "quiz"); const others = (chat.members || []).filter(k => k !== chat.host); gs.quiz = gs.quiz || {}; let n = 0;
  for (const vote of z.filter(m => m.kind === "vote" && m.from === BOT)) { const qi = vote.qi; if (z.some(m => m.kind === "reveal" && m.qi === qi)) continue;
    const sol = gs.quiz[cid + ":" + qi]; if (!sol) continue;
    const guesses = {}; z.filter(m => m.kind === "guess" && m.qi === qi && others.includes(m.from)).forEach(m => { guesses[m.from] = m.opt; });
    await say(cid, { sec: "quiz", kind: "reveal", qi, text: vote.text, opts: vote.opts, correct: sol.correct, answer: sol.answer, guesses }); n++; }
  if (n) console.log(`Revelações no fim do cantinho: ${n}.`);
}

const newSt = { ...st };
for (const [gid, g0] of Object.entries(groups)) {
  const g = { id: gid, ...g0 }; const mem = g.members || []; if (mem.length < 2) continue;
  // (o cantinho, o tribunal e o resto continuam depois da Gala: a época só fecha para as votações)
  const gs = newSt[gid] = { round: [], ...(st[gid] || {}) }; gs.round = [...(gs.round || gs.cycle || [])];
  const url = c => `./?g=${gid}&t=gap&c=${c}`;
  const pv = prevWeek(wkV); const eligible = mem.filter(k => weekComplete(gid, k, pv) || weekComplete(gid, k, wkV)); // quem completou a última votação fechada, ou já completou a desta semana

  // 0) o cantinho antigo do Manel (semanal) passa a ser o período 0
  const legacy = `cant-${gid}-2026-W48`; const lg = (await db.doc("chats/" + legacy).get()).data();
  if (lg && lg.period === undefined && !DRY) { await db.doc("chats/" + legacy).update({ period: 0, endsAt: periodEndMs(0) }); if (!gs.round.includes(lg.host)) gs.round.push(lg.host); }
  const cidOf = p => p === 0 && lg ? legacy : `cant-${gid}-p${p}`;

  // 0b) cantinhos antigos: quem votou (semana passada ou já esta) vê todos, de sempre; quem não votou não vê nenhum (a pessoa de cada cantinho vê sempre o seu)
  const accKey = [...eligible].sort().join(",") + "|" + period;
  if (!DRY && gs.accKey !== accKey) { gs.accKey = accKey; const allC = await db.collection("chats").where("groupId", "==", gid).where("type", "==", "cantinho").get();
    for (const d of allC.docs) { if (d.id === cidOf(period)) continue; const c = d.data(); const want = [...new Set([...eligible, c.host])].filter(k => mem.includes(k));
      if (JSON.stringify([...(c.members || [])].sort()) !== JSON.stringify([...want].sort())) await d.ref.update({ members: want }); } }

  // 1) fechar o período anterior: avisar que há resumo
  const prevCid = cidOf(period - 1); if (period > 0 && !(gs.closed || []).includes(prevCid)) {
    const pc = (await db.doc("chats/" + prevCid).get()).data();
    if (pc) { await revealAll(prevCid, pc, gs); if (!DRY) await db.doc("chats/" + prevCid).update({ closed: true });
      // quem esteve um cantinho inteiro sem dar sinal de vida recebe uma mensagem de pena em vez do aviso normal
      const pm = (await db.collection(`chats/${prevCid}/msgs`).get()).docs.map(d => d.data()); const ph = first(pc.host);
      const active = k => pm.some(m => m.from === k || (m.rx && m.rx[k]) || (m.reacts && m.reacts[k])) || !!reads[k]?.cantQ?.[prevCid];
      const SAD = [[`🥀 O cantinho do ${ph} sentiu a tua falta`, `48 horas à tua espera e nem um “olá”. O ${ph} ficou a olhar para a porta… Já há cantinho novo: aparece, vá 🫂`],
        [`🦗 No cantinho do ${ph} só se ouviam grilos`, "Passou um cantinho inteiro e nem uma palavra tua. Sentimos a tua falta 💔 O próximo está à tua espera."],
        ["🫥 O cantinho esteve tão só sem ti", `O ${ph} guardou-te uma cadeira durante dois dias. Ficou vazia. Não faças isso ao próximo 🥲`],
        ["🕯️ Acendemos uma vela por ti", `O cantinho do ${ph} acabou e tu nem passaste por lá. Sentimos a tua falta… volta para o próximo 🫶`]];
      let nSad = 0;
      for (const k of pc.members || []) { if (k !== pc.host && !active(k)) { const [title, body] = SAD[Math.floor(Math.random() * SAD.length)]; nSad++;
          await send(k, { title, body, tag: "cant-sum-" + prevCid, url: url(prevCid) + "&sum=1" }); continue; }
        await send(k, { title: `🛋️ O ${pc.name} terminou`, body: "Vê o resumo: quanto o grupo o conhece, quem acertou mais e todas as respostas 📋", tag: "cant-sum-" + prevCid, url: url(prevCid) + "&sum=1" }); }
      if (nSad) console.log(`${g.name}: ${nSad} sem atividade no cantinho que acabou.`); }
    gs.closed = [...(gs.closed || []).slice(-30), prevCid];
  }

  // (uma vez) histórico: o que cada anfitrião já respondeu nos cantinhos anteriores, para nunca lhe repetir perguntas
  if (!DRY && !gs.qhSeeded) { gs.qh = gs.qh || {}; const cs = (await db.collection("chats").where("groupId", "==", gid).get()).docs.filter(d => d.data().type === "cantinho");
    for (const d of cs) { const host = d.data().host; if (!host) continue; const ms = (await db.collection(`chats/${d.id}/msgs`).where("from", "==", BOT).get()).docs.map(x => x.data());
      const H = gs.qh[host] = gs.qh[host] || {}; for (const m of ms) { if (m.q && /^[PRFM]\d+$/.test(m.qk || "")) { const k = m.qk[0], i = +m.qk.slice(1); H[k] = [...new Set([...(H[k] || []), i])]; } if (m.kind === "ask" && Number.isInteger(m.qi)) H.Z = [...new Set([...(H.Z || []), m.qi])]; } }
    gs.qhSeeded = Date.now(); console.log(`Histórico de perguntas: ${cs.length} cantinhos.`); }
  // 2) abrir o cantinho deste período
  const cid = cidOf(period); const ref = db.doc("chats/" + cid); let chat = (await ref.get()).data();
  if (!chat) {
    let pool = eligible.filter(k => !gs.round.includes(k)); if (!pool.length) { const lastH = gs.round[gs.round.length - 1]; gs.round = []; pool = eligible.length > 1 ? eligible.filter(k => k !== lastH) : eligible; } // ronda nova quando já passaram todos
    const host = pool.length ? pool[rnd(pool.length)] : null;
    if (!host) { console.log(`${g.name}: ninguém com acesso para o cantinho.`); continue; }
    gs.round.push(host);
    const members = [...new Set([...eligible, host])];
    chat = { groupId: gid, type: "cantinho", host, period, week: wkV, endsAt: periodEndMs(period), name: `Cantinho do ${first(host)}`, members, createdBy: BOT, createdAt: Date.now(), lastAt: null, lastText: "", lastFrom: null };
    console.log(`${g.name}: cantinho aberto (período ${period}, ${members.length} com acesso).`);
    if (!DRY) await ref.set(chat);
    const q0 = nextQ(gs, 0, host); const z = nextQuiz(gs, host);
    await say(cid, { sec: "q", q: true, qk: q0.qk, text: `Bem-vindo ao cantinho, ${first(host)} 🛋️ Durante 2 dias o espaço é teu. Primeira pergunta: ${q0.text}` });
    await say(cid, { sec: "quiz", kind: "ask", qi: z, text: QUIZ[z][0], choices: QUIZ[z][1] }, `🛋️ É a vez do ${first(host)} no cantinho!`);
    for (const k of members) await send(k, k === host
      ? { title: "🛋️ É a tua vez no cantinho!", body: "Durante 2 dias o cantinho é teu: pensamentos, perguntas e o grupo vai tentar adivinhar as tuas respostas 🎯", tag: "cant-" + cid, url: url(cid) }
      : { title: `🛋️ Novo cantinho: é a vez do ${first(host)}!`, body: `Vai às Rubricas: durante 2 dias vais poder ler o ${first(host)} e adivinhar as respostas dele 🎯`, tag: "cant-" + cid, url: url(cid) });
    for (const k of mem) if (!members.includes(k)) await send(k, { title: `🔒 Há um cantinho novo no ${g.name}`, body: `É a vez do ${first(host)}… mas tu não votaste e ficas de fora 😬`, tag: "cant-" + cid, url: `./?g=${gid}&t=rubricas` });
    if (DRY) continue;
  }
  if (chat.closed) continue;
  { // quem tem acesso acompanha a última votação fechada (muda ao domingo às 21:00, a meio do cantinho)
    const want = [...new Set([...eligible, chat.host])]; const add = want.filter(k => !(chat.members || []).includes(k)), rem = (chat.members || []).filter(k => !want.includes(k));
    if (!DRY && (add.length || rem.length)) { chat.members = want; await ref.update({ members: want }); console.log(`${g.name}: acesso ao cantinho atualizado (+${add.length} −${rem.length}).`);
      for (const k of add) await send(k, { title: `🛋️ Já tens acesso ao ${chat.name}`, body: "Votaste na semana: entra e participa 🙌", tag: "cant-" + cid, url: url(cid) }); } }
  if (!DRY && chat.endsAt !== periodEndMs(period)) { chat.endsAt = periodEndMs(period); await ref.update({ endsAt: chat.endsAt }); } // muda às 20:00
  const host = chat.host; const others = (chat.members || []).filter(k => k !== host);
  // mensagens do cantinho: guardadas no estado do servidor e lidas só as novas (poupa leituras da base de dados; leitura completa de 2 em 2 horas)
  let msgs; { const mc = gs.mc && gs.mc.cid === cid && Date.now() - (gs.mc.full || 0) < 2 * 3600e3 ? gs.mc : null;
    if (mc) { const since = (mc.upto || 0) - 10 * 60e3; const have = new Map(mc.list.map(m => [m.id, m]));
      (await db.collection(`chats/${cid}/msgs`).where("at", ">", since).get()).docs.forEach(d => have.set(d.id, { id: d.id, ...d.data() }));
      msgs = [...have.values()].sort((a, b) => (a.at || 0) - (b.at || 0)); }
    else msgs = (await db.collection(`chats/${cid}/msgs`).orderBy("at", "asc").get()).docs.map(d => ({ id: d.id, ...d.data() }));
    gs.mc = { cid, full: mc ? mc.full : Date.now(), upto: Math.max(0, ...msgs.map(m => m.at || 0)), list: msgs };
    if (JSON.stringify(gs.mc).length > 500e3) delete gs.mc; } // grande demais para guardar: lê tudo na próxima vez
  const sec = m => m.sec || (m.from === BOT ? "q" : "q");

  // 3) notificações: publicações novas da pessoa do cantinho (pensamentos e respostas)
  const seen = gs.seen?.[cid] || 0; const fresh = msgs.filter(m => m.from === host && m.at > seen && (sec(m) === "pens" || sec(m) === "q") && m.text);
  if (fresh.length) {
    const m = fresh[fresh.length - 1];
    for (const k of others) await send(k, { title: `🛋️ ${chat.name}`, body: `${sec(m) === "pens" ? "💭" : "❓"} ${first(host)}: ${m.text}`.slice(0, 160) + (fresh.length > 1 ? ` (+${fresh.length - 1})` : ""), tag: "cant-" + cid, url: url(cid) });
    const fomo = gs.fomo?.day === today ? gs.fomo.list || [] : [];
    for (const k of mem) if (!(chat.members || []).includes(k) && !fomo.includes(k)) { fomo.push(k); await send(k, { title: `🔒 Há novidades no ${chat.name}`, body: `O ${first(host)} escreveu no cantinho… e tu não podes ler 😬 Vota esta semana para entrares no próximo.`, tag: "cant-fomo-" + gid, url: `./?g=${gid}&t=gap` }); }
    gs.fomo = { day: today, list: fomo };
  }
  gs.seen = { ...(gs.seen || {}), [cid]: Math.max(seen, ...msgs.filter(m => m.from === host).map(m => m.at)) };

  // 3b) ❓ perguntas do grupo: cada membro pode deixar UMA pergunta anónima por cantinho (reads/{k}.cantQ[cid], privado).
  //     Vão para a caixa privada da pessoa do cantinho, sem autor. Só aparecem no chat se ela escolher responder;
  //     nesse caso a pergunta do Anfitrião que estava à espera é saltada e a seguinte vem depois.
  gs.cq = gs.cq || {}; const cq = gs.cq[cid] = gs.cq[cid] || {}; let cqPosted = false;
  if (!DRY && Date.now() < chat.endsAt - 15 * 60e3) { let nNew = 0;
    for (const k of others) { const q = reads[k]?.cantQ?.[cid]; if (!q || !q.text || cq[k]) continue;
      const id = "q" + Math.random().toString(36).slice(2, 10); cq[k] = id; nNew++;
      await db.doc("reads/" + host).set({ cantInbox: { [cid]: { [id]: { text: String(q.text).slice(0, 300), at: Date.now() } } } }, { merge: true }); }
    if (nNew) await send(host, { title: nNew === 1 ? "📬 Tens uma pergunta anónima no teu cantinho" : `📬 Tens ${nNew} perguntas anónimas no teu cantinho`, body: "Se quiseres, responde a uma em vez da pergunta do Anfitrião.", tag: "cant-cq-" + cid, url: url(cid) });
    const hp = reads[host]?.cantPick?.[cid]; const box = reads[host]?.cantInbox?.[cid] || {};
    if (hp && hp.id && box[hp.id] && !box[hp.id].used && !(gs.cqUsed || []).includes(cid + ":" + hp.id)) {
      gs.cqUsed = [...(gs.cqUsed || []), cid + ":" + hp.id];
      const qMsgs0 = msgs.filter(m => sec(m) === "q"); const pend = qMsgs0[qMsgs0.length - 1];
      if (pend && pend.from === BOT && pend.q && !pend.skipped && !/^Bem-vindo ao cantinho/.test(pend.text || "")) { await db.doc(`chats/${cid}/msgs/${pend.id}`).update({ skipped: true }); pend.skipped = true; } // a pergunta do Anfitrião passa para a seguinte
      await say(cid, { sec: "q", q: true, member: true, text: "📬 Pergunta anónima do grupo: " + box[hp.id].text });
      await db.doc("reads/" + host).update(new FieldPath("cantInbox", cid, hp.id, "used"), true); cqPosted = true;
      const author = Object.keys(cq).find(k => cq[k] === hp.id);
      if (author) { await db.doc("reads/" + author).update(new FieldPath("cantQ", cid, "used"), true);
        await send(author, { title: `📬 O ${first(host)} vai responder à tua pergunta!`, body: "Continua anónima: ninguém sabe que foste tu 🤫", tag: "cant-cq-" + cid, url: url(cid) }); }
    }
  }

  // 4) ❓ perguntas: a cada resposta, uma pergunta nova (tipo diferente)
  const qMsgs = msgs.filter(m => sec(m) === "q"); const lastQ = qMsgs[qMsgs.length - 1];
  if (!cqPosted && lastQ && lastQ.from === host && Date.now() < chat.endsAt - 15 * 60e3) {
    const n = qMsgs.filter(m => m.from === BOT && m.q).length; const q = nextQ(gs, n, host);
    await say(cid, { sec: "q", q: true, qk: q.qk, text: q.text });
    await send(host, { title: "🛋️ Nova pergunta no teu cantinho", body: q.text.slice(0, 140), tag: "cant-host-" + cid, url: url(cid) });
  }

  // 5) 🎯 quanto conheces: pergunta → resposta secreta → 4 opções → votos; tudo se revela no fim do cantinho
  const z = msgs.filter(m => sec(m) === "quiz"); const asks = z.filter(m => m.kind === "ask"); const cur = asks[asks.length - 1];
  if (!cur && Date.now() < chat.endsAt - 2 * 3600e3) { const n0 = nextQuiz(gs, host); // cantinhos antigos sem 🎯: arranca agora
    await say(cid, { sec: "quiz", kind: "ask", qi: n0, text: QUIZ[n0][0], choices: QUIZ[n0][1] });
    await send(host, { title: "🎯 Novo no teu cantinho: quanto te conhecem?", body: `${QUIZ[n0][0]} Responde em segredo, o grupo vai tentar adivinhar.`, tag: "cant-host-" + cid, url: url(cid) }); }
  if (cur) {
    const qi = cur.qi; const answered = z.find(m => m.kind === "answered" && m.qi === qi && m.from === host);
    const vote = z.find(m => m.kind === "vote" && m.qi === qi && m.from === BOT); const reveal = z.find(m => m.kind === "reveal" && m.qi === qi);
    gs.quiz = gs.quiz || {};
    if (answered && !vote) {
      const secret = ((await db.doc("reads/" + host).get()).data()?.quizAns?.[cid]?.[qi] || "").toString().trim().slice(0, 60);
      if (secret) {
        const others3 = shuffle(QUIZ[qi][1].filter(o => o.toLowerCase() !== secret.toLowerCase())).slice(0, 3); const opts = shuffle([secret, ...others3]);
        gs.quiz[cid + ":" + qi] = { correct: opts.indexOf(secret), answer: secret };
        await say(cid, { sec: "quiz", kind: "vote", qi, text: QUIZ[qi][0], opts }, `🎯 ${QUIZ[qi][0]}`);
        for (const k of others) await send(k, { title: `🎯 Quanto conheces o ${first(host)}?`, body: `${QUIZ[qi][0]} O ${first(host)} já respondeu em segredo. Adivinha!`, tag: "cant-quiz-" + cid, url: url(cid) });
      }
    }
    // próxima pergunta logo a seguir (as revelações ficam todas para o fim do cantinho)
    const nAsks = asks.length;
    if (vote && nAsks < 15 && Date.now() < chat.endsAt - 2 * 3600e3) { const n = nextQuiz(gs, host); await say(cid, { sec: "quiz", kind: "ask", qi: n, text: QUIZ[n][0], choices: QUIZ[n][1] });
      await send(host, { title: "🎯 Nova pergunta: quanto te conhecem?", body: `${QUIZ[n][0]} Responde em segredo, o grupo vai tentar adivinhar.`, tag: "cant-host-" + cid, url: url(cid) }); }
  }
  // 5b) 🥶 quem está no cantinho parado há 24 h (sem escrever, responder nem jogar nada) → notificação com piada para todos
  if (!DRY) { const lastHost = Math.max(ms(chat.createdAt) || 0, ...msgs.filter(m => m.from === host).map(m => ms(m.at) || 0)); gs.cold = gs.cold || {};
    if (lastHost && Date.now() - lastHost >= 24 * 3600e3 && Date.now() < chat.endsAt - 60 * 60e3 && gs.cold[cid] !== lastHost) { gs.cold[cid] = lastHost; const h = first(host);
      const J = [[`🥶 O ${h} está a apanhar frio no cantinho`, "Há 24 horas que não dá sinal de vida. Alguém lhe leve um cobertor 🧣"],
        ["🛋️ Cantinho parado há 24 horas", `O ${h} sentou-se no cantinho e adormeceu. Alguém o acorde 😴`],
        [`🕸️ Há teias de aranha no cantinho do ${h}`, "Um dia inteiro sem uma palavra. Já só fala com o candeeiro 💡"],
        ["🧊 Alerta de congelamento!", `O ${h} está parado no cantinho há 24 horas e já se vê a respiração dele. Vão lá aquecê-lo 🔥`]];
      const [title, body] = J[Math.floor(Math.random() * J.length)];
      for (const k of chat.members || []) await send(k, { title, body, tag: "cant-cold-" + cid, url: url(cid) }); console.log(`${g.name}: cantinho parado há 24 h, aviso enviado.`); } }

  // no fim do período, revela tudo (o resumo é calculado a partir daqui)
  if (Date.now() >= chat.endsAt - 5 * 60e3) await revealAll(cid, chat, gs, msgs);

  // 6) contadores públicos (só números) para o ecrã de quem está de fora
  if (!DRY) { const posts = msgs.filter(m => m.from === host && (sec(m) === "pens" || sec(m) === "q")).length; const prevC = g.cant || {};
    if (prevC.period !== period || prevC.answers !== posts || prevC.inside !== (chat.members || []).length)
      await db.doc("groups/" + gid).update({ cant: { week: wkV, period, answers: posts, inside: (chat.members || []).length } }); }
}
// ── 🐢 Quem estava de fora (não votou na semana passada) e já completou a votação desta semana: volta a ver tudo
//    e o grupo recebe um aviso irónico a dar-lhe as boas-vindas. Uma vez por pessoa e por semana.
if (!DRY) { const EA = newSt.early = newSt.early || {};
  for (const [gid, g] of Object.entries(groups)) { const mem = g.members || []; if (mem.length < 2) continue; const pv = prevWeek(wkV);
    const seen = EA[gid] = (EA[gid] && EA[gid].w === wkV) ? EA[gid] : { w: wkV, k: [] };
    for (const k of mem) { if (seen.k.includes(k) || weekComplete(gid, k, pv) || !weekComplete(gid, k, wkV)) continue; seen.k.push(k); const n = first(k);
      const J = [[`🐢 O ${n} chegou atrasado… mas chegou!`, `Faltou à semana passada, mas já votou nesta e voltou a entrar. Sentimos a tua falta, ${n} 🫶`],
        ["🚪 Olhem quem bateu à porta!", `O ${n} esteve uma semana de castigo, mas já votou e está de volta. Mais vale tarde do que nunca 🐌 Sentimos a tua falta!`],
        ["🕰️ Atrasado, mas conta!", `O ${n} perdeu o comboio da semana passada, mas já apanhou o desta. Bem-vindo de volta, fizeste-nos falta 🥲`],
        [`🧳 O filho pródigo regressou`, `O ${n} andou desaparecido uma semana, mas já votou e está outra vez cá dentro. Até nos vieram as lágrimas aos olhos 🥹`]];
      const [title, body] = J[Math.floor(Math.random() * J.length)]; const url = `./?g=${gid}&t=epoca`;
      for (const o of mem) if (o !== k) await send(o, { title, body, tag: "early-" + k, url });
      await send(k, { title: "🔓 Estás de volta!", body: "Votaste já nesta semana e desbloqueaste tudo: o resumo da semana passada, o cantinho, o tribunal e o Preferias Flash.", tag: "early-" + k, url });
      console.log(`${g.name}: alguém desbloqueou a meio da semana.`); } } }

// ── ⚡ Preferias Flash: um dilema por dia, lançado às 21:30 (Lisboa) e aberto até ao lançamento seguinte.
//    No lançamento saem os resultados do dilema anterior (na app, só para quem jogou). Notifica todos os membros.
//    Às 20:30 lembra quem ainda não jogou o dilema que está a acabar.
{ const PF_DAY0 = "2026-11-23"; const d0 = new Date(lxNow); const mins = d0.getUTCHours() * 60 + d0.getUTCMinutes(); const todayL = d0.toISOString().slice(0, 10);
  const addD = (s, n) => new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10) + n)).toISOString().slice(0, 10);
  const ed = mins >= 21 * 60 + 30 ? todayL : addD(todayL, -1); const prevEd = addD(ed, -1);
  const played = (k, e) => !!votes[k]?.weeks?.[weekOf(e)]?.["pf:" + e];
  const pf = newSt.pf || {};
  if (ed >= PF_DAY0 && pf.launched !== ed && mins >= 21 * 60 + 30 && mins < 23 * 60 + 59) {
    for (const [gid, g] of Object.entries(groups)) { const mem = g.members || []; if (mem.length < 2) continue;
      if ((g.galas || []).some(d => d < today && weekOf(d) === wk && !(SEASON_START_W[d] && SEASON_START_W[d] <= wk))) continue;
      const pv = prevWeek(wkV); const url = `./?g=${gid}&t=rubricas`;
      for (const k of mem) { const can = weekComplete(gid, k, pv) || weekComplete(gid, k, wkV); const hadPrev = prevEd >= PF_DAY0;
        await send(k, !can ? { title: "⚡ Saiu o Preferias Flash de hoje", body: "Toda a gente já está a escolher… menos tu 🔒 Quem não completou a votação não joga.", tag: "pf-" + ed, url }
          : { title: "⚡ Saiu o Preferias Flash de hoje!", body: hadPrev ? (played(k, prevEd) ? "Dilema novo, e já saíram os resultados de ontem 👀" : "Dilema novo. Os resultados de ontem já saíram, mas não jogaste, por isso não os vês 😏") : "Um dilema novo todos os dias às 21:30. Amanhã à mesma hora saem os resultados (só para quem jogou) 😏", tag: "pf-" + ed, url }); }
    }
    pf.launched = ed; console.log("Preferias Flash lançado.");
  }
  if (ed >= PF_DAY0 && pf.reminded !== ed && mins >= 20 * 60 + 30 && mins < 21 * 60 + 30) {
    for (const [gid, g] of Object.entries(groups)) { const mem = g.members || []; if (mem.length < 2) continue; const pv = prevWeek(wkV);
      const can = mem.filter(k => weekComplete(gid, k, pv) || weekComplete(gid, k, wkV)); const done = can.filter(k => played(k, ed));
      for (const k of can.filter(k => !played(k, ed))) await send(k, { title: "⚡ O Preferias Flash fecha às 21:30", body: `Já jogaram ${done.length} de ${can.length}. Se não jogares, não vês o que a malta escolheu 👀`, tag: "pf-" + ed, url: `./?g=${gid}&t=rubricas` });
    }
    pf.reminded = ed;
  }
  newSt.pf = pf;
}
// ── ⚖️ Tribunal do Sr. Sid (semana de votação: abre domingo às 21:00, horas de Lisboa):
//    casos de domingo 21:00 até terça 17:00 (anónimos para todos, incluindo o Meritíssimo). Os casos não escolhidos ficam para sempre:
//    em cada semana o Meritíssimo escolhe UM caso, desta semana ou de semanas anteriores ainda por julgar.
//    → o arguido tem 24 h para a defesa (só o Meritíssimo a lê; é publicada com o veredicto) → veredicto até quinta 20:00
//    → votos 👏/🔁 até sexta 20:00, secretos (só o Meritíssimo vê números e nomes); sem recurso, tudo público às 20:00 de sexta;
//    com recurso, só se anuncia o recurso e os votos saem com a decisão do recurso (até domingo 21:00). Registo de penas e finos.
//    Tudo o que os membros escrevem fica no seu reads/{key} (privado); só este script publica em groups/{id}.trib.
if (!DRY) { const TR = newSt.trib = newSt.trib || {};
  const loc = t => t + lxOff(t);
  const times = W => { const m = weekMonday(W); const monL = Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), m.getUTCDate());
    return { monL, openAt: monL - 3 * 3600e3, subEnd: monL + 864e5 + 17 * 3600e3, pickEnd: W === "2026-W50" ? monL + 2 * 864e5 + 12 * 3600e3 /* semana 50: base de dados bloqueada na terça, escolha até quarta às 12:00 */ : monL + 864e5 + 21 * 3600e3, verdEnd0: monL + 3 * 864e5 + 20 * 3600e3, rxEnd: monL + 4 * 864e5 + 20 * 3600e3, appEnd: monL + 6 * 864e5 + 21 * 3600e3 }; };
  const MER = "Meritíssimo Sr. Sid"; const no3 = (n, y) => `${String(n).padStart(3, "0")}/${y}`;
  const fmtL = tL => { const d = new Date(tL); return `${["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"][d.getUTCDay()]} às ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`; };
  for (const [gid, g] of Object.entries(groups)) { const mem = g.members || []; if (mem.length < 3) continue;
    const sid = (await db.doc("config/app").get()).data()?.sidKey || mem.find(k => /^sid\b/i.test(people[k]?.name || "")); if (!sid) continue;
    const url = `./?g=${gid}&t=rubricas&trib=1`;
    const T = g.trib || {}; const pub = { year: T.year || +wkV.slice(0, 4), seq: T.seq || 0, cur: T.cur || null, hist: T.hist || [], pens: T.pens || [], tried: T.tried || [], sid };
    let changed = !g.trib || !T.tried;
    if (pub.cur?.caseId && !pub.tried.includes(pub.cur.caseId) && pub.cur.status !== "none") { pub.tried.push(pub.cur.caseId); changed = true; } // casos já levados a julgamento
    const ts = TR[gid] = TR[gid] || {};
    const sidRd = reads[sid]?.trib || {};
    // arquivo: completa os processos antigos (antes de o arquivo existir) com a acusação, a sentença, a defesa e o recurso, a partir da caixa do Meritíssimo
    pub.hist = pub.hist.map(h => { if (h.desc !== undefined) return h; const ib = Object.values(sidRd.inbox || {}).find(x => x && x.gid === gid && x.title === h.title && x.accused === h.accused);
      const v = sidRd.verdict?.[gid]?.[h.w]; const dfs = sidRd.defense?.[gid + "_" + h.w]; const ap = sidRd.appeal?.[gid]?.[h.w]; changed = true;
      return { ...h, desc: ib?.desc || "", text: v?.text || "", defense: dfs ? (dfs.text || "") : null, first: v?.result || null, appeal: ap ? { decision: ap.decision, text: ap.text || "" } : null }; });
    // caixa do Meritíssimo: nunca mostra quem acusou; se o autor retirar um caso ainda por julgar, sai da caixa
    // anonimato total: na caixa do Meritíssimo os casos têm um código ao calhas (sem hora, sem autor); a ligação ao caso original só existe aqui, no estado do servidor
    ts.map = ts.map || {}; const rid = () => "k" + Math.random().toString(36).slice(2, 12);
    const inbox = { ...(sidRd.inbox || {}) }; const authorOf = id => { const src = ts.map[id] || id; return mem.find(k => reads[k]?.trib?.sub?.[src]); };
    for (const [id, c] of Object.entries(inbox)) { if (!c) { delete inbox[id]; continue; }
      if ("from" in c) { delete c.from; await db.doc("reads/" + sid).update(new FieldPath("trib", "inbox", id, "from"), FieldValue.delete()); }
      if (c.gid === gid && !ts.map[id] && !pub.tried.includes(id) && pub.cur?.caseId !== id) { // casos antigos com código que revelava a hora: novo código, sem hora
        const nid = rid(); ts.map[nid] = id; const nc = { ...c, at: 0 }; delete inbox[id]; inbox[nid] = nc;
        await db.doc("reads/" + sid).set({ trib: { inbox: { [nid]: nc } } }, { merge: true }); await db.doc("reads/" + sid).update(new FieldPath("trib", "inbox", id), FieldValue.delete()); continue; }
      if (c.gid === gid && !authorOf(id) && !pub.tried.includes(id) && pub.cur?.caseId !== id) { delete inbox[id]; await db.doc("reads/" + sid).update(new FieldPath("trib", "inbox", id), FieldValue.delete()); } }
    const step = async W => { const { monL, openAt, subEnd, pickEnd, verdEnd0, rxEnd, appEnd } = times(W); const hrL = (lxNow - monL) / 3600e3;
      const pv = prevWeek(W); const canBase = k => k === sid || weekComplete(gid, k, pv) || weekComplete(gid, k, W); const cur = pub.cur;
      const can = k => canBase(k) || (!!cur.accused && cur.accused === k); // o arguido entra sempre no seu processo, mesmo sem ter votado
      const allSend = async (pl, lockedPl, skip = []) => { for (const k of mem) if (!skip.includes(k)) await send(k, can(k) || !lockedPl ? pl : lockedPl); };
      const tw = ts[W] = ts[W] || {}; const key = gid + "_" + W;
      // 0) abre domingo às 21:00
      if (!tw.opened && lxNow >= openAt && lxNow < subEnd) { tw.opened = 1;
        for (const k of mem) await send(k, k === sid ? { title: "⚖️ O seu tribunal abriu, Meritíssimo", body: "Até terça às 17:00 o povo acusa. Depois escolhe o caso a julgar: desta semana ou de semanas anteriores.", tag: "trib-" + W, url }
          : can(k) ? { title: "⚖️ O Tribunal do Sr. Sid está aberto", body: `Até terça às 17:00, submete casos para o ${MER} julgar. É anónimo: ninguém sabe quem acusou, nem o Meritíssimo 🤫`, tag: "trib-" + W, url }
          : { title: "⚖️ O Tribunal do Sr. Sid está aberto", body: "A malta já está a acusar… menos tu, que não votaste 🔒", tag: "trib-" + W, url }); }
      if (!tw.lastCall && hrL >= 24 + 15 && lxNow < subEnd) { tw.lastCall = 1;
        for (const k of mem.filter(k => canBase(k) && k !== sid)) await send(k, { title: "⚖️ Últimas horas para acusar", body: `Os casos para o ${MER} fecham hoje às 17:00.`, tag: "trib-" + W, url }); }
      // 1) casos novos desta semana → caixa do Meritíssimo logo que são submetidos, com código ao calhas e sem hora
      //    (sem notificação a cada caso, para a hora do aviso não dar pistas sobre quem acusou)
      { const fresh = [];
        for (const k of mem) { if (k === sid) continue; const subs = reads[k]?.trib?.sub || {}; for (const [id, c] of Object.entries(subs)) {
          if (!c || c.gid !== gid || c.w !== W || Object.values(ts.map).includes(id) || inbox[id] || !canBase(k) || loc(c.at || 0) > subEnd + 60e3 || !mem.includes(c.accused) || !c.title) continue;
          fresh.push([id, { gid, w: W, title: String(c.title).slice(0, 120), desc: String(c.desc || "").slice(0, 8000), accused: c.accused, at: 0 }]); } }
        for (const [id, c] of fresh.sort(() => Math.random() - .5)) { const nid = rid(); ts.map[nid] = id; inbox[nid] = c; await db.doc("reads/" + sid).set({ trib: { inbox: { [nid]: c } } }, { merge: true }); } }
      const avail = Object.entries(inbox).filter(([id, c]) => c.gid === gid && c.w <= W && !pub.tried.includes(id));
      const weekCases = Object.entries(inbox).filter(([, c]) => c.gid === gid && c.w === W);
      if (!tw.sidCall && lxNow >= subEnd && lxNow < pickEnd && cur.status === "sub") { tw.sidCall = 1; const nOld = avail.filter(([, c]) => c.w < W).length;
        await send(sid, avail.length ? { title: `⚖️ ${avail.length} ${avail.length === 1 ? "caso aguarda" : "casos aguardam"} julgamento`, body: `${weekCases.length} desta semana${nOld ? ` e ${nOld} de semanas anteriores` : ""}. Escolha um até ${W === "2026-W50" ? "quarta às 12:00" : "às 21:00 de hoje"}, Meritíssimo.`, tag: "trib-sid-" + W, url }
          : { title: "⚖️ Semana sem casos", body: "Não há nenhum caso por julgar, Meritíssimo. Paz no reino.", tag: "trib-sid-" + W, url }); }
      if (!tw.sidLast && avail.length && cur.status === "sub" && lxNow >= pickEnd - 3600e3 && lxNow < pickEnd) { tw.sidLast = 1;
        await send(sid, { title: "⚖️ Falta 1 hora para escolher o caso", body: "A escolha fecha daqui a uma hora, Meritíssimo. Sem caso escolhido, não há julgamento esta semana.", tag: "trib-sid-" + W, url }); }
      // 1b) o Meritíssimo leva um caso a julgamento: fica visível para todos; o arguido tem 24 h para a defesa
      const pk = sidRd.pick?.[gid]?.[W];
      if (cur.status === "sub" && pk && inbox[pk.caseId] && inbox[pk.caseId].gid === gid && !pub.tried.includes(pk.caseId) && loc(pk.at || 0) <= pickEnd + 60e3) {
        const c = inbox[pk.caseId]; const now = Date.now();
        // a partir dos casos submetidos na semana 2027-W01: quando o caso é escolhido, fica a saber-se quem acusou (os casos mais antigos continuam anónimos)
        const accuser = String(c.w || "") >= TRIB_REVEAL_W ? authorOf(pk.caseId) || null : null;
        Object.assign(cur, { status: "trial", caseId: pk.caseId, caseW: c.w, title: c.title, desc: c.desc, accused: c.accused, accuser, trialAt: now, defEnd: now + 24 * 3600e3 }); pub.tried.push(pk.caseId); changed = true;
        await send(c.accused, { title: "⚖️ Foste levado a julgamento", body: `O ${MER} vai julgar “${c.title}”. Tens 24 horas para apresentar a tua defesa.`, tag: "trib-def-" + W, url });
        await allSend({ title: "⚖️ Há um caso em julgamento", body: `O ${MER} vai julgar “${c.title}”. Arguido: ${first(c.accused)}${accuser ? `, acusado por ${first(accuser)}` : ""}. Tem 24 horas para se defender.`, tag: "trib-" + W, url },
          { title: "⚖️ Há um caso em julgamento", body: "Toda a gente já sabe quem está no banco dos réus… menos tu 🔒", tag: "trib-" + W, url }, [c.accused]);
      }
      // pedido do Gonçalo (16/12/2026): defesa do Processo da semana 51 prolongada até quarta às 21:00; o resto fica igual
      if (W === "2026-W51" && cur.status === "trial" && cur.accused && !cur.defExt && Date.now() < Date.UTC(2026, 11, 16, 21)) { cur.defExt = 1; cur.defEnd = Date.UTC(2026, 11, 16, 21); tw.defOver = 0; tw.defRem = 1; changed = true;
        await send(cur.accused, { title: "⚖️ A tua defesa foi prolongada", body: `Tens até hoje às 21:00 para te defenderes. Depois disso, o ${MER} julga sem te ouvir.`, tag: "trib-def-" + W, url });
        await send(sid, { title: "⚖️ Prazo de defesa prolongado", body: "O arguido tem até hoje às 21:00 para se defender. A sentença continua até quinta às 20:00, Meritíssimo.", tag: "trib-sid-" + W, url });
        console.log("Tribunal: defesa prolongada."); }
      const verdEnd = cur.defEnd ? Math.max(verdEnd0, loc(cur.defEnd) + 2 * 3600e3) : verdEnd0; // a sentença nunca fecha antes de a defesa ter tido as suas 24 h (+2 h)
      // 1c) defesa: só o Meritíssimo a lê até ao veredicto
      if (cur.status === "trial" && cur.accused) { const d = reads[cur.accused]?.trib?.def?.[key];
        if (d && d.text && (d.at || 0) <= cur.defEnd + 60e3 && !tw.defCopied) { tw.defCopied = 1;
          await db.doc("reads/" + sid).set({ trib: { defense: { [key]: { text: String(d.text).slice(0, 8000), at: d.at } } } }, { merge: true });
          await send(sid, { title: "⚖️ O arguido apresentou defesa", body: "Leia-a antes de proferir a sentença, Meritíssimo.", tag: "trib-sid-" + W, url }); }
        if (!tw.defRem && !tw.defCopied && Date.now() >= cur.defEnd - 3 * 3600e3 && Date.now() < cur.defEnd) { tw.defRem = 1;
          await send(cur.accused, { title: "⚖️ Faltam 3 horas para a tua defesa", body: `Depois disso, o ${MER} julga sem te ouvir.`, tag: "trib-def-" + W, url }); }
        if (!tw.defOver && !tw.defCopied && Date.now() >= cur.defEnd + 60e3) { tw.defOver = 1;
          await send(sid, { title: "⚖️ O arguido não apresentou defesa", body: `Já pode proferir a sentença, Meritíssimo. Tem até ${fmtL(verdEnd)}.`, tag: "trib-sid-" + W, url }); } }
      // 2) veredicto (depois da defesa ou do fim do prazo); a defesa é publicada com ele
      const v = sidRd.verdict?.[gid]?.[W]; const defReady = tw.defCopied || (cur.defEnd ? Date.now() >= cur.defEnd : true);
      if (!cur.no && cur.status === "trial" && defReady && v && v.caseId === cur.caseId && loc(v.at || 0) <= verdEnd + 60e3 && (v.result === "cond" || v.result === "abs")) {
        pub.seq++; if (pub.year !== +W.slice(0, 4)) { pub.year = +W.slice(0, 4); pub.seq = 1; }
        const d = reads[cur.accused]?.trib?.def?.[key]; const defense = d && d.text && (d.at || 0) <= (cur.defEnd || 0) + 60e3 ? String(d.text).slice(0, 8000) : null;
        Object.assign(cur, { status: "verdict", no: no3(pub.seq, pub.year), result: v.result, text: String(v.text || "").slice(0, 8000), penalty: v.result === "cond" ? String(v.penalty || "").slice(0, 300) : "", at: Date.now(), defense, rx: {} });
        changed = true;
        await allSend({ title: `⚖️ Processo n.º ${cur.no}: ${v.result === "cond" ? "CONDENADO" : "ABSOLVIDO"}`, body: `O ${MER} proferiu sentença no caso “${cur.title}”. Lê a sentença e a defesa, e vota até sexta às 20:00.`, tag: "trib-" + W, url },
          { title: `⚖️ Há sentença no Processo n.º ${cur.no}`, body: "Toda a gente já sabe quem foi condenado… menos tu 🔒", tag: "trib-" + W, url });
      }
      if (cur.status === "sub" && !(pk && loc(pk.at || 0) <= pickEnd + 60e3) && lxNow >= pickEnd + 5 * 60e3) { cur.status = "none"; changed = true; // sem caso escolhido até terça às 21:00
        await allSend({ title: "⚖️ Semana sem julgamento", body: avail.length ? `O ${MER} não escolheu nenhum caso até às 21:00 de terça. Os casos ficam guardados para a próxima semana.` : "Não há nenhum caso por julgar. Que grupo tão exemplar 😇", tag: "trib-" + W, url }); }
      if (!cur.no && (cur.status === "sub" || cur.status === "trial") && lxNow >= verdEnd) {
        if (cur.caseId) pub.tried = pub.tried.filter(id => id !== cur.caseId); // não foi julgado: volta para a lista de casos por julgar
        cur.status = "none"; changed = true;
        await allSend({ title: "⚖️ Semana sem julgamento", body: avail.length ? `O ${MER} faltou à audiência. Os casos ficam guardados para a próxima semana.` : "Não há nenhum caso por julgar. Que grupo tão exemplar 😇", tag: "trib-" + W, url }); }
      // 3) votos secretos: só o Meritíssimo vê números e nomes (na sua caixa privada)
      if (cur.no && cur.status === "verdict") { let jf = 0; const rec = [], jfWho = [];
        for (const k of mem) { if (k === sid || !can(k)) continue; const r = reads[k]?.trib?.rx?.[key]; if (!r || loc(r.at || 0) > rxEnd) continue; if (r.v === "jf") { jf++; jfWho.push(k); } else if (r.v === "rec") rec.push(k); }
        tw.rec = rec; tw.jf = jf; const live = { jf, rec: rec.length, jfWho, recWho: rec };
        if (JSON.stringify(sidRd.rxLive?.[key] || null) !== JSON.stringify(live)) await db.doc("reads/" + sid).set({ trib: { rxLive: { [key]: live } } }, { merge: true });
        if (cur.rx && Object.keys(cur.rx).length) { cur.rx = {}; changed = true; }
        if (lxNow >= rxEnd) { tw.rxFinal = live;
          if (rec.length >= 3 && rec.length > jf) { cur.status = "appeal"; cur.rxFinal = live; changed = true; // o resultado da sondagem é público logo à sexta às 20:00, mesmo com recurso
            await allSend({ title: `⚖️ Processo n.º ${cur.no} vai a recurso!`, body: `O ${MER} decide até domingo às 21:00. Os votos já são públicos. Quem pediu recurso arrisca um fino 🍺`, tag: "trib-" + W, url });
            await send(sid, { title: "⚖️ Recurso aceite, Meritíssimo", body: "Mantém a sentença (e cobra finos) ou revê-a? Decida até domingo às 21:00.", tag: "trib-sid-" + W, url }); }
          else { cur.rxFinal = live; cur.status = "final"; cur.final = cur.result; changed = true;
            await allSend({ title: `⚖️ Processo n.º ${cur.no}: transitou em julgado`, body: (cur.result === "cond" ? "Sem recurso. A pena fica no registo até ser cumprida." : "Sem recurso. O réu sai em liberdade.") + " Os votos já são públicos.", tag: "trib-" + W, url }); }
        }
      }
      // 4) recurso: novo veredicto até domingo 21:00; os votos saem com a decisão
      if (cur.status === "appeal") { const a = sidRd.appeal?.[gid]?.[W]; const fin = tw.rxFinal || sidRd.rxLive?.[key] || null; if (fin && !cur.rxFinal) { cur.rxFinal = fin; changed = true; }
        if (a && loc(a.at || 0) <= appEnd + 60e3 && (a.decision === "keep" || a.decision === "revise")) {
          cur.appeal = { decision: a.decision, text: String(a.text || "").slice(0, 8000), at: Date.now() };
          cur.final = a.decision === "keep" ? cur.result : (cur.result === "cond" ? "abs" : "cond");
          if (a.decision === "revise" && cur.final === "cond") cur.penalty = String(a.penalty || cur.penalty || "").slice(0, 300);
          if (a.decision === "keep") for (const k of tw.rec || fin?.recWho || []) pub.pens.push({ id: `f${cur.no.replace("/", "-")}-${k}`, k, no: cur.no, kind: "fino", text: `Um fino ao ${MER} no próximo evento`, done: false, at: Date.now() });
          if (fin) cur.rxFinal = fin; cur.status = "final"; changed = true;
          await allSend({ title: `⚖️ Recurso do Processo n.º ${cur.no}: ${a.decision === "keep" ? "sentença mantida" : "sentença revista"}`, body: (a.decision === "keep" ? `Quem pediu recurso fica a dever um fino ao ${MER} 🍺` : `O resultado inverte-se: ${cur.final === "cond" ? "CONDENADO" : "ABSOLVIDO"}.`) + " Os votos já são públicos.", tag: "trib-" + W, url });
        } else if (lxNow >= appEnd) { cur.appeal = { decision: "none", at: Date.now() }; cur.final = cur.result; if (fin) cur.rxFinal = fin; cur.status = "final"; changed = true;
          await allSend({ title: `⚖️ Processo n.º ${cur.no}: o recurso caducou`, body: `O ${MER} não se pronunciou. A sentença mantém-se, sem finos. Os votos já são públicos.`, tag: "trib-" + W, url }); }
      }
      // 5) sentença final → registo de penas, cadastro e resumo (sem nunca dizer quem acusou)
      if (cur.status === "final" && !cur.logged) { cur.logged = true; changed = true;
        if (cur.final === "cond") pub.pens.push({ id: `p${cur.no.replace("/", "-")}`, k: cur.accused, no: cur.no, kind: "pena", text: cur.penalty || "Pena simbólica", done: false, at: Date.now() });
        const byAcc = {}; weekCases.forEach(([, c]) => { byAcc[c.accused] = (byAcc[c.accused] || 0) + 1; });
        const top = Object.entries(byAcc).sort((a, b) => b[1] - a[1]); const elig = mem.filter(k => k !== sid && can(k));
        const jfN = cur.rxFinal?.jf ?? tw.jf ?? 0, recN = cur.rxFinal?.rec ?? (tw.rec || []).length;
        const fines = recN && cur.appeal?.decision === "keep" ? recN : 0;
        cur.sum = { cases: weekCases.length, accusedN: top.length, top: top.length && top[0][1] > 1 && (top.length < 2 || top[0][1] > top[1][1]) ? top[0] : null,
          caseAcc: byAcc[cur.accused] || 1, elig: elig.length, reacted: jfN + recN, jf: jfN, rec: recN,
          trialH: cur.trialAt ? Math.max(0, Math.round((loc(cur.trialAt) - subEnd) / 36e5)) : null, verdLeftH: cur.at ? Math.max(0, Math.round((verdEnd - loc(cur.at)) / 36e5)) : null,
          words: (cur.text || "").split(/\s+/).filter(Boolean).length, appealWords: (cur.appeal?.text || "").split(/\s+/).filter(Boolean).length, defWords: (cur.defense || "").split(/\s+/).filter(Boolean).length, fines, at: Date.now() };
        pub.hist = [...pub.hist.filter(h => h.no !== cur.no), { no: cur.no, w: W, title: cur.title, accused: cur.accused, accuser: cur.accuser || null, result: cur.final, penalty: cur.final === "cond" ? cur.penalty || null : null, jf: jfN, rec: recN,
          /* arquivo: o processo completo, para consulta */ desc: cur.desc || "", text: cur.text || "", defense: "defense" in cur ? (cur.defense || "") : null, first: cur.result || null, appeal: cur.appeal || null, rxFinal: cur.rxFinal || null, at: cur.at || null }];
        await allSend({ title: `📜 O resumo do Processo n.º ${cur.no} já saiu`, body: "Acusações, defesa, veredicto, votos e recurso: a semana do tribunal toda, com números 🍿", tag: "trib-sum-" + W, url: url + "&tsum=1" },
          { title: `📜 Saiu o resumo do Processo n.º ${cur.no}`, body: "Toda a gente já está a rir-se… menos tu, que não votaste 🔒", tag: "trib-sum-" + W, url }); }
    };
    // a semana anterior ainda por fechar (recurso até domingo às 21:00) fecha primeiro; depois abre a semana nova
    if (pub.cur && pub.cur.w < wkV && !(pub.cur.status === "none" || (pub.cur.status === "final" && pub.cur.logged))) await step(pub.cur.w);
    if (!pub.cur || pub.cur.w !== wkV) { pub.cur = { w: wkV, status: "sub" }; changed = true; }
    await step(wkV);
    // 6) penas cumpridas (só o Meritíssimo marca)
    for (const [pid, on] of Object.entries(sidRd.done || {})) { const p = pub.pens.find(x => x.id === pid); if (p && !!on !== !!p.done) { p.done = !!on; p.doneAt = on ? Date.now() : null; changed = true;
      if (on) await send(p.k, { title: "⚖️ Dívida saldada", body: `O ${MER} deu como cumprid${p.kind === "fino" ? "o o teu fino" : "a a tua pena"} do Processo n.º ${p.no}.`, tag: "trib-pen-" + pid, url }); } }
    // histórico com pena e votos (para o resumo da semana, mesmo depois de o processo sair de "cur")
    for (const h of pub.hist) { if (pub.cur && h.no === pub.cur.no && !("jf" in h) && pub.cur.sum) { h.penalty = h.result === "cond" ? pub.cur.penalty || null : null; h.jf = pub.cur.sum.jf || 0; h.rec = pub.cur.sum.rec || 0; changed = true; } }
    if (changed) await db.doc("groups/" + gid).update({ trib: pub });
  }
}

// ── 💡 Ideias a votos: o criador leva ideias do Portal a votos; vota quem está em dia; fecha domingo às 21:00 ──
// votos secretos: ficam só aqui (estado do servidor) até fechar; o autor nunca aparece, a menos que assine depois de aprovada
if (!DRY) { const ownerKey = (await db.doc("config/app").get()).data()?.ownerKey; const IV = newSt.iv = newSt.iv || {};
  const oRd = reads[ownerKey] || {}; const box = oRd.ideasInbox || {}; const now = Date.now();
  const elig = (gid, k) => weekComplete(gid, k, prevWeek(wkV)) || weekComplete(gid, k, wkV);
  const bySrc = Object.fromEntries(Object.entries(IV).map(([pid, x]) => [x.src, pid]));
  const res = async (src, obj) => { const i = src.indexOf("_"); const k = src.slice(0, i), id = src.slice(i + 1); await db.doc("reads/" + k).set({ ideaRes: { [id]: obj } }, { merge: true }); };
  const pubs = {}; const getPub = gid => pubs[gid] = pubs[gid] || { items: { ...(groups[gid]?.ideas?.items || {}) }, ch: false };
  // 1) levar a votos / arquivar (decisão do criador, na sua caixa)
  if (ownerKey) for (const [src, x] of Object.entries(box)) { if (!x || !x.st) continue; const gid = x.gid && groups[x.gid] ? x.gid : Object.keys(groups).find(g => (groups[g].members || []).includes(src.split("_")[0])); if (!gid) continue;
    if (x.st === "vote" && !bySrc[src]) { const pid = "v" + Math.random().toString(36).slice(2, 10); const w = weekOf(ymd(new Date(now + 24 * 3600e3 + 3 * 3600e3))); const closeAt = weekEndMs(w);
      IV[pid] = { src, gid, votes: {} }; bySrc[src] = pid; const P = getPub(gid); P.items[pid] = { name: x.name, desc: x.desc || "", at: now, closeAt, w, st: "vote", n: 0 }; P.ch = true;
      await db.doc("reads/" + ownerKey).set({ ideasInbox: { [src]: { pid } } }, { merge: true }); await res(src, { st: "vote", pid });
      for (const k of groups[gid].members || []) await send(k, { title: `🗳️ Nova ideia a votos: ${x.name}`, body: elig(gid, k) ? "Vota até domingo às 21:00: 👍, 👎 ou 👍 (mas…). O voto é secreto." : "Só vota quem está em dia com a votação semanal. Completa a desta semana e entras 🔓", tag: "idea-" + pid, url: `./?g=${gid}&t=rubricas&portal=1` });
      console.log("Ideia levada a votos."); }
    if (x.st === "arch" && !x.archDone) { await res(src, { st: "arch" }); await db.doc("reads/" + ownerKey).set({ ideasInbox: { [src]: { archDone: true } } }, { merge: true }); } }
  for (const [pid, iv] of Object.entries(IV)) { const gid = iv.gid; const P = getPub(gid); const it = P.items[pid]; if (!it) continue; const mem = groups[gid]?.members || [];
    // 2) votos (aceites só de quem está em dia no momento em que vota; pode mudar até fechar)
    if (it.st === "vote") { for (const k of mem) { const v = reads[k]?.ideaVotes?.[pid]; if (!v || !["up", "but", "down"].includes(v.v)) continue;
        if (!iv.votes[k] && !elig(gid, k)) continue; const nv = { v: v.v, c: v.v === "but" ? String(v.c || "").slice(0, 500) : "" }; if (JSON.stringify(iv.votes[k]) !== JSON.stringify(nv)) iv.votes[k] = nv; }
      const n = Object.keys(iv.votes).length; if (it.n !== n) { it.n = n; P.ch = true; }
      // 3) fecho: passa com pelo menos 7 votos 👍 (👍 mas… conta)
      if (now >= it.closeAt) { const vs = Object.values(iv.votes); const up = vs.filter(v => v.v === "up").length, but = vs.filter(v => v.v === "but").length, down = vs.filter(v => v.v === "down").length; const yes = up + but;
        Object.assign(it, { st: yes >= 7 ? "ok" : "no", up, but, down, n: vs.length, closedAt: now }); P.ch = true;
        const notes = vs.filter(v => v.v === "but" && v.c).map(v => v.c); if (ownerKey) await db.doc("reads/" + ownerKey).set({ ideaNotes: { [pid]: notes } }, { merge: true });
        await res(iv.src, { st: it.st, pid });
        const tally = `${yes} 👍 · ${down} 👎`;
        for (const k of mem) await send(k, { title: it.st === "ok" ? `📢 O povo aprovou «${it.name}» ✅` : `📢 O povo chumbou «${it.name}»`, body: `${tally}${but ? ` (${but} com «mas…»)` : ""}. ${it.st === "ok" ? "Fica na lista das aprovadas." : "Fica no arquivo do Portal."}`, tag: "idea-" + pid, url: `./?g=${gid}&t=rubricas&portal=1` });
        const author = iv.src.split("_")[0];
        if (it.st === "ok") await send(author, { title: "🎉 A tua ideia foi aprovada pelo povo!", body: `«${it.name}» passou. Queres assinar a ideia ou ficar anónimo? Escolhe no Portal 💡`, tag: "idea-sign-" + pid, url: `./?g=${gid}&t=rubricas&portal=1` }); } }
    // 4) assinatura do autor (só depois de aprovada)
    const author = iv.src.split("_")[0];
    if ((it.st === "ok" || it.st === "done") && !it.by && reads[author]?.ideaSign?.[pid] === true) { it.by = author; P.ch = true;
      for (const k of mem) if (k !== author) await send(k, { title: `💡 A ideia «${it.name}» era do ${first(author)}!`, body: "Saiu do anonimato. Dá-lhe os parabéns 👏", tag: "idea-by-" + pid, url: `./?g=${gid}&t=rubricas&portal=1` }); }
    // 5) já está na app (só o criador marca)
    if (it.st === "ok" && oRd.ideaDone?.[pid]) { it.st = "done"; it.doneAt = now; P.ch = true; await res(iv.src, { st: "done", pid });
      for (const k of mem) await send(k, { title: `✅ «${it.name}» já está na app!`, body: it.by ? `Ideia do ${first(it.by)}, aprovada pelo povo. Obrigado, ${first(it.by)} 🙌` : "Ideia aprovada pelo povo. Uma app feita por todos, para todos 🙌", tag: "idea-" + pid, url: `./?g=${gid}&t=rubricas&portal=1` }); } }
  for (const [gid, P] of Object.entries(pubs)) if (P.ch) await db.doc("groups/" + gid).set({ ideas: { items: P.items } }, { merge: true });
}

// ── 🏆 Votação final da Gala: avisa o criador quando já votaram todos (só contagens) ──
if (!DRY) { const ownerKey = (await db.doc("config/app").get()).data()?.ownerKey; const GN = newSt.gvAll = newSt.gvAll || {};
  if (ownerKey) for (const [gid, g] of Object.entries(groups)) for (const [d, v] of Object.entries(g.galaVote || {})) {
    if (!v?.open || v.closedAt || GN[gid + d]) continue; const mem = g.members || []; const n = mem.filter(k => reads[k]?.galaVote?.[d]).length;
    if (mem.length && n >= mem.length) { GN[gid + d] = Date.now(); await send(ownerKey, { title: "🗳️ Já votaram todos nos prémios!", body: "Vai a Prémios e Gala: fecha a votação, confirma e resolve os empates, se houver.", tag: "gala-all-" + d, url: `./?g=${gid}&t=premios` }); console.log("Votação final: todos votaram."); } } }

// ── 🕵️ Impêstor: uma palavra por semana (a do impostor é parecida mas diferente), 2 rondas de pistas e votos,
// e ao domingo o impostor que se safou pode tentar adivinhar a palavra do grupo. O impostor e as palavras só existem aqui
// (estado do servidor) até à revelação de domingo às 21:00; cada jogador só recebe a sua palavra na sua caixa.
if (!DRY) { const IMS = newSt.imp = newSt.imp || {}; const now = Date.now();
  const normW = x => String(x || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const timesOf = W => { const b = weekEndMs(W) - 7 * 864e5; return { deal: b + 13 * 3600e3, c1: b + 2 * 864e5, v1: b + 3 * 864e5, c2: b + 4 * 864e5, v2: b + 6 * 864e5, end: b + 7 * 864e5 }; };
  const tally = (cur, r) => { const v = {}; for (const k of cur.players) { if (k === cur.imp) continue; const t = reads[k]?.impVote?.[cur.w]?.["v" + r]; if (t && t !== k && cur.players.includes(t)) v[k] = t; }
    const c = {}; Object.values(v).forEach(t => c[t] = (c[t] || 0) + 1); const mx = Math.max(0, ...Object.values(c)); const top = Object.keys(c).filter(k => c[k] === mx);
    return { votes: v, counts: c, found: mx > 0 && top.length === 1 && top[0] === cur.imp }; };
  const clues = (cur, r) => Object.fromEntries(cur.players.map(k => [k, r === 2 && (cur.out || []).includes(k) ? null : String(reads[k]?.impClue?.[cur.w]?.["c" + r] || "").trim().slice(0, 40) || null]));
  // o impostor não vota: em cada ronda tenta acertar na palavra do grupo (fica guardada em impGuess[w].g1 / .g2)
  const guessOf = (cur, r) => { const x = reads[cur.imp]?.impGuess?.[cur.w]; return String((typeof x === "string" ? (r === 1 ? x : "") : x?.["g" + r]) || "").trim().slice(0, 40); };
  const outOf = cur => cur.players.filter(k => !cur.clues1?.[k] || (k !== cur.imp && !cur.r1?.votes?.[k]));
  for (const [gid, g] of Object.entries(groups)) { const G = IMS[gid] = IMS[gid] || { used: [] }; const pub = { cur: g.imp?.cur || null, cur2: g.imp?.cur2 || null, hist: [...(g.imp?.hist || [])] }; let ch = false;
    const U = k => `./?g=${gid}&t=rubricas&imp=1`;
    // Regras (dez. 2026): só há pontos no fim da semana. Quem não der a pista da 1.ª ronda (e, se não for o impostor, o voto) fica de fora: −1 (impostor −2).
    // O impostor não tem palavra (só uma dica vaga) e não vota: em cada ronda tenta acertar na palavra; conta a última tentativa.
    // Conta o voto final de cada um (o da 2.ª ronda; se não votou, o da 1.ª): acertar no impostor +1, falhar −1.
    // Impostor: +3 sem votos, +2 se votado por uma minoria, 0 se a maioria votar nele; +0,5 se acertar na palavra (só se a maioria não votou nele).
    const finish = async (cur, slot = "cur", lab = "🌙 Jogo") => { const r1 = cur.r1 || tally(cur, 1); const c1 = cur.clues1 || clues(cur, 1); const out = cur.out || outOf({ ...cur, clues1: c1, r1 });
      const act = cur.players.filter(k => !out.includes(k)); const r2 = cur.r2 || tally(cur, 2);
      const fin = {}; act.forEach(k => { if (k === cur.imp) return; const t = (r2.votes[k] || r1.votes[k]); if (t) fin[k] = t; });
      const voters = Object.keys(fin); const onImp = voters.filter(k => fin[k] === cur.imp).length; const found = voters.length && onImp > voters.length / 2 ? "maioria" : null;
      const impOut = out.includes(cur.imp); const safe = onImp === 0 && !impOut;
      const g1 = cur.g1 ?? guessOf(cur, 1), g2 = cur.g2 ?? guessOf(cur, 2); const guess = g2 || g1; const hit = !impOut && !found && !!guess && normW(guess) === normW(cur.maj);
      const pts = Object.fromEntries(cur.players.map(k => [k, 0])); voters.forEach(k => { pts[k] = fin[k] === cur.imp ? 1 : -1; });
      pts[cur.imp] = impOut ? -2 : (onImp === 0 ? 3 : found ? 0 : 2) + (hit ? 0.5 : 0); out.forEach(k => { if (k !== cur.imp) pts[k] = -1; });
      const h = { w: cur.w, n: cur.n || null, tk: cur.tk || (slot === "cur2" ? "b" : "a"), game: slot === "cur2" ? "qui" : "seg", wk: wkV, at: now, T: cur.T, players: cur.players, absent: out, imp: cur.imp, maj: cur.maj, word: cur.word || null, hint: cur.hint || null, found, onImp, safe, guess: guess || null, g1: g1 || null, g2: g2 || null, hit: !!hit, pts, clues1: c1, clues2: cur.clues2 || clues(cur, 2), v1: r1.votes, v2: r2.votes, fin };
      pub.hist = [...pub.hist.filter(x => x.w !== cur.w), h].slice(-240); pub[slot] = { w: cur.w, phase: "final", players: cur.players, T: cur.T }; ch = true; cur.done = true;
      const how = impOut ? "Ficou de fora 👻" : found ? "A maioria apanhou-o 🎯" : onImp === 0 ? "Ninguém votou nele 😏" : `Só ${onImp} ${onImp === 1 ? "votou" : "votaram"} nele 😏`;
      for (const k of g.members || []) await send(k, { title: `🕵️ ${lab}: o impostor era…`, body: `${first(cur.imp)}! A palavra era «${cur.maj}». ${how}${hit ? " E ainda acertou na palavra 😈" : ""}`, tag: (slot === "cur2" ? "imp2-" : "imp-") + cur.w, url: U(k) });
      console.log("Impêstor: jogo fechado."); };
    // ⚡ Jogos dinâmicos (17/12/2026): dois jogos em paralelo (🌙 slot "cur" e ☀️ slot "cur2"), cada um numerado (Jogo n.º X).
    // Fases: pista 1 → voto 1 → pista 2 → voto final → revelação. Cada fase avança logo que todos os jogadores ativos respondem
    // (o impostor responde às fases de voto com a tentativa de adivinhar a palavra), com um máximo de 24 horas. Quem não responder
    // a tempo é eliminado (−1; impostor −2); se for o impostor, o jogo acaba logo. Um jogo novo começa logo a seguir à revelação.
    // No 🌙 joga quem está em dia com a votação semanal; no ☀️ jogam todos. Impostor: sorteio equilibrado com contagem partilhada.
    const H24 = 24 * 3600e3, H3 = 3 * 3600e3;
    const SL = [{ slot: "cur", tk: "a", emo: "🌙" }, { slot: "cur2", tk: "b", emo: "☀️" }];
    const has = (cur, ph, k) => { const r = reads[k] || {}, w = cur.w; if (ph === "c1" || ph === "c2") return !!String(r.impClue?.[w]?.[ph] || "").trim();
      const n = ph === "v1" ? 1 : 2; if (k === cur.imp) { const x = r.impGuess?.[w]; return !!(typeof x === "string" ? (n === 1 && x) : x?.["g" + n]); } return !!r.impVote?.[w]?.["v" + n]; };
    const activeOf = cur => cur.players.filter(k => !(cur.out || []).includes(k));
    const missingOf = cur => activeOf(cur).filter(k => !has(cur, cur.phase, k));
    const VERB = { c1: "a 1.ª pista", v1: "o 1.º voto", c2: "a 2.ª pista", v2: "o voto final" };
    const pubOf = cur => { const act = activeOf(cur); const done = act.filter(k => has(cur, cur.phase, k)).length;
      return { w: cur.w, n: cur.n, tk: cur.tk, phase: cur.phase, players: cur.players, T: cur.T, dl: cur.dl, prog: { done, need: act.length }, out: cur.out || [],
        ...(cur.clues1 && cur.phase !== "c1" ? { clues1: cur.clues1 } : {}), ...(cur.r1 ? { r1: cur.r1.counts } : {}), ...(cur.clues2 && cur.phase === "v2" ? { clues2: cur.clues2 } : {}) }; };
    for (const { slot, tk, emo } of SL) { const lab = n => `${emo} Jogo n.º ${n}`; const tg = "imp-" + tk + "-";
      let cur = G[slot] && !G[slot].done ? G[slot] : null;
      // jogos que vinham do calendário fixo: a fase atual passa a ter 24 h desde que começou (pelo menos 3 h a partir de agora)
      if (cur && !cur.ph0) { const T = cur.T || {}; cur.tk = tk; cur.n = cur.n || (G.n = (G.n || 0) + 1); cur.out = cur.out || [];
        const [ph, st] = !cur.clues1 ? ["c1", T.deal] : !cur.r1 ? ["v1", T.c1] : !cur.clues2 ? ["c2", T.v1] : !cur.r2done ? ["v2", T.c2] : ["v2", T.c2];
        cur.phase = ph; cur.ph0 = st || now; cur.dl = Math.max(cur.ph0 + H24, now + H3); cur.nud = {}; ch = true;
        if (cur.r2done) { await finish(cur, slot, lab(cur.n)); cur = null; } }
      for (let guard = 0; cur && !cur.done && guard < 6; guard++) { const miss = missingOf(cur);
        if (miss.length && now < cur.dl) {
          if (!cur.rem && now >= cur.dl - H3) { cur.rem = true; for (const k of miss) await send(k, { title: `🕵️ ${lab(cur.n)}: faltam 3 horas`, body: `Ainda não deste ${VERB[cur.phase]}. Se não responderes a tempo, ficas eliminado e perdes pontos.`, tag: tg + cur.w, url: U(k) }); }
          const act = activeOf(cur).length; cur.nud = cur.nud || {};
          if (act > 3 && miss.length === 1 && !cur.nud[miss[0]]) { cur.nud[miss[0]] = 1; await send(miss[0], { title: `🕵️ ${lab(cur.n)}: só faltas tu!`, body: `Todos os outros já deram ${VERB[cur.phase]}. O jogo avança mal respondas.`, tag: tg + cur.w, url: U(miss[0]) }); }
          break; }
        if (miss.length) { cur.out = [...(cur.out || []), ...miss]; ch = true;
          for (const k of miss) await send(k, { title: `🕵️ ${lab(cur.n)}: foste eliminado`, body: k === cur.imp ? "Não respondeste a tempo (−2 pontos). Eras o impostor!" : "Não respondeste a tempo (−1 ponto). No próximo jogo há mais!", tag: tg + cur.w, url: U(k) });
          if (miss.includes(cur.imp)) { await finish(cur, slot, lab(cur.n)); break; } }
        const adv = async (ph, title, body) => { cur.phase = ph; cur.ph0 = now; cur.dl = now + H24; cur.rem = false; cur.nud = {}; ch = true;
          for (const k of activeOf(cur)) await send(k, { title: `🕵️ ${lab(cur.n)}: ${title}`, body, tag: tg + cur.w, url: U(k) }); };
        if (cur.phase === "c1") { cur.clues1 = clues(cur, 1); await adv("v1", "as pistas estão reveladas", "Vota em quem achas que é o impostor (o impostor tenta a palavra). Tens até 24 horas."); }
        else if (cur.phase === "v1") { cur.r1 = tally(cur, 1); cur.g1 = guessOf(cur, 1); await adv("c2", "ronda 2", "Já se sabe quem foi mais votado. Escreve a segunda pista (até 24 horas)."); }
        else if (cur.phase === "c2") { cur.clues2 = clues(cur, 2); await adv("v2", "segundas pistas reveladas", "Último voto: quem é o impostor? Tens até 24 horas."); }
        else { cur.r2done = true; cur.g2 = guessOf(cur, 2); const r2 = tally(cur, 2); Object.keys(r2.votes).forEach(k => { if ((cur.out || []).includes(k)) delete r2.votes[k]; }); cur.r2 = { votes: r2.votes, counts: r2.counts };
          await finish(cur, slot, lab(cur.n)); } }
      if (cur && !cur.done) pub[slot] = pubOf(cur);
      // jogo novo logo a seguir à revelação
      if (!G[slot] || G[slot].done) { const W = wkV;
        const players = tk === "b" ? (g.members || []).filter(k => k !== BOT) : (g.members || []).filter(k => k !== BOT && (weekComplete(gid, k, prevWeek(W)) || weekComplete(gid, k, W)));
        if (players.length >= 4) { let used = G.used || []; if (used.length >= PARES.length) used = []; const free = PARES.map((_, i) => i).filter(i => !used.includes(i)); const pi = free[rnd(free.length)];
          const maj = PARES[pi][rnd(2)], hint = DICAS[pi] || "algo";
          const cnt = G.impCount = G.impCount || {}; const mx = Math.max(0, ...players.map(k => cnt[k] || 0)); const wts = players.map(k => 1 + 3 * (mx - (cnt[k] || 0)));
          let r = Math.random() * wts.reduce((a, b) => a + b, 0), imp = players[players.length - 1]; for (let i = 0; i < players.length; i++) { r -= wts[i]; if (r < 0) { imp = players[i]; break; } }
          cnt[imp] = (cnt[imp] || 0) + 1; G.used = [...used, pi]; G.n = (G.n || 0) + 1; const n = G.n, w = "i" + n;
          const nc = G[slot] = { w, n, tk, pi, maj, word: null, hint, imp, players, T: { deal: now }, phase: "c1", ph0: now, dl: now + H24, out: [], nud: {} };
          for (const k of players) await db.doc("reads/" + k).set({ imps: { [w]: k === imp ? { w, imp: true, hint } : { w, word: maj } } }, { merge: true });
          pub[slot] = pubOf(nc); ch = true;
          for (const k of players) await send(k, { title: `🕵️ ${lab(n)}: já tens o teu papel`, body: "Abre para veres a tua palavra… ou se és tu o impostor 😏 Escreve uma pista (tens até 24 horas).", tag: tg + w, url: U(k) });
          console.log(`Impêstor: jogo novo distribuído a ${players.length}.`); } }
    }
    if (ch) await db.doc("groups/" + gid).update({ imp: pub });
  } }

// ── ⚔️ Pê de Escolha: dois jogos em paralelo (a e b), cada um com ciclos de 4 dias e mudanças sempre às 21:00. O jogo b começou ao 3.º dia
// do primeiro (16/12/2026 21:00), por isso sai uma missão nova de 2 em 2 dias, alternando. Dias 1-2: 2 capitães secretos montam a sua equipa.
// Dias 3-4: todos menos os capitães votam na Equipa A ou B, sem saber quem as montou. Revelação: o capitão vencedor ganha 1 ponto; empate = 0;
// quem não entrega a equipa perde (se nenhum entregar, é anulada). Capitães: sorteio aleatório mas equilibrado (quem foi menos vezes tem mais
// hipóteses; contagem partilhada pelos dois jogos). Qualquer pessoa pode sair, até em duas missões ao mesmo tempo.
if (!DRY) { const ES = newSt.esc = newSt.esc || {}; const now = Date.now(); const B0 = Date.UTC(2026, 11, 16, 21);
  const at21 = (t, add) => { const d = new Date(t + lxOff(t)); const b = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + add, 21); return b - lxOff(b); };
  const dia = t => new Intl.DateTimeFormat("pt-PT", { timeZone: "Europe/Lisbon", weekday: "long" }).format(new Date(t));
  for (const [gid, g] of Object.entries(groups)) { const mem = (g.members || []).filter(k => k !== BOT); if (mem.length < 4) continue;
    const E = ES[gid] = ES[gid] || { used: [], capCount: {}, n: 0 }; E.capCount = E.capCount || {};
    if (!E.tr) { E.tr = { a: { cur: E.cur || null } }; delete E.cur; }
    // correção (16/12/2026): a versão antiga do vigia lançou a Missão n.º 2 às 19:5x (no sítio antigo). Passa a ser o jogo b, com os mesmos prazos.
    if (E.cur) { if (!E.tr.b && !E.cur.done) E.tr.b = { cur: E.cur }; delete E.cur; }
    const pub = { curs: { ...(g.esc?.curs || (g.esc?.cur ? { a: g.esc.cur } : {})) }, hist: [...(g.esc?.hist || [])] }; let ch = false;
    const U = () => `./?g=${gid}&t=rubricas&esc=1`;
    const teamOf = (cur, k) => { const x = reads[k]?.escTeam?.[cur.id]; if (!x) return null; const t = {}; cur.m.r.forEach((_, i) => { const v = x[i] ?? x[String(i)]; if (v && mem.includes(v)) t[i] = v; });
      const vs = Object.values(t); return vs.length === cur.m.r.length && new Set(vs).size === vs.length ? t : null; };
    // ⚡ Dinâmico (17/12/2026): cada fase avança logo que todos respondem, no máximo 24 h. Capitão que não entrega: perde (o outro ganha +1) e leva −1.
    // Quem não vota: −0,5 no Ranking de Capitães. Uma missão nova começa logo a seguir à revelação, no mesmo jogo.
    const H24 = 24 * 3600e3, H3 = 3 * 3600e3;
    const voters = cur => mem.filter(k => !cur.caps.includes(k)); const votedOf = cur => voters(cur).filter(k => { const v = reads[k]?.escVote?.[cur.id]; return v === "A" || v === "B"; });
    const finish = async (tk, cur, teams, wo) => { const caps = { A: cur.caps[0], B: cur.caps[1] }; const votes = {}, counts = { A: 0, B: 0 };
      if (!wo) for (const k of voters(cur)) { const v = reads[k]?.escVote?.[cur.id]; if (v === "A" || v === "B") { votes[k] = v; counts[v]++; } }
      const win = wo ? wo : counts.A > counts.B ? "A" : counts.B > counts.A ? "B" : null; const pts = {}; if (win && win !== "void") { pts[caps[win]] = 2; for (const [k, v] of Object.entries(votes)) if (v === win) pts[k] = (pts[k] || 0) + 1; }
      if (wo) for (const t of ["A", "B"]) if (!teams?.[t]) pts[caps[t]] = (pts[caps[t]] || 0) - 1;
      const noVote = wo ? [] : voters(cur).filter(k => !votes[k]); noVote.forEach(k => pts[k] = (pts[k] || 0) - 0.5); const pv = 2;
      const h = { id: cur.id, n: cur.n, tk, w: wkV, at: now, m: cur.m, caps, teams: teams || {}, votes, counts, win: win === "void" ? null : win, wo: wo || null, pts, noVote, pv };
      pub.hist = [...pub.hist.filter(x => x.id !== cur.id), h].slice(-200); cur.done = true; ch = true;
      const lab = `Missão n.º ${cur.n} (${cur.m.e} ${cur.m.t})`;
      const body = wo === "void" ? `${lab}: nenhum capitão entregou a equipa. Missão anulada.` : wo ? `${lab}: só a Equipa ${wo} apareceu. Vê quem eram os capitães!`
        : win ? `${lab}: ganhou a Equipa ${win}, por ${counts[win]}–${counts[win === "A" ? "B" : "A"]}. Vê quem eram os capitães!` : `${lab}: empate! Ninguém pontua. Vê quem eram os capitães.`;
      for (const k of mem) await send(k, { title: "⚔️ Pê de Escolha: o resultado", body, tag: "esc-" + cur.id, url: U() });
      console.log("Pê de Escolha: missão fechada."); };
    const start = async tk => { let used = E.used || []; if (used.length >= MISSOES.length) used = []; const free = MISSOES.map((_, i) => i).filter(i => !used.includes(i)); const mi = free[rnd(free.length)];
      const cnt = E.capCount; const caps = []; for (let n = 0; n < 2; n++) { const pool = mem.filter(k => !caps.includes(k)); const mx = Math.max(0, ...mem.map(k => cnt[k] || 0)); const wts = pool.map(k => 1 + 3 * (mx - (cnt[k] || 0)));
        let r = Math.random() * wts.reduce((a, b) => a + b, 0), pick = pool[pool.length - 1]; for (let i = 0; i < pool.length; i++) { r -= wts[i]; if (r < 0) { pick = pool[i]; break; } } caps.push(pick); }
      caps.forEach(k => cnt[k] = (cnt[k] || 0) + 1); E.used = [...used, mi]; E.n = (E.n || 0) + 1;
      const m = MISSOES[mi]; const id = "e" + E.n + Math.random().toString(36).slice(2, 6);
      E.tr[tk] = { cur: { id, n: E.n, mi, m, caps, T: { start: now }, phase: "pick", ph0: now, dl: now + H24 } };
      for (const [i, k] of caps.entries()) await db.doc("reads/" + k).set({ escs: { [id]: { cap: i ? "B" : "A", m } } }, { merge: true });
      for (const k of mem) await send(k, { title: `⚔️ Pê de Escolha: saiu a Missão n.º ${E.n}`, body: "Foram sorteados dois capitães secretos. Abre para veres se és um deles 🤫", tag: "esc-" + id, url: U() });
      ch = true; console.log("Pê de Escolha: missão nova lançada."); };
    for (const tk of ["a", "b"]) { let cur = E.tr[tk]?.cur && !E.tr[tk].cur.done ? E.tr[tk].cur : null;
      // missões que vinham do calendário fixo: a fase atual passa a ter 24 h desde que começou (pelo menos 3 h a partir de agora)
      if (cur && !cur.ph0) { cur.ph0 = cur.phase === "pick" ? cur.T.start : cur.T.pick; cur.dl = Math.max(cur.ph0 + H24, now + H3); ch = true; }
      if (cur && cur.phase === "pick") { const tA = teamOf(cur, cur.caps[0]), tB = teamOf(cur, cur.caps[1]); const miss = cur.caps.filter((k, i) => !(i ? tB : tA));
        if (miss.length && now < cur.dl) { if (!cur.remP && now >= cur.dl - H3) { cur.remP = true; for (const k of miss) await send(k, { title: "⚔️ Pê de Escolha", body: `Missão n.º ${cur.n}: faltam 3 horas para entregares a equipa. Se não entregares, perdes e levas −1.`, tag: "esc-" + cur.id, url: U() }); } }
        else if (tA && tB) { cur.teams = { A: tA, B: tB }; cur.phase = "vote"; cur.ph0 = now; cur.dl = now + H24; ch = true;
          for (const k of voters(cur)) await send(k, { title: `⚔️ Missão n.º ${cur.n}: Equipa A ou Equipa B?`, body: `${cur.m.e} ${cur.m.t}. Qual das equipas ganharia? Tens até 24 horas (quem não vota leva −0,5).`, tag: "esc-" + cur.id, url: U() });
          console.log("Pê de Escolha: votação aberta."); }
        else { await finish(tk, cur, { ...(tA ? { A: tA } : {}), ...(tB ? { B: tB } : {}) }, tA ? "A" : tB ? "B" : "void"); cur = null; } }
      if (cur && cur.phase === "vote") { const vs = voters(cur), done = votedOf(cur); const miss = vs.filter(k => !done.includes(k));
        if (miss.length && now < cur.dl) {
          if (!cur.remV && now >= cur.dl - H3) { cur.remV = true; for (const k of miss) await send(k, { title: "⚔️ Pê de Escolha", body: `Missão n.º ${cur.n}: ainda não votaste e faltam 3 horas. Quem não vota leva −0,5.`, tag: "esc-" + cur.id, url: U() }); }
          cur.nud = cur.nud || {}; if (vs.length > 3 && miss.length === 1 && !cur.nud[miss[0]]) { cur.nud[miss[0]] = 1; await send(miss[0], { title: `⚔️ Missão n.º ${cur.n}: só faltas tu!`, body: "Todos os outros já votaram. A revelação sai mal votes.", tag: "esc-" + cur.id, url: U() }); } }
        else { await finish(tk, cur, cur.teams); cur = null; } }
      const tr = E.tr[tk]; if (!tr || !tr.cur || tr.cur.done) await start(tk); }
    // pontos novos (17/12/2026): capitão vencedor +2, quem votou na equipa vencedora +1, capitão sem equipa −1, quem não votou −0,5. Recalcula as missões antigas.
    for (const h of pub.hist) { if (h.pv === 2) continue; const pts = {}; const w = h.win;
      if (w) { pts[h.caps[w]] = 2; for (const [k, v] of Object.entries(h.votes || {})) if (v === w) pts[k] = (pts[k] || 0) + 1; }
      if (h.wo) for (const t of ["A", "B"]) if (!h.teams?.[t]) pts[h.caps[t]] = (pts[h.caps[t]] || 0) - 1;
      for (const k of h.noVote || []) pts[k] = (pts[k] || 0) - 0.5;
      h.pts = pts; h.pv = 2; ch = true; }
    // o estado público é sempre reconstruído a partir do estado do servidor (fonte da verdade)
    const proj = c => { if (!c) return null; if (c.done) return { id: c.id, n: c.n, phase: "final", T: c.T };
      const prog = c.phase === "vote" ? { done: votedOf(c).length, need: voters(c).length } : { done: c.caps.filter(k => teamOf(c, k)).length, need: 2 };
      return c.phase === "vote" ? { id: c.id, n: c.n, phase: "vote", T: c.T, dl: c.dl, prog, m: c.m, teams: c.teams } : { id: c.id, n: c.n, phase: "pick", T: c.T, dl: c.dl, prog }; };
    const curs = { a: proj(E.tr.a?.cur), b: proj(E.tr.b?.cur) };
    // cada capitão tem de ter a sua missão na caixa (repõe se tiver sido apagada)
    for (const tk of ["a", "b"]) { const c = E.tr[tk]?.cur; if (!c || c.done) continue; for (const [i, k] of c.caps.entries()) if (reads[k]?.esc?.id !== c.id && !reads[k]?.escs?.[c.id]) await db.doc("reads/" + k).set({ escs: { [c.id]: { cap: i ? "B" : "A", m: c.m } } }, { merge: true }); }
    if (ch || g.esc?.cur || JSON.stringify(g.esc?.curs || null) !== JSON.stringify(curs)) await db.doc("groups/" + gid).update({ esc: { curs, hist: pub.hist } });
  } }
if (!DRY) await stRef.set(newSt);
await flushSends();
console.log(`Feito: ${sent} notificações.`, JSON.stringify(sentTags));
