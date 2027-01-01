const express = require('express');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const FUN_FACTS = [
  'Honey never spoils. Archaeologists have found pots of honey in ancient Egyptian tombs that are over 3,000 years old and still edible.',
  'Octopuses have three hearts and blue blood.',
  'A day on Venus is longer than a year on Venus because it rotates very slowly.',
  'Bananas are technically berries, while strawberries are not.',
  'Wombat poop is cube-shaped so it does not roll away.',
  'There are more stars in the observable universe than grains of sand on all the beaches on Earth.',
  'Sharks existed before trees. They have been around for over 400 million years.',
  'Your brain uses about 20 percent of your body’s total energy even though it makes up only 2 percent of its weight.',
  'Sea otters hold hands while sleeping so they do not drift apart.',
  'The shortest war in history lasted only 38 to 45 minutes between Britain and Zanzibar in 1896.'
];

const JOKES = [
  'Why do programmers prefer dark mode? Because light attracts bugs.',
  'I told my computer I needed a break, and now it will not stop sending me Kit Kat ads.',
  'Why was the math book sad? Because it had too many problems.',
  'What do you call a fake noodle? An impasta.',
  'Why did the scarecrow win an award? Because he was outstanding in his field.'
];

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

async function askPollinations(userMessage) {
  const prompt = [
    'You are Lantern, a warm, calm, and helpful voice assistant.',
    'Answer the user in 2 to 3 short, natural sentences suitable for reading aloud.',
    'Do not use markdown, asterisks, bullet points, or emojis.',
    `User: ${userMessage}`
  ].join(' ');

  try {
    const res = await fetch(
      `https://text.pollinations.ai/${encodeURIComponent(prompt)}`,
      { signal: AbortSignal.timeout(25000) }
    );
    if (res.ok) {
      const text = (await res.text())
        .replace(/[*_`#]/g, '')
        .trim();
      if (text) return text;
    }
  } catch (err) {
    console.error('Pollinations error:', err.message);
  }
  return null;
}

async function getWeather(city) {
  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
    );
    const geo = await geoRes.json();
    if (!geo.results || !geo.results.length) {
      return `I couldn't find a city named ${city}.`;
    }
    const { latitude, longitude, name, country } = geo.results[0];
    const wRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m`
    );
    const w = await wRes.json();
    const cur = w.current;
    return `In ${name}, ${country}, it's currently ${cur.temperature_2m} degrees Celsius with ${cur.relative_humidity_2m} percent humidity and wind at ${cur.wind_speed_10m} kilometers per hour.`;
  } catch (err) {
    console.error('Weather error:', err.message);
    return `I couldn't fetch the weather for ${city} right now.`;
  }
}

async function getWikiSummary(topic) {
  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic.trim())}`,
      { headers: { 'User-Agent': 'LanternVoiceAssistant/1.0 (educational project)' } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (data.type === 'standard' && data.extract) {
      return data.extract.split('. ').slice(0, 2).join('. ') + '.';
    }
    return null;
  } catch (err) {
    console.error('Wikipedia error:', err.message);
    return null;
  }
}

async function getBotReply(message) {
  const lower = message.toLowerCase().trim();

  // Catch empty or symbol-only input
  if (!/[a-z0-9]/.test(lower)) {
    return 'I did not catch any words there. Try asking me a question or saying hello.';
  }

  // Identity & capabilities
  if (/\b(who are you|what are you|your name)\b/.test(lower)) {
    return "I'm Lantern, your voice assistant. I can tell the time, check the weather, share fun facts, tell jokes, or look things up for you.";
  }
  if (/\b(what can you do|help)\b/.test(lower)) {
    return 'You can ask me for the time, date, weather in a city, a fun fact, a joke, or ask me who or what something is.';
  }

  // Greetings, politeness & goodbyes
  if (/\b(good morning|good afternoon|good evening)\b/.test(lower)) {
    return 'Hello! Hope your day is going well. What can I help you with?';
  }
  if (/\b(hi|hello|hey|greetings|sup)\b/.test(lower)) {
    return 'Hey there! Ask me for the time, weather, a fun fact, or any question.';
  }
  if (/\b(how are you|how is it going|how are you doing)\b/.test(lower)) {
    return "I'm glowing brightly and ready to help! What's on your mind?";
  }
  if (/\b(thank you|thanks|appreciate it)\b/.test(lower)) {
    return "You're very welcome! Let me know if you need anything else.";
  }
  if (/\b(sorry|my bad)\b/.test(lower)) {
    return 'No worries at all. What would you like to ask?';
  }
  if (/\b(bye|goodbye|see ya|see you|goodnight|good night)\b/.test(lower)) {
    return 'Goodbye! Come whisper to the lantern anytime.';
  }

  // Fun facts & jokes
  if (/\b(fun fact|random fact|fact|bored)\b/.test(lower)) {
    return pickRandom(FUN_FACTS);
  }
  if (/\b(joke|make me laugh|something funny)\b/.test(lower)) {
    return pickRandom(JOKES);
  }

  // Time & Date (East African Time)
  if (/\b(time|what time)\b/.test(lower)) {
    return `It's ${new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'Africa/Nairobi'
    })}.`;
  }
  if (/\b(date|today|what day)\b/.test(lower)) {
    return `Today is ${new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'Africa/Nairobi'
    })}.`;
  }

  // Weather
  const weatherMatch = lower.match(/weather\s+(?:in|for|at)\s+([a-z\s,'-]+)/);
  if (weatherMatch) {
    return await getWeather(weatherMatch[1].trim());
  }

  // Wikipedia / factual questions (with Pollinations AI fallback)
  const factMatch = lower.match(/^(?:who is|who was|what is|what are|tell me about|define)\s+(.+?)[\?.!]*$/);
  if (factMatch) {
    const topic = factMatch[1].trim();
    const summary = await getWikiSummary(topic);
    if (summary) return summary;

    const aiReply = await askPollinations(message);
    return aiReply || `I couldn't find anything about ${topic} right now. Try asking again in a moment.`;
  }

  // General messages -> Pollinations AI
  const aiReply = await askPollinations(message);
  return aiReply || "I'm thinking a bit slowly right now. Try asking me for the time, weather, a fun fact, or a joke.";
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.post('/api/chat', async (req, res) => {
  const message = req.body?.message;
  if (typeof message !== 'string' || !message.trim() || message.length > 500) {
    return res.status(400).json({ reply: 'Please send a message under 500 characters.' });
  }
  res.json({ reply: await getBotReply(message.trim()) });
});

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Chatbot running at http://localhost:${PORT}`));
}

module.exports = app;