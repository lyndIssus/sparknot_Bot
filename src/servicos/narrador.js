const OpenAI = require('openai');
const { spawn } = require('child_process');
const ffmpegPath = require('ffmpeg-static');
const players = require('../jogador');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const VOLUME_AMBIENTE_NARRACAO = 0.15;

async function converterParaPCM48(audioBuffer) {
  return new Promise((resolve, reject) => {

    const ffmpeg = spawn(ffmpegPath, [
      '-f',
      's16le',

      '-ar',
      '24000',

      '-ac',
      '1',

      '-i',
      'pipe:0',

      '-f',
      's16le',

      '-ar',
      '48000',

      '-ac',
      '2',

      'pipe:1'
    ]);

    const chunks = [];

    ffmpeg.stdout.on('data', chunk => {
      chunks.push(chunk);
    });

    ffmpeg.stderr.on('data', () => {});

    ffmpeg.on('error', reject);

    ffmpeg.on('close', code => {

      if (code !== 0) {
        return reject(
          new Error(
            `FFmpeg encerrou com código ${code}`
          )
        );
      }

      resolve(
        Buffer.concat(chunks)
      );
    });

    ffmpeg.stdin.on('error', err => {

      if (err.code !== 'EPIPE') {
        reject(err);
      }

    });

    ffmpeg.stdin.end(audioBuffer);
  });
}


async function falar(guildId, texto) {

  const data = players.get(guildId);

  if (!data) {
    throw new Error(
      'Nenhum player ativo nesse servidor.'
    );
  }

  if (!data.mixer) {
    throw new Error(
      'Mixer de áudio não encontrado.'
    );
  }

  if (!texto || !texto.trim()) {
    return;
  }

  console.log(
    `[NARRADOR] Gerando voz para ${guildId}`
  );

  try {

    const resposta =
      await openai.audio.speech.create({

        model: 'gpt-4o-mini-tts',

        voice: 'onyx',

        input: texto,

        instructions:
          'Você é o narrador de uma campanha de RPG de fantasia. ' +
          'Fale de forma cinematográfica, imersiva, séria e natural. ' +
          'Use ritmo de mestre de RPG. ' +
          'Não leia títulos, tags ou instruções. ' +
          'Não faça sons ou efeitos sonoros.',

        response_format: 'pcm',

        speed: 1.15
      });

    const arrayBuffer =
      await resposta.arrayBuffer();

    const audioBuffer =
      Buffer.from(arrayBuffer);

    const audioPCM =
      await converterParaPCM48(
        audioBuffer
      );

    /*
     * Marca que o narrador está falando.
     */
    data.narrando = true;

    /*
     * Abaixa a música.
     */
    data.mixer.setVolume(
      VOLUME_AMBIENTE_NARRACAO
    );

    /*
     * Quando a voz terminar,
     * o MixerPCM já restaura o volume
     * para 1.
     */
    data.mixer.addVoice(
      audioPCM
    );

    console.log(
      '[NARRADOR] Voz adicionada ao mixer.'
    );

  } catch (err) {

    /*
     * Caso alguma coisa dê errado,
     * garante que a música não fique baixa.
     */
    data.narrando = false;

    if (data.mixer) {
      data.mixer.setVolume(1);
    }

    throw err;
  }
}


module.exports = {
  falar
};