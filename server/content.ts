// Conteúdo inicial: revisão editorial obrigatória antes de lançamento público.
// Apenas o servidor importa este arquivo. Ordem das pistas: difícil → específica.
export interface Challenge {
  id: string;
  answer: string;
  aliases: string[];
  clues: [string, string, string, string, string];
  explanation: string;
}
export const challenges: Challenge[] = [
  {
    id: "naruto",
    answer: "Naruto",
    aliases: ["Naruto Shippuden", "Naruto Shippūden"],
    clues: [
      "Às vezes, ser reconhecido por uma única pessoa muda um destino inteiro.",
      "O poder que isola o protagonista também pode proteger quem está ao seu redor.",
      "Missões em equipe colocam amizades à prova em vilas que treinam guerreiros.",
      "Um jovem de roupa laranja sonha em liderar a Vila da Folha.",
      "O protagonista carrega a Raposa de Nove Caudas e quer se tornar Hokage.",
    ],
    explanation:
      "O sonho de se tornar Hokage e a Raposa de Nove Caudas são marcas da jornada de Naruto.",
  },
  {
    id: "one-piece",
    answer: "One Piece",
    aliases: ["ワンピース"],
    clues: [
      "Uma promessa atravessa mares e liga pessoas que ainda nem se conheceram.",
      "Objetos comuns podem carregar a vontade de uma geração anterior.",
      "Frutas misteriosas concedem poderes, mas cobram a capacidade de nadar.",
      "Uma tripulação de piratas reúne sonhos sob a bandeira de um chapéu de palha.",
      "Monkey D. Luffy busca um tesouro que dá nome a esta história.",
    ],
    explanation:
      "Luffy e os Piratas do Chapéu de Palha navegam em busca do tesouro One Piece.",
  },
  {
    id: "death-note",
    answer: "Death Note",
    aliases: ["Desu Noto"],
    clues: [
      "Uma ideia de justiça se transforma em uma disputa sobre quem pode decidir o destino dos outros.",
      "Boa parte dos confrontos acontece por deduções, encenações e informação incompleta.",
      "Uma entidade que gosta de maçãs observa os acontecimentos com curiosidade.",
      "Um estudante enfrenta um investigador conhecido por uma única letra: L.",
      "Light Yagami escreve nomes em um caderno capaz de matar.",
    ],
    explanation:
      "O caderno sobrenatural usado por Light é o Death Note, centro do duelo intelectual com L.",
  },
  {
    id: "fullmetal",
    answer: "Fullmetal Alchemist: Brotherhood",
    aliases: [
      "Fullmetal Alchemist Brotherhood",
      "Hagane no Renkinjutsushi Brotherhood",
    ],
    clues: [
      "Tentar recuperar o que se perdeu pode custar mais do que aceitar a perda.",
      "O princípio da troca equivalente orienta uma ciência que parece magia.",
      "Dois irmãos procuram uma pedra que promete contornar os limites dessa ciência.",
      "Um dos irmãos tem próteses metálicas; a alma do outro habita uma armadura.",
      "Esta adaptação acompanha Edward e Alphonse Elric e leva Brotherhood no título.",
    ],
    explanation:
      "Brotherhood acompanha os irmãos Elric em busca da recuperação de seus corpos por meio da alquimia.",
  },
  {
    id: "attack",
    answer: "Attack on Titan",
    aliases: ["Shingeki no Kyojin", "Ataque dos Titãs"],
    clues: [
      "O que parece ser o mundo inteiro pode ser apenas o limite do que se conhece.",
      "A busca por liberdade entra em conflito com o peso de uma história escondida.",
      "Soldados usam cabos e gás para se movimentar pelo ar.",
      "Muralhas gigantes protegem cidades de criaturas humanoides que devoram pessoas.",
      "Eren, Mikasa e Armin enfrentam os titãs e os segredos além das muralhas.",
    ],
    explanation:
      "As muralhas, os equipamentos de manobra e os titãs definem o mundo de Attack on Titan.",
  },
  {
    id: "demon",
    answer: "Demon Slayer",
    aliases: ["Kimetsu no Yaiba", "Demon Slayer Kimetsu no Yaiba"],
    clues: [
      "A compaixão permanece importante mesmo quando o adversário já perdeu a humanidade.",
      "A determinação de um irmão sustenta uma jornada para reverter uma transformação.",
      "Técnicas de respiração dão forma ao estilo de luta dos espadachins.",
      "Uma jovem viaja dentro de uma caixa de madeira e usa uma peça de bambu na boca.",
      "Tanjiro Kamado enfrenta demônios enquanto tenta salvar sua irmã Nezuko.",
    ],
    explanation:
      "Tanjiro entra para a organização de caçadores de demônios buscando uma cura para Nezuko.",
  },
  {
    id: "dragon",
    answer: "Dragon Ball",
    aliases: ["Dragonball", "Dragon Ball Z"],
    clues: [
      "A aventura cresce junto com seus personagens e transforma antigos rivais em aliados.",
      "Treinamento e torneios são tão importantes quanto as grandes viagens.",
      "Sete objetos espalhados pelo mundo podem realizar um desejo quando reunidos.",
      "Um guerreiro de origem saiyajin se torna conhecido pelo golpe Kamehameha.",
      "Goku procura esferas que invocam o dragão Shenlong.",
    ],
    explanation:
      "As Esferas do Dragão e as aventuras de Goku dão nome e identidade a Dragon Ball.",
  },
  {
    id: "jujutsu",
    answer: "Jujutsu Kaisen",
    aliases: ["Jujutsu"],
    clues: [
      "Sentimentos humanos deixam marcas que podem ganhar uma forma perigosa.",
      "Uma escolha para salvar outras pessoas transforma o corpo do protagonista em um risco.",
      "Uma escola prepara jovens para lidar com maldições.",
      "Um professor de olhos cobertos orienta o estudante que abriga uma entidade temida.",
      "Yuji Itadori engole um dedo de Sukuna e passa a estudar com Satoru Gojo.",
    ],
    explanation:
      "Yuji se torna o receptáculo de Sukuna e entra no universo dos feiticeiros de Jujutsu Kaisen.",
  },
  {
    id: "haikyu",
    answer: "Haikyu!!",
    aliases: ["Haikyu", "Haikyuu", "Haikyuu!!"],
    clues: [
      "O talento de uma pessoa ganha outro significado quando encontra o talento certo ao seu lado.",
      "Uma desvantagem física se transforma em motivação para desenvolver velocidade e impulsão.",
      "Antigos rivais precisam aprender a sincronizar movimentos no mesmo time escolar.",
      "O colégio Karasuno busca voltar a voar nas quadras de vôlei.",
      "Hinata e Kageyama formam uma dupla de ataque rápido neste anime de vôlei.",
    ],
    explanation:
      "Haikyu!! acompanha o time de vôlei do Karasuno, com os ataques rápidos de Hinata e Kageyama.",
  },
  {
    id: "spy",
    answer: "Spy x Family",
    aliases: ["Spy Family", "Spy × Family"],
    clues: [
      "Segredos individuais sustentam uma convivência que começa como encenação.",
      "A vida doméstica vira uma peça importante em uma missão internacional.",
      "Uma criança sabe mais sobre os adultos à sua volta do que eles imaginam.",
      "Um espião e uma assassina formam uma família sem conhecer as profissões um do outro.",
      "Loid, Yor e a pequena telepata Anya compõem a família Forger.",
    ],
    explanation:
      "Os segredos de Loid, Yor e Anya criam as situações da família Forger em Spy x Family.",
  },
];
