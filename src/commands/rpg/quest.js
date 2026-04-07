import 'dotenv/config'
module.exports = {
  name: 'quest',
  
  async execute(msg) {
    // generateQuest.js
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

async function generateQuest() {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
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
  const quest = data.choices[0].message.content;

  console.log(quest);
  return msg.reply(`Missão: ${quest}`);
  
}

generateQuest().catch(console.error);


  }
};