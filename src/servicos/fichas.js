const fs = require('fs');
const path = require('path');

const pastaBase = path.join(
  __dirname,
  '..',
  '..',
  'data',
  'fichas'
);


// =========================================================
// GARANTIR PASTA
// =========================================================

function garantirPasta(guildId) {

  const pastaGuild =
    path.join(
      pastaBase,
      guildId
    );

  if (!fs.existsSync(pastaGuild)) {

    fs.mkdirSync(
      pastaGuild,
      {
        recursive: true
      }
    );
  }

  return pastaGuild;
}


// =========================================================
// CAMINHO DA FICHA
// =========================================================

function caminhoFicha(
  guildId,
  userId
) {

  return path.join(
    garantirPasta(guildId),
    `${userId}.json`
  );
}


// =========================================================
// CRIAR FICHA
// =========================================================

function criarFicha(
  guildId,
  userId,
  nome
) {

  const caminho =
    caminhoFicha(
      guildId,
      userId
    );

  if (fs.existsSync(caminho)) {
    return null;
  }


  const ficha = {

    // -----------------------------------------------------
    // IDENTIDADE
    // -----------------------------------------------------

    nome: nome,

    nivel: 1,

    xp: 0,

    classe: '',

    raca: '',

    antecedente: '',

    alinhamento: '',


    // -----------------------------------------------------
    // COMBATE
    // -----------------------------------------------------

    hp: 1,

    hpMax: 1,

    classeArmadura: 10,

    iniciativa: 0,

    velocidade: 9,

    dadoVida: '1d8',


    // -----------------------------------------------------
    // ATRIBUTOS
    // -----------------------------------------------------

    atributos: {

      for: 10,

      des: 10,

      con: 10,

      int: 10,

      sab: 10,

      car: 10

    },


    // -----------------------------------------------------
    // PROFICIÊNCIAS DE SALVAMENTO
    // -----------------------------------------------------

    salvaguardas: {

      for: false,

      des: false,

      con: false,

      int: false,

      sab: false,

      car: false

    },


    // -----------------------------------------------------
    // PERÍCIAS
    // -----------------------------------------------------

    pericias: {

      atletismo: false,

      acrobacia: false,

      furtividade: false,

      prestidigitacao: false,

      arcanismo: false,

      historia: false,

      investigacao: false,

      natureza: false,

      religiao: false,

      intuicao: false,

      lidarComAnimais: false,

      medicina: false,

      percepcao: false,

      sobrevivencia: false,

      atuacao: false,

      enganacao: false,

      intimidacao: false,

      persuasao: false

    },


    // -----------------------------------------------------
    // OUTROS
    // -----------------------------------------------------

    resistencias: [],

    imunidades: [],

    vulnerabilidades: [],


    // -----------------------------------------------------
    // INVENTÁRIO
    // -----------------------------------------------------

    inventario: [],


    // -----------------------------------------------------
    // MOEDAS
    // -----------------------------------------------------

    moedas: {

      ouro: 0,

      prata: 0,

      cobre: 0

    },


    // -----------------------------------------------------
    // MAGIAS
    // -----------------------------------------------------

    magias: [],


    // -----------------------------------------------------
    // HABILIDADES
    // -----------------------------------------------------

    habilidades: [],


    // -----------------------------------------------------
    // DESCRIÇÃO
    // -----------------------------------------------------

    descricao: '',

    aparencia: '',

    personalidade: '',

    historia: ''

  };


  fs.writeFileSync(

    caminho,

    JSON.stringify(
      ficha,
      null,
      2
    )

  );


  return ficha;
}


// =========================================================
// CARREGAR FICHA
// =========================================================

function carregarFicha(
  guildId,
  userId
) {

  const caminho =
    caminhoFicha(
      guildId,
      userId
    );

  if (!fs.existsSync(caminho)) {
    return null;
  }


  try {

    const ficha =
      JSON.parse(
        fs.readFileSync(
          caminho,
          'utf8'
        )
      );


    // =====================================================
    // MIGRAÇÃO / GARANTIR ESTRUTURAS
    // =====================================================

    ficha.atributos =
      ficha.atributos || {};


    ficha.atributos.for ??= 10;
    ficha.atributos.des ??= 10;
    ficha.atributos.con ??= 10;
    ficha.atributos.int ??= 10;
    ficha.atributos.sab ??= 10;
    ficha.atributos.car ??= 10;


    // -----------------------------------------------------
    // SALVAGUARDAS
    // -----------------------------------------------------

    ficha.salvaguardas =
      ficha.salvaguardas || {};


    ficha.salvaguardas.for ??= false;
    ficha.salvaguardas.des ??= false;
    ficha.salvaguardas.con ??= false;
    ficha.salvaguardas.int ??= false;
    ficha.salvaguardas.sab ??= false;
    ficha.salvaguardas.car ??= false;


    // -----------------------------------------------------
    // PERÍCIAS
    // -----------------------------------------------------

    ficha.pericias =
      ficha.pericias || {};


    ficha.pericias.atletismo ??= false;

    ficha.pericias.acrobacia ??= false;

    ficha.pericias.furtividade ??= false;

    ficha.pericias.prestidigitacao ??= false;

    ficha.pericias.arcanismo ??= false;

    ficha.pericias.historia ??= false;

    ficha.pericias.investigacao ??= false;

    ficha.pericias.natureza ??= false;

    ficha.pericias.religiao ??= false;

    ficha.pericias.intuicao ??= false;

    ficha.pericias.lidarComAnimais ??= false;

    ficha.pericias.medicina ??= false;

    ficha.pericias.percepcao ??= false;

    ficha.pericias.sobrevivencia ??= false;

    ficha.pericias.atuacao ??= false;

    ficha.pericias.enganacao ??= false;

    ficha.pericias.intimidacao ??= false;

    ficha.pericias.persuasao ??= false;


    // -----------------------------------------------------
    // ARRAYS
    // -----------------------------------------------------

    ficha.habilidades =
      Array.isArray(ficha.habilidades)
        ? ficha.habilidades
        : [];


    ficha.magias =
      Array.isArray(ficha.magias)
        ? ficha.magias
        : [];


    ficha.inventario =
      Array.isArray(ficha.inventario)
        ? ficha.inventario
        : [];


    // -----------------------------------------------------
    // MOEDAS
    // -----------------------------------------------------

    ficha.moedas =
      ficha.moedas || {};


    ficha.moedas.ouro ??= 0;
    ficha.moedas.prata ??= 0;
    ficha.moedas.cobre ??= 0;


    // -----------------------------------------------------
    // VALORES BÁSICOS
    // -----------------------------------------------------

    ficha.nivel ??= 1;

    ficha.xp ??= 0;

    ficha.hp ??= 1;

    ficha.hpMax ??= 1;

    ficha.classeArmadura ??= 10;

    ficha.iniciativa ??= 0;

    ficha.velocidade ??= 9;

    ficha.dadoVida ??= '1d8';


    return ficha;

  } catch (err) {

    console.error(
      'Erro ao carregar ficha:',
      err
    );

    return null;
  }
}


// =========================================================
// SALVAR FICHA
// =========================================================

function salvarFicha(
  guildId,
  userId,
  ficha
) {

  const caminho =
    caminhoFicha(
      guildId,
      userId
    );


  fs.writeFileSync(

    caminho,

    JSON.stringify(
      ficha,
      null,
      2
    )

  );


  return ficha;
}


// =========================================================
// APAGAR FICHA
// =========================================================

function apagarFicha(
  guildId,
  userId
) {

  const caminho =
    caminhoFicha(
      guildId,
      userId
    );


  if (!fs.existsSync(caminho)) {
    return false;
  }


  fs.unlinkSync(caminho);

  return true;
}


// =========================================================
// EXPORTAR
// =========================================================

module.exports = {

  criarFicha,

  carregarFicha,

  salvarFicha,

  apagarFicha

};