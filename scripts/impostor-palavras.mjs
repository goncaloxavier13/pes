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
export const DICAS = ["natureza", "lugar", "à mesa", "momento", "algo que se move", "à mesa", "atividade", "momento", "ser vivo", "algo que se move", "à mesa", "objeto", "lugar", "grupo", "natureza", "natureza", "lugar", "algo que se move", "à mesa", "algo que se move", "pessoa", "lugar", "lugar", "objeto", "objeto", "ser vivo", "à mesa", "à mesa", "natureza", "natureza", "algo que se move", "objeto", "objeto", "objeto", "objeto", "objeto", "objeto", "lugar", "objeto", "objeto", "à mesa", "à mesa", "à mesa", "à mesa", "à mesa", "à mesa", "ser vivo", "ser vivo", "à mesa", "à mesa", "à mesa", "à mesa", "à mesa", "à mesa", "à mesa", "momento", "lugar", "momento", "atividade", "atividade", "pessoa", "pessoa", "pessoa", "tecnologia", "tecnologia", "tecnologia", "tecnologia", "atividade", "atividade", "objeto", "objeto", "pessoa", "pessoa", "pessoa", "pessoa", "pessoa", "objeto", "tempo", "tempo", "natureza", "natureza", "natureza", "natureza", "pessoa", "pessoa", "pessoa", "pessoa", "lugar", "pessoa", "pessoa", "criatura", "criatura", "criatura", "lugar", "lugar", "lugar", "lugar", "lugar", "lugar", "lugar", "lugar", "lugar", "coisa", "algo que se move", "coisa", "lugar", "lugar", "lugar", "atividade", "momento", "pessoa", "lugar", "objeto", "atividade", "objeto", "objeto", "objeto", "objeto", "objeto", "coisa", "lugar", "ser vivo", "ser vivo", "ser vivo", "ser vivo", "ser vivo", "ser vivo", "ser vivo", "ser vivo", "ser vivo"];
