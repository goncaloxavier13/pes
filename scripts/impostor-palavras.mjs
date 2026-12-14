// Pês — 🕵️ Impêstor: pares de palavras diferentes mas familiares. Em cada semana sai um par;
// ao calhas, uma das palavras é a do grupo e a outra a do impostor.
export const PARES = [
  ["água", "gota"], ["praia", "piscina"], ["café", "chá"], ["Natal", "Páscoa"], ["comboio", "metro"],
  ["pizza", "hambúrguer"], ["futebol", "padel"], ["casamento", "batizado"], ["gato", "leão"], ["avião", "helicóptero"],
  ["vinho", "cerveja"], ["guitarra", "violino"], ["Porto", "Lisboa"], ["Benfica", "Sporting"], ["neve", "gelo"],
  ["sol", "lua"], ["praia", "rio"], ["bicicleta", "mota"], ["sushi", "ramen"], ["Ferrari", "Porsche"],
  ["médico", "enfermeiro"], ["escola", "universidade"], ["cinema", "teatro"], ["livro", "revista"], ["telemóvel", "tablet"],
  ["cão", "lobo"], ["bolo", "pudim"], ["chocolate", "caramelo"], ["montanha", "vulcão"], ["floresta", "selva"],
  ["barco", "submarino"], ["sapato", "bota"], ["camisola", "casaco"], ["chapéu", "boné"], ["anel", "colar"],
  ["relógio", "despertador"], ["cama", "sofá"], ["cozinha", "churrasqueira"], ["frigorífico", "congelador"], ["duche", "banheira"],
  ["pão", "tosta"], ["queijo", "manteiga"], ["ovo", "omelete"], ["arroz", "massa"], ["batata", "batata-doce"],
  ["bacalhau", "sardinha"], ["polvo", "lula"], ["camarão", "lagosta"], ["laranja", "tangerina"], ["morango", "cereja"],
  ["melancia", "melão"], ["limão", "lima"], ["gelado", "iogurte"], ["sumo", "batido"], ["gin", "vodka"],
  ["festa", "jantar"], ["discoteca", "bar"], ["concerto", "festival"], ["karaoke", "dança"], ["fado", "kizomba"],
  ["Madonna", "Shakira"], ["Ronaldo", "Messi"], ["Mourinho", "Guardiola"], ["Netflix", "YouTube"], ["Instagram", "TikTok"],
  ["WhatsApp", "e-mail"], ["Google", "Wikipédia"], ["fotografia", "vídeo"], ["pintura", "escultura"], ["piano", "órgão"],
  ["bateria", "tambor"], ["avô", "pai"], ["irmão", "primo"], ["padrinho", "tio"], ["namorada", "mulher"],
  ["chefe", "colega"], ["mochila", "mala"], ["segunda-feira", "domingo"], ["inverno", "outono"], ["chuva", "trovoada"],
  ["vento", "furacão"], ["nuvem", "nevoeiro"], ["estrela", "planeta"], ["astronauta", "piloto"], ["polícia", "bombeiro"],
  ["advogado", "juiz"], ["Sid", "Meritíssimo"], ["tribunal", "prisão"], ["ladrão", "pirata"], ["espião", "detetive"],
  ["fantasma", "zombie"], ["vampiro", "lobisomem"], ["dragão", "dinossauro"], ["castelo", "palácio"], ["igreja", "catedral"],
  ["aldeia", "cidade"], ["Algarve", "Alentejo"], ["Madeira", "Açores"], ["Paris", "Londres"], ["Brasil", "Angola"],
  ["Espanha", "Itália"], ["avenida", "autoestrada"], ["semáforo", "rotunda"], ["táxi", "Uber"], ["gasolina", "gasóleo"],
  ["supermercado", "mercado"], ["farmácia", "hospital"], ["ginásio", "piscina"], ["corrida", "maratona"], ["golo", "penálti"],
  ["árbitro", "treinador"], ["estádio", "pavilhão"], ["medalha", "taça"], ["xadrez", "damas"], ["carta", "dado"],
  ["lareira", "aquecedor"], ["vela", "lanterna"], ["chave", "cadeado"], ["porta", "janela"], ["escada", "elevador"],
  ["jardim", "parque"], ["flor", "árvore"], ["rosa", "girassol"], ["abelha", "vespa"], ["formiga", "aranha"],
  ["golfinho", "tubarão"], ["baleia", "orca"], ["pinguim", "papagaio"], ["galinha", "pato"], ["vaca", "cavalo"],
];

// Dica muito vaga para o impostor (o impostor não recebe palavra; só sabe que é o impostor e tem esta dica). Mesmo índice que PARES.
export const DICAS = ["natureza", "verão", "bebida", "festa", "transporte", "comida", "desporto", "celebração", "animal", "transporte", "bebida", "música", "lugar", "desporto", "natureza", "céu", "natureza", "transporte", "comida", "marca", "profissão", "lugar", "lazer", "objeto", "tecnologia", "animal", "comida", "comida", "natureza", "natureza", "transporte", "roupa", "roupa", "roupa", "acessório", "objeto", "casa", "casa", "casa", "casa", "comida", "comida", "comida", "comida", "comida", "comida", "mar", "mar", "comida", "comida", "comida", "comida", "comida", "bebida", "bebida", "convívio", "noite", "música", "diversão", "música", "pessoa famosa", "pessoa famosa", "pessoa famosa", "ecrã", "internet", "comunicação", "internet", "imagem", "arte", "música", "música", "família", "família", "família", "pessoa", "trabalho", "viagem", "tempo", "tempo", "tempo", "natureza", "céu", "espaço", "profissão", "profissão", "profissão", "Pês", "lugar", "personagem", "personagem", "medo", "medo", "criatura", "edifício", "edifício", "lugar", "Portugal", "Portugal", "viagem", "país", "país", "carro", "trânsito", "transporte", "carro", "compras", "saúde", "desporto", "desporto", "futebol", "futebol", "desporto", "vitória", "jogo", "jogo", "inverno", "luz", "objeto", "casa", "edifício", "natureza", "natureza", "natureza", "animal", "animal", "mar", "mar", "animal", "animal", "animal"];
