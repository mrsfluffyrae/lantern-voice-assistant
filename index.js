const express = require('express');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

async function askPollinations(prompt) {
  try {
    const res = await fetch(
      `https://text.pollinations.ai/${encodeURIComponent(prompt)}`,
      { signal: AbortSignal.timeout(25000) }
    );
    if (res.ok) {
      const text = (await res.text()).trim();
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
    return `In ${name}, ${country}, it's currently ${cur.temperature_2m}°C with ${cur.relative_humidity_2m}% humidity and wind at ${cur.wind_speed_10m} km/h.`;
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

  // Built-in greetings and goodbyes
  if (/\b(hi|hello|hey|greetings)\b/.test(lower)) {
    return 'Hey there! Ask me for the time, date, weather, or any question.';
  }
  if (/\b(bye|goodbye|see ya|see you)\b/.test(lower)) {
    return 'Goodbye! Come whisper to the lantern anytime.';
  }

  // Time
  if (/\b(time|what time)\b/.test(lower)) {
    return `It's ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}.`;
  }

  // Date
  if (/\b(date|today|what day)\b/.test(lower)) {
    return `Today is ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}.`;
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

    const aiReply = await askPollinations(`Answer briefly in 2-3 sentences: ${message}`);
    return aiReply || `I couldn't find anything about ${topic}.`;
  }

  // General messages / single words -> Pollinations AI
  const aiReply = await askPollinations(`Answer briefly and clearly in 2-3 sentences: ${message}`);
  return aiReply || 'I can tell you the time, the date, the weather in a city, or facts. Try "who is Alan Turing".';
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