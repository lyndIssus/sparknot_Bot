require('dotenv').config();

// If you're using Node < 18, uncomment the next line:
// const fetch = require('node-fetch');

module.exports = {
  name: 'quest',

  async execute(msg) {
    const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

    async function generateQuest() {
      try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${OPENAI_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "gpt-4o", // safer than gpt-4o-mini if availability is an issue
            messages: [
              {
                role: "system",
                content: "You are a fantasy RPG quest generator. Create concise but vivid quests."
              },
              {
                role: "user",
                content: "Generate a random RPG quest with title, objective, location, NPC, and reward."
              }
            ],
            temperature: 0.9
          })
        });

        const data = await response.json();

        // 🔍 Debug full response
        console.log("OpenAI response:", data);

        // ❌ Handle API errors safely
        if (!response.ok || !data.choices || !data.choices.length) {
          console.error("OpenAI API error:", data);

          return msg.reply(
            "⚠️ Erro ao gerar missão. Verifique sua API key ou tente novamente."
          );
        }

        const quest = data.choices[0].message.content;

        return msg.reply(`🧭 Missão:\n${quest}`);

      } catch (error) {
        console.error("Unexpected error:", error);

        return msg.reply(
          "❌ Ocorreu um erro inesperado ao gerar a missão."
        );
      }
    }

    generateQuest();
  }
};