const fs = require('fs');
const path = require('path');

const API_BASE =
  'https://api.open5e.com/v2/creatures/?document__key=srd-2014';

const pastaDestino = path.join(
  __dirname,
  '..',
  'data',
  'criaturas',
  'npcs'
);

const LIMITE_POR_PAGINA = 50;

// ============================================================
// NPCs do D&D 5e SRD 5.1
// ============================================================

const NPCS_SRD = new Set([
  'acolyte',
  'archmage',
  'assassin',
  'bandit',
  'bard',
  'berserker',
  'commoner',
  'cultist',
  'druid',
  'gladiator',
  'guard',
  'knight',
  'mage',
  'noble',
  'priest',
  'scout',
  'spy',
  'thug',
  'tribal warrior',
  'veteran'
]);

// ============================================================
// Traduções
// ============================================================

const TRADUCOES = {
  acolyte: 'Acólito',
  archmage: 'Arquimago',
  assassin: 'Assassino',
  bandit: 'Bandido',
  bard: 'Bardo',
  berserker: 'Berserker',
  commoner: 'Aldeão Comum',
  cultist: 'Cultista',
  druid: 'Druida',
  gladiator: 'Gladiador',
  guard: 'Guarda',
  knight: 'Cavaleiro',
  mage: 'Mago',
  noble: 'Nobre',
  priest: 'Sacerdote',
  scout: 'Batedor',
  spy: 'Espião',
  thug: 'Capanga',
  'tribal warrior': 'Guerreiro Tribal',
  veteran: 'Veterano'
};

const TAMANHOS = {
  tiny: 'Minúsculo',
  small: 'Pequeno',
  medium: 'Médio',
  large: 'Grande',
  huge: 'Enorme',
  gargantuan: 'Colossal'
};

const TIPOS = {
  humanoid: 'Humanoide',
  aberration: 'Aberração',
  beast: 'Besta',
  celestial: 'Celestial',
  construct: 'Constructo',
  dragon: 'Dragão',
  elemental: 'Elemental',
  fey: 'Fada',
  fiend: 'Corruptor',
  giant: 'Gigante',
  monstrosity: 'Monstruosidade',
  ooze: 'Gosma',
  plant: 'Planta',
  undead: 'Morto-vivo'
};

// ============================================================
// Utilidades
// ============================================================

function normalizarTexto(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function normalizarNomeArquivo(nome) {
  return normalizarTexto(nome)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function traduzirTamanho(tamanho) {
  const chave = normalizarTexto(tamanho);
  return TAMANHOS[chave] || tamanho || '';
}

function traduzirTipo(tipo) {
  if (!tipo) return '';

  if (typeof tipo === 'string') {
    const chave = normalizarTexto(tipo);
    return TIPOS[chave] || tipo;
  }

  if (typeof tipo === 'object') {
    const nome = tipo.name || tipo.type || '';
    const chave = normalizarTexto(nome);
    return TIPOS[chave] || nome;
  }

  return String(tipo);
}

function pegarPrimeiroNumero(valor, fallback = 0) {
  if (typeof valor === 'number') {
    return valor;
  }

  if (typeof valor === 'string') {
    const numero = Number(valor.match(/\d+/)?.[0]);

    if (!Number.isNaN(numero)) {
      return numero;
    }
  }

  return fallback;
}

function converterCR(cr) {
  if (typeof cr === 'number') {
    return cr;
  }

  if (!cr) {
    return 0;
  }

  const texto = String(cr).trim();

  const fracoes = {
    '1/8': 0.125,
    '1/4': 0.25,
    '1/2': 0.5
  };

  if (fracoes[texto]) {
    return fracoes[texto];
  }

  const numero = Number(texto);

  if (!Number.isNaN(numero)) {
    return numero;
  }

  return 0;
}

function extrairTexto(valor) {
  if (!valor) return '';

  if (typeof valor === 'string') {
    return valor;
  }

  if (typeof valor === 'object') {
    return (
      valor.desc ||
      valor.description ||
      valor.text ||
      valor.name ||
      ''
    );
  }

  return String(valor);
}

function extrairListaTexto(lista) {
  if (!Array.isArray(lista)) {
    return [];
  }

  return lista
    .map(item => {
      if (typeof item === 'string') {
        return item;
      }

      if (typeof item === 'object') {
        const nome = item.name || '';
        const descricao =
          item.desc ||
          item.description ||
          item.text ||
          '';

        if (nome && descricao) {
          return `${nome}: ${descricao}`;
        }

        return nome || descricao;
      }

      return String(item);
    })
    .filter(Boolean);
}

// ============================================================
// Atributos
// ============================================================

function extrairAtributos(monstro) {
  const atributos = monstro.ability_scores || monstro.attributes || {};

  return {
    for: Number(
      atributos.strength ??
      atributos.str ??
      monstro.strength ??
      10
    ),

    des: Number(
      atributos.dexterity ??
      atributos.dex ??
      monstro.dexterity ??
      10
    ),

    con: Number(
      atributos.constitution ??
      atributos.con ??
      monstro.constitution ??
      10
    ),

    int: Number(
      atributos.intelligence ??
      atributos.int ??
      monstro.intelligence ??
      10
    ),

    sab: Number(
      atributos.wisdom ??
      atributos.wis ??
      monstro.wisdom ??
      10
    ),

    car: Number(
      atributos.charisma ??
      atributos.cha ??
      monstro.charisma ??
      10
    )
  };
}

// ============================================================
// Velocidade
// ============================================================

function extrairVelocidade(monstro) {
  const speed = monstro.speed || monstro.speeds;

  if (!speed) {
    return '9m';
  }

  if (typeof speed === 'string') {
    return speed;
  }

  if (typeof speed === 'object') {
    const partes = [];

    for (const [tipo, valor] of Object.entries(speed)) {
      if (valor == null) continue;

      if (typeof valor === 'object') {
        if (valor.distance != null) {
          partes.push(`${tipo}: ${valor.distance}`);
        } else {
          partes.push(`${tipo}: ${valor}`);
        }
      } else {
        partes.push(`${tipo}: ${valor}`);
      }
    }

    if (partes.length) {
      return partes.join(', ');
    }
  }

  return '9m';
}

// ============================================================
// CA
// ============================================================

function extrairCA(monstro) {
  const ac =
    monstro.armor_class ??
    monstro.armor_class_value ??
    monstro.ac;

  if (typeof ac === 'number') {
    return ac;
  }

  if (typeof ac === 'string') {
    return pegarPrimeiroNumero(ac, 10);
  }

  if (Array.isArray(ac)) {
    const primeiro = ac[0];

    if (typeof primeiro === 'number') {
      return primeiro;
    }

    if (typeof primeiro === 'object') {
      return Number(
        primeiro.value ??
        primeiro.ac ??
        primeiro.base ??
        10
      );
    }
  }

  if (typeof ac === 'object' && ac !== null) {
    return Number(
      ac.value ??
      ac.ac ??
      ac.base ??
      10
    );
  }

  return 10;
}

// ============================================================
// HP
// ============================================================

function extrairHP(monstro) {
  const hp =
    monstro.hit_points ??
    monstro.hp ??
    monstro.hit_points_value;

  if (typeof hp === 'number') {
    return hp;
  }

  if (typeof hp === 'string') {
    return pegarPrimeiroNumero(hp, 1);
  }

  if (typeof hp === 'object' && hp !== null) {
    return Number(
      hp.average ??
      hp.value ??
      hp.hp ??
      1
    );
  }

  return 1;
}

// ============================================================
// Habilidades
// ============================================================

function extrairHabilidades(monstro) {
  return extrairListaTexto(
    monstro.special_abilities ||
    monstro.special_traits ||
    monstro.traits ||
    []
  );
}

// ============================================================
// Ações
// ============================================================

function extrairAcoes(monstro) {
  return extrairListaTexto(
    monstro.actions ||
    []
  );
}

// ============================================================
// Descrição
// ============================================================

function extrairDescricao(monstro) {
  return (
    extrairTexto(monstro.description) ||
    extrairTexto(monstro.desc) ||
    extrairTexto(monstro.about) ||
    ''
  );
}

// ============================================================
// Converter criatura da API para nossa ficha
// ============================================================

function converterNPC(monstro) {
  const nomeOriginal =
    monstro.name ||
    monstro.title ||
    'NPC sem nome';

  const nomeNormalizado = normalizarTexto(nomeOriginal);

  return {
    nome:
      TRADUCOES[nomeNormalizado] ||
      nomeOriginal,

    nomeOriginal,

    tipo: 'NPC',

    subtipo:
      traduzirTipo(monstro.type) ||
      'Humanoide',

    papel: 'NPC',

    tamanho:
      traduzirTamanho(monstro.size) ||
      'Médio',

    alinhamento:
      monstro.alignment ||
      'Qualquer alinhamento',

    ca: extrairCA(monstro),

    hp: extrairHP(monstro),

    velocidade:
      extrairVelocidade(monstro),

    desafio:
      converterCR(
        monstro.challenge_rating ??
        monstro.cr ??
        0
      ),

    atributos:
      extrairAtributos(monstro),

    habilidades:
      extrairHabilidades(monstro),

    acoes:
      extrairAcoes(monstro),

    descricao:
      extrairDescricao(monstro),

    origem: {
      sistema: 'D&D 5e',
      documento: 'SRD 5.1',
      fonte: 'Open5e'
    }
  };
}

// ============================================================
// Criar pasta
// ============================================================

function garantirPasta() {
  if (!fs.existsSync(pastaDestino)) {
    fs.mkdirSync(pastaDestino, {
      recursive: true
    });
  }
}

// ============================================================
// Limpar NPCs antigos
// ============================================================

function limparNPCs() {
  garantirPasta();

  const arquivos = fs.readdirSync(pastaDestino);

  let removidos = 0;

  for (const arquivo of arquivos) {
    if (!arquivo.endsWith('.json')) {
      continue;
    }

    const caminho = path.join(
      pastaDestino,
      arquivo
    );

    fs.unlinkSync(caminho);
    removidos++;
  }

  console.log(
    `🧹 ${removidos} arquivo(s) antigo(s) removido(s).`
  );
}

// ============================================================
// Verificar se é um NPC que queremos
// ============================================================

function ehNPC(monstro) {
  const nome = normalizarTexto(
    monstro.name ||
    monstro.title ||
    ''
  );

  return NPCS_SRD.has(nome);
}

// ============================================================
// Salvar NPC
// ============================================================

function salvarNPC(npc) {
  const nomeArquivo =
    `${normalizarNomeArquivo(npc.nome)}.json`;

  const caminho =
    path.join(
      pastaDestino,
      nomeArquivo
    );

  fs.writeFileSync(
    caminho,
    JSON.stringify(npc, null, 2),
    'utf8'
  );

  return caminho;
}

// ============================================================
// Buscar API
// ============================================================

async function buscarPagina(url) {
  const resposta = await fetch(url);

  if (!resposta.ok) {
    throw new Error(
      `HTTP ${resposta.status} - ${resposta.statusText}`
    );
  }

  return resposta.json();
}

// ============================================================
// IMPORTAÇÃO
// ============================================================

async function importar() {
  console.log('');
  console.log('==========================================');
  console.log('      IMPORTADOR DE NPCs - D&D 5e');
  console.log('==========================================');
  console.log('');

  console.log(
    '📁 Destino:',
    pastaDestino
  );

  console.log(
    '📚 Fonte: D&D 5e SRD 5.1'
  );

  console.log('');

  garantirPasta();

  // Limpa somente a pasta de NPCs
  limparNPCs();

  let url =
    `${API_BASE}&limit=${LIMITE_POR_PAGINA}`;

  let encontrados = 0;
  let importados = 0;
  let ignorados = 0;
  let pagina = 0;

  const importadosNomes = [];

  while (url) {
    pagina++;

    console.log(
      `🌐 Baixando página ${pagina}...`
    );

    const dados =
      await buscarPagina(url);

    const resultados =
      dados.results || [];

    encontrados += resultados.length;

    for (const monstro of resultados) {
      if (!ehNPC(monstro)) {
        ignorados++;
        continue;
      }

      const npc =
        converterNPC(monstro);

      salvarNPC(npc);

      importados++;

      importadosNomes.push(
        npc.nome
      );

      console.log(
        `   ✅ ${npc.nome} | CR ${npc.desafio}`
      );
    }

    url =
      dados.next || null;
  }

  console.log('');
  console.log('==========================================');
  console.log('             IMPORTAÇÃO OK');
  console.log('==========================================');
  console.log('');

  console.log(
    `📦 Criaturas analisadas: ${encontrados}`
  );

  console.log(
    `🧑 NPCs importados: ${importados}`
  );

  console.log(
    `⏭️ Ignorados: ${ignorados}`
  );

  console.log('');

  if (importadosNomes.length) {
    console.log('NPCs importados:');

    for (const nome of importadosNomes) {
      console.log(`   • ${nome}`);
    }
  }

  console.log('');

  console.log(
    `📁 Arquivos salvos em: ${pastaDestino}`
  );

  console.log('');
}

// ============================================================
// EXECUTAR
// ============================================================

importar().catch(erro => {
  console.error('');
  console.error('❌ ERRO DURANTE A IMPORTAÇÃO');
  console.error('');
  console.error(erro);
  console.error('');
  process.exit(1);
});