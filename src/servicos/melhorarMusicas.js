const fs = require('fs');
const path = require('path');

const caminho = path.join(
  __dirname,
  '..',
  'data',
  'musics.json'
);

const musicas = JSON.parse(
  fs.readFileSync(
    caminho,
    'utf8'
  )
);

// ======================================================
// CATEGORIAS
// ======================================================

const categorias = {

  taverna: [
    'taverna',
    'taberna',
    'estalagem',
    'inn',
    'bar',
    'pub',
    'bebidas',
    'cerveja',
    'lareira',
    'conversa',
    'clientes',
    'comercio',
    'comida',
    'festa',
    'bardo',
    'estalajadeiro'
  ],

  floresta: [
    'floresta',
    'forest',
    'bosque',
    'woods',
    'arvores',
    'natureza',
    'folhas',
    'passaros',
    'animais',
    'insetos',
    'vento',
    'riacho',
    'rio',
    'cachoeira',
    'selva',
    'jungle',
    'clareira',
    'raizes',
    'vegetacao'
  ],

  cidade: [
    'cidade',
    'city',
    'vila',
    'village',
    'vilarejo',
    'rua',
    'ruas',
    'beco',
    'praca',
    'mercado',
    'guardas',
    'multidao',
    'pessoas',
    'comercio',
    'urbano',
    'medieval'
  ],

  castelo: [
    'castelo',
    'castle',
    'fortaleza',
    'fortress',
    'palacio',
    'palace',
    'torre',
    'tower',
    'corredor',
    'corredores',
    'salao',
    'nobre',
    'nobres',
    'coroa',
    'rei',
    'rainha'
  ],

  caverna: [
    'caverna',
    'cave',
    'cavern',
    'gruta',
    'grotto',
    'subterraneo',
    'underground',
    'profundezas',
    'depths',
    'estalactite',
    'cristal',
    'mina',
    'mine'
  ],

  masmorra: [
    'masmorra',
    'dungeon',
    'calabouco',
    'labirinto',
    'labyrinth',
    'prisao',
    'prison',
    'cela',
    'cativeiro',
    'esgoto',
    'esgotos',
    'sewers',
    'underdark',
    'submundo'
  ],

  templo: [
    'templo',
    'temple',
    'santuario',
    'shrine',
    'igreja',
    'church',
    'sagrado',
    'holy',
    'sacred',
    'religioso',
    'religiao',
    'ritual',
    'sacerdote'
  ],

  deserto: [
    'deserto',
    'desert',
    'oasis',
    'dunas',
    'dune',
    'areia',
    'sand',
    'arido',
    'calor',
    'vento'
  ],

  porto: [
    'porto',
    'harbor',
    'harbour',
    'navio',
    'ship',
    'navios',
    'piratas',
    'pirate',
    'mar',
    'sea',
    'oceano',
    'ocean',
    'costa',
    'shore',
    'praia',
    'beach',
    'enseada',
    'cove',
    'docas',
    'doca',
    'estaleiro'
  ],

  montanha: [
    'montanha',
    'mountain',
    'montanhas',
    'pico',
    'peak',
    'vale',
    'valley',
    'penhasco',
    'cliff',
    'neve',
    'snow',
    'gelo',
    'ice',
    'tundra',
    'abrigo'
  ],

  pantano: [
    'pantano',
    'swamp',
    'marsh',
    'pantanos',
    'brejo',
    'lama',
    'insetos',
    'nevoa',
    'agua'
  ],

  vila: [
    'vila',
    'vilarejo',
    'village',
    'aldeia',
    'aldeamento',
    'camponeses',
    'fazenda',
    'fazendas',
    'campo',
    'agricultura'
  ],

  mercado: [
    'mercado',
    'market',
    'bazar',
    'bazaar',
    'comercio',
    'comerciantes',
    'vendedor',
    'vendedores',
    'mercadoria',
    'especiarias',
    'ouro'
  ],

  forja: [
    'forja',
    'forge',
    'ferreiro',
    'blacksmith',
    'metal',
    'metais',
    'martelo',
    'marteladas',
    'fogo',
    'lava',
    'anao',
    'anoes'
  ],

  natureza: [
    'natureza',
    'nature',
    'animais',
    'animals',
    'passaros',
    'birds',
    'grilos',
    'insetos',
    'vento',
    'chuva',
    'agua',
    'rio',
    'riacho',
    'cachoeira'
  ],

  chuva: [
    'chuva',
    'rain',
    'tempestade',
    'storm',
    'trovao',
    'thunder',
    'relampago',
    'raios',
    'wet',
    'molhado'
  ],

  noite: [
    'noite',
    'night',
    'noturno',
    'noturna',
    'nighttime',
    'lua',
    'moon',
    'escuridao',
    'darkness'
  ],

  sombrio: [
    'sombrio',
    'sombria',
    'dark',
    'gloomy',
    'sinistro',
    'sinistra',
    'eerie',
    'creepy',
    'horror',
    'horrivel',
    'assombrado',
    'haunted',
    'medo',
    'fear',
    'pesadelo',
    'nightmare',
    'ameacador'
  ],

  magico: [
    'magico',
    'magical',
    'magic',
    'mistico',
    'mystic',
    'encantado',
    'enchanted',
    'feitico',
    'magia',
    'cristal',
    'fadas',
    'elfo',
    'elfico'
  ],

  inferno: [
    'inferno',
    'hell',
    'infernal',
    'hellish',
    'avernus',
    'demonios',
    'demons',
    'diabos',
    'devils',
    'magma',
    'lava',
    'chamas',
    'flames',
    'agonia',
    'desespero'
  ],

  guerra: [
    'batalha',
    'battle',
    'combate',
    'combat',
    'guerra',
    'war',
    'luta',
    'fight',
    'cerco',
    'siege',
    'exercito',
    'army',
    'soldados',
    'soldier',
    'arena',
    'invasao',
    'ataque',
    'ataques'
  ],

  viagem: [
    'viagem',
    'travel',
    'journey',
    'cavalgada',
    'horseback',
    'cavalos',
    'horses',
    'carroca',
    'diligencia',
    'navio',
    'ship',
    'estrada',
    'road'
  ],

  inverno: [
    'inverno',
    'winter',
    'neve',
    'snow',
    'gelo',
    'ice',
    'congelado',
    'frozen',
    'nevasca',
    'blizzard',
    'tundra',
    'artico',
    'frio',
    'gelado'
  ],

  ruinas: [
    'ruinas',
    'ruined',
    'ruin',
    'ruins',
    'destruido',
    'destruicao',
    'abandonado',
    'abandonada',
    'decadente'
  ],

  assustador: [
    'horror',
    'terror',
    'medo',
    'fear',
    'creepy',
    'eerie',
    'assombrado',
    'haunted',
    'sinistro',
    'sombrio',
    'pesadelo',
    'nightmare',
    'vampiros',
    'mortos-vivos',
    'mortos vivos',
    'undead'
  ],

  steampunk: [
    'steampunk',
    'engrenagens',
    'cogs',
    'maquinas',
    'machinery',
    'motor',
    'engine',
    'vapor',
    'steam',
    'mecanico',
    'mechanicus',
    'mechanus'
  ],

  relaxante: [
    'relaxante',
    'relaxing',
    'calmo',
    'calma',
    'calming',
    'peaceful',
    'pacifico',
    'quieto',
    'quiet',
    'suave',
    'soft'
  ],

  misterioso: [
    'misterioso',
    'misteriosa',
    'mysterious',
    'misterio',
    'mystery',
    'enigmatico',
    'enigmatic',
    'secreto',
    'segredo',
    'secrets',
    'enigmas'
  ],

  medieval: [
    'medieval',
    'cavaleiro',
    'knight',
    'castle',
    'castelo',
    'ferreiro',
    'blacksmith',
    'mercado',
    'market',
    'vila',
    'village',
    'taverna',
    'taberna',
    'guerra',
    'war'
  ],

  fantasia: [
    'fantasia',
    'fantasy',
    'rpg',
    'd&d',
    'dnd',
    'aventura',
    'adventure',
    'magico',
    'magical'
  ]
};

// ======================================================
// NORMALIZAÇÃO
// ======================================================

function normalizar(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// ======================================================
// TERMO EXATO
// ======================================================

function contemTermoExato(
  texto,
  termo
) {
  const textoNormalizado =
    normalizar(texto);

  const termoNormalizado =
    normalizar(termo);

  if (
    !textoNormalizado ||
    !termoNormalizado
  ) {
    return false;
  }

  const escapado =
    termoNormalizado.replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&'
    );

  const regex =
    new RegExp(
      `(^|[^a-z0-9])${escapado}([^a-z0-9]|$)`,
      'i'
    );

  return regex.test(
    textoNormalizado
  );
}

// ======================================================
// ADICIONAR TAG
// ======================================================

function adicionarTag(
  tags,
  tag
) {
  const normalizada =
    normalizar(tag);

  const existe =
    tags.some(
      atual =>
        normalizar(atual) ===
        normalizada
    );

  if (!existe) {
    tags.push(tag);
  }
}

// ======================================================
// PROCESSAR MÚSICAS
// ======================================================

let totalAlteradas = 0;

for (const musica of musicas) {
  if (
    !Array.isArray(
      musica.tags
    )
  ) {
    musica.tags = [];
  }

  const texto =
    `${musica.title} ${musica.tags.join(' ')}`;

  // ====================================================
  // CATEGORIAS
  // ====================================================

  for (
    const [categoria, palavras]
    of Object.entries(
      categorias
    )
  ) {
    const encontrou =
      palavras.some(
        palavra =>
          contemTermoExato(
            texto,
            palavra
          )
      );

    if (encontrou) {
      adicionarTag(
        musica.tags,
        categoria
      );
    }
  }

  // ====================================================
  // ALIASES DE TAVERNA
  // ====================================================

  const possuiTaverna =
    musica.tags.some(
      tag =>
        normalizar(tag) ===
        'taverna'
    );

  const possuiTaberna =
    musica.tags.some(
      tag =>
        normalizar(tag) ===
        'taberna'
    );

  if (
    possuiTaverna ||
    possuiTaberna
  ) {
    adicionarTag(
      musica.tags,
      'taverna'
    );

    adicionarTag(
      musica.tags,
      'taberna'
    );
  }

  // ====================================================
  // AMBIENTE
  // ====================================================

  adicionarTag(
    musica.tags,
    'ambiente'
  );

  totalAlteradas++;
}

// ======================================================
// SALVAR
// ======================================================

fs.writeFileSync(
  caminho,
  JSON.stringify(
    musicas,
    null,
    2
  ),
  'utf8'
);

console.log(
  `Tags atualizadas em ${totalAlteradas} músicas.`
);