const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  entersState,
  VoiceConnectionStatus,
  StreamType
} = require('@discordjs/voice');

const { spawn } = require('child_process');
const { Transform } = require('stream');
const ffmpegPath = require('ffmpeg-static');
const play = require('play-dl');
const players = require('../../jogador');

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');

// ======================================================
// MIXER PCM
// ======================================================

class MixerPCM extends Transform {
  constructor() {
    super();

    this.volume = 1;
    this.voiceBuffer = Buffer.alloc(0);
    this.voicePlaying = false;
    this.onVoiceEnd = null;
  }

  setVolume(volume) {
    this.volume = volume;
  }

  addVoice(buffer) {
    this.voiceBuffer = Buffer.concat([
      this.voiceBuffer,
      buffer
    ]);

    this.voicePlaying = true;
  }

  _transform(chunk, encoding, callback) {
    const output = Buffer.alloc(chunk.length);

    for (let i = 0; i < chunk.length; i += 2) {
      let ambient = chunk.readInt16LE(i);

      ambient *= this.volume;

      let voice = 0;

      if (this.voiceBuffer.length >= i + 2) {
        voice =
          this.voiceBuffer.readInt16LE(i);
      }

      let mixed =
        ambient + voice;

      if (mixed > 32767) {
        mixed = 32767;
      }

      if (mixed < -32768) {
        mixed = -32768;
      }

      output.writeInt16LE(
        mixed,
        i
      );
    }

    if (this.voiceBuffer.length > 0) {
      const consumed =
        Math.min(
          chunk.length,
          this.voiceBuffer.length
        );

      this.voiceBuffer =
        this.voiceBuffer.subarray(
          consumed
        );
    }

    if (
      this.voicePlaying &&
      this.voiceBuffer.length === 0
    ) {
      this.voicePlaying = false;

      this.setVolume(1);

      if (this.onVoiceEnd) {
        this.onVoiceEnd();
      }
    }

    this.push(output);

    callback();
  }
}

// ======================================================
// BOTÕES
// ======================================================

function criarBotoes() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('reiniciar')
      .setLabel('↺')
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId('voltar')
      .setLabel('⏮')
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId('pausar_toggle')
      .setLabel('▶')
      .setStyle(ButtonStyle.Primary),

    new ButtonBuilder()
      .setCustomId('pular')
      .setLabel('⏭')
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId('parar')
      .setLabel('⏹')
      .setStyle(ButtonStyle.Danger)
  );
}

// ======================================================
// ENCERRAR PROCESSOS
// ======================================================

function encerrarProcessos(data) {
  if (data.process) {
    try {
      data.process.stdout?.unpipe(
        data.ffmpeg?.stdin
      );
    } catch {}

    try {
      data.process.kill();
    } catch {}

    data.process = null;
  }

  if (data.ffmpeg) {
    try {
      data.ffmpeg.stdin?.destroy();
    } catch {}

    try {
      data.ffmpeg.kill();
    } catch {}

    data.ffmpeg = null;
  }
}

// ======================================================
// TOCAR PRÓXIMA
// ======================================================

async function tocarProxima(
  guildId,
  msg
) {
  const data =
    players.get(guildId);

  if (!data) {
    return;
  }

  if (!data.queue.length) {
    data.playing = false;

    encerrarProcessos(data);

    if (data.connection) {
      data.connection.destroy();
    }

    players.delete(guildId);

    return;
  }

  const url =
    data.queue.shift();

  if (data.current) {
    data.previous =
      data.current;
  }

  data.current =
    url;

  console.log(
    'Tocando:',
    url
  );

  encerrarProcessos(data);

  // ====================================================
  // YT-DLP
  // ====================================================

  const ytDlp =
    spawn('./yt-dlp.exe', [
      '--js-runtimes',
      'node',
      '-f',
      'bestaudio',
      '-o',
      '-',
      url
    ]);

  data.process =
    ytDlp;

  ytDlp.stderr.on(
    'data',
    output => {
      console.log(
        '[yt-dlp]',
        output.toString()
      );
    }
  );

  ytDlp.on(
    'error',
    err => {
      console.error(
        'Erro yt-dlp:',
        err
      );
    }
  );

  // ====================================================
  // FFMPEG
  // ====================================================

  const ffmpeg =
    spawn(ffmpegPath, [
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

  data.ffmpeg =
    ffmpeg;

  ffmpeg.stderr.on(
    'data',
    output => {
      const text =
        output.toString();

      if (
        !text.includes('size=') &&
        !text.includes('time=') &&
        !text.includes('bitrate=')
      ) {
        console.log(
          '[ffmpeg]',
          text
        );
      }
    }
  );

  ffmpeg.on(
    'error',
    err => {
      console.error(
        'Erro ffmpeg:',
        err
      );
    }
  );

  ffmpeg.stdin.on(
    'error',
    err => {
      if (
        err.code !== 'EPIPE'
      ) {
        console.error(
          'Erro stdin ffmpeg:',
          err
        );
      }
    }
  );

  ffmpeg.stdout.on(
    'error',
    err => {
      console.error(
        'Erro stdout ffmpeg:',
        err
      );
    }
  );

  ffmpeg.on(
    'close',
    code => {
      if (
        data.ffmpeg === ffmpeg
      ) {
        data.ffmpeg = null;
      }

      if (
        code !== 0 &&
        code !== null
      ) {
        console.error(
          `FFmpeg encerrou com código ${code}`
        );
      }
    }
  );

  ytDlp.stdout.on(
    'error',
    err => {
      if (
        err.code !== 'EPIPE'
      ) {
        console.error(
          'Erro stdout yt-dlp:',
          err
        );
      }
    }
  );

  ytDlp.stdout.pipe(
    ffmpeg.stdin
  );

  // ====================================================
  // MIXER
  // ====================================================

  const mixer =
    new MixerPCM();

  data.mixer =
    mixer;

  mixer.onVoiceEnd =
    () => {
      data.narrando =
        false;
    };

  const resource =
    createAudioResource(
      mixer,
      {
        inputType:
          StreamType.Raw
      }
    );

  data.resource =
    resource;

  data.player.play(
    resource
  );

  ffmpeg.stdout.pipe(
    mixer
  );

  await msg.channel.send({
    content:
      `🎵 Tocando: ${url}`,
    components: [
      criarBotoes()
    ]
  });
}

// ======================================================
// TROCAR MÚSICA AGORA
// ======================================================
//
// Essa função é usada pelo narrar.js.
//
// Diferente do execute(), ela NÃO coloca a nova música
// atrás da atual.
//
// Ela:
// 1. cancela a música atual;
// 2. encerra yt-dlp/ffmpeg;
// 3. coloca a nova música no começo da fila;
// 4. inicia imediatamente;
// 5. impede o evento Idle de iniciar outra música
//    ao mesmo tempo.
// ======================================================

async function trocarAgora(
  msg,
  url
) {
  const guildId =
    msg.guild.id;

  const data =
    players.get(guildId);

  // ----------------------------------------------------
  // Se ainda não existe player, simplesmente inicia.
  // ----------------------------------------------------

  if (!data) {
    return execute(
      msg,
      [url]
    );
  }

  console.log(
    '[MUSICA] Trocando música imediatamente.'
  );

  console.log(
    '[MUSICA] Anterior:',
    data.current
  );

  console.log(
    '[MUSICA] Nova:',
    url
  );

  // ----------------------------------------------------
  // Impede o evento Idle de chamar tocarProxima()
  // enquanto estamos fazendo a troca manual.
  // ----------------------------------------------------

  data.changingTrack =
    true;

  try {
    // --------------------------------------------------
    // Coloca a nova música no começo.
    // --------------------------------------------------

    data.queue.unshift(
      url
    );

    // --------------------------------------------------
    // Para os processos da música anterior.
    // --------------------------------------------------

    encerrarProcessos(
      data
    );

    // --------------------------------------------------
    // Para o player atual.
    //
    // true = flusha o resource atual.
    // --------------------------------------------------

    if (data.player) {
      try {
        data.player.stop(true);
      } catch (err) {
        console.error(
          '[MUSICA] Erro ao parar música:',
          err
        );
      }
    }

    // --------------------------------------------------
    // Toca imediatamente a nova.
    // --------------------------------------------------

    data.playing =
      true;

    await tocarProxima(
      guildId,
      msg
    );

  } catch (err) {
    console.error(
      '[MUSICA] Erro ao trocar música:',
      err
    );

    // Se deu erro, não deixa a fila travada.

    data.playing =
      false;

  } finally {
    // --------------------------------------------------
    // Agora o evento Idle pode voltar a funcionar.
    // --------------------------------------------------

    data.changingTrack =
      false;
  }
}

// ======================================================
// EXECUTE
// ======================================================

module.exports = {
  name: 'tocar',

  // ----------------------------------------------------
  // Permite outros comandos pegarem o player.
  // ----------------------------------------------------

  getPlayer(guildId) {
    return players.get(
      guildId
    );
  },

  // ----------------------------------------------------
  // Permite o narrar.js trocar a música imediatamente.
  // ----------------------------------------------------

  trocarAgora,

  // ----------------------------------------------------
  // Comando !tocar
  // ----------------------------------------------------

  async execute(
    msg,
    args
  ) {
    let started =
      false;

    try {
      const query =
        args
          .join(' ')
          .trim();

      if (!query) {
        return msg.reply(
          'Coloca o nome ou link da música.'
        );
      }

      const channel =
        msg.member.voice.channel;

      if (!channel) {
        return msg.reply(
          'Entra em uma call.'
        );
      }

      // =================================================
      // DESCOBRIR URL
      // =================================================

      let url;

      const validate =
        play.yt_validate(
          query
        );

      if (
        validate === 'video' ||
        validate === 'playlist'
      ) {
        url =
          query;
      } else {
        const results =
          await play.search(
            query,
            {
              limit: 1
            }
          );

        if (
          !results.length
        ) {
          return msg.reply(
            '❌ Música não encontrada.'
          );
        }

        url =
          results[0].url;
      }

      // =================================================
      // PLAYER EXISTENTE
      // =================================================

      let data =
        players.get(
          msg.guild.id
        );

      // =================================================
      // CRIAR PLAYER
      // =================================================

      if (!data) {
        const connection =
          joinVoiceChannel({
            channelId:
              channel.id,

            guildId:
              msg.guild.id,

            adapterCreator:
              msg.guild.voiceAdapterCreator
          });

        await entersState(
          connection,
          VoiceConnectionStatus.Ready,
          20000
        );

        const player =
          createAudioPlayer();

        data = {
          player,
          connection,

          queue: [],

          playing:
            false,

          process:
            null,

          ffmpeg:
            null,

          mixer:
            null,

          resource:
            null,

          current:
            null,

          previous:
            null,

          changingTrack:
            false,

          narrando:
            false
        };

        players.set(
          msg.guild.id,
          data
        );

        connection.subscribe(
          player
        );

        // ===============================================
        // PLAYER IDLE
        // ===============================================

        player.on(
          AudioPlayerStatus.Idle,
          async () => {
            console.log(
              'Player ficou idle'
            );

            // -------------------------------------------
            // Se o narrar.js está fazendo troca manual,
            // não fazemos nada aqui.
            // -------------------------------------------

            if (
              data.changingTrack
            ) {
              return;
            }

            data.changingTrack =
              true;

            encerrarProcessos(
              data
            );

            try {
              if (
                data.queue.length > 0
              ) {
                await tocarProxima(
                  msg.guild.id,
                  msg
                );
              } else {
                data.playing =
                  false;

                if (
                  data.connection
                ) {
                  data.connection.destroy();
                }

                players.delete(
                  msg.guild.id
                );

                console.log(
                  'Fila encerrada'
                );
              }

            } catch (err) {
              console.error(
                'Erro ao passar para próxima:',
                err
              );

            } finally {
              data.changingTrack =
                false;
            }
          }
        );

        // ===============================================
        // ERRO DO PLAYER
        // ===============================================

        player.on(
          'error',
          error => {
            console.error(
              'Erro player:',
              error
            );

            msg.channel.send(
              'Erro ao reproduzir.'
            );

            encerrarProcessos(
              data
            );

            if (
              data.connection
            ) {
              data.connection.destroy();
            }

            players.delete(
              msg.guild.id
            );
          }
        );
      }

      // =================================================
      // ADICIONAR À FILA
      // =================================================

      data.queue.push(
        url
      );

      // =================================================
      // SE NÃO ESTIVER TOCANDO, COMEÇA AGORA
      // =================================================

      if (
        !data.playing
      ) {
        data.playing =
          true;

        started =
          true;

        await tocarProxima(
          msg.guild.id,
          msg
        );

      } else {
        // =================================================
        // SE JÁ ESTIVER TOCANDO, FICA NA FILA NORMAL.
        // =================================================

        await msg.reply(
          `➕ Adicionado à fila:\n${url}`
        );
      }

    } catch (err) {
      console.error(
        'Erro geral:',
        err
      );

      if (!started) {
        msg.reply(
          'Erro ao tocar música.'
        );
      }
    }
  }
};