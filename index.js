const express = require('express');
const path = require('path');
const app = express();

app.use((req, res, next) => {
  res.set('Content-Security-Policy', "default-src 'self'");
  res.set('X-Content-Type-Options', 'nosniff');
  next();
});
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

async function fetchJson(url, options = {}, ms = 8000) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).host}`);
  return res.json();
}

async function getWeather(city) {
  const geo = await fetchJson(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
  );
  const place = geo.results?.[0];
  if (!place) return `I couldn't find a city called ${city}.`;

  const data = await fetchJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m`
  );
  const c = data.current;
  if (!c) throw new Error('No current weather in response');
  return `In ${place.name}, ${place.country}, it is ${c.temperature_2m} degrees Celsius, humidity ${c.relative_humidity_2m} percent, wind ${c.wind_speed_10m} kilometres per hour.`;
}

async function getWikiSummary(topic) {
  const data = await fetchJson(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic)}`,
    { headers: { 'User-Agent': 'LanternAssistant/1.0 (https://github.com/mrsfluffyrae)' } }
  );
  return data.type === 'disambiguation' ? null : data.extract;
}

function getLocalReply(message) {
  const text = message.toLowerCase();
  const now = new Date();
  const zone = { timeZone: 'Africa/Nairobi' }; // Vercel servers run on UTC

  if (/^(hi|hello|hey)\b/.test(text)) return 'Hello! How can I help you?';
  if (/\bwho are you\b/.test(text)) return 'I am your lantern voice assistant.';
  if (/\btime\b/.test(text) && /\b(what|tell)\b/.test(text)) {
    return `It is ${now.toLocaleTimeString('en-KE', { ...zone, hour: '2-digit', minute: '2-digit' })} in Nairobi.`;
  }
  if (/\b(date|what day)\b/.test(text)) {
    return `Today is ${now.toLocaleDateString('en-KE', { ...zone, weekday: 'long', day: 'numeric', month: 'long' })}.`;
  }
  return null;
}

async function getBotReply(message) {
  const weather = message.match(/\bweather\b.*?\b(?:in|for|at)\s+(.+)/i);
  if (weather) {
    const city = weather[1]
      .replace(/[?.!]+$/, '')
      .replace(/\s+(right now|today|now|please)$/i, '');
    try {
      return await getWeather(city);
    } catch (err) {
      console.error('Weather:', err.message);
      return "I can't reach the weather service right now.";
    }
  }

  const local = getLocalReply(message);
  if (local) return local;

  const wiki = message.match(/^(?:tell me about|who is|who was|what is|what are|wikipedia)\s+(?:an? |the )?(.+?)[?.!]*$/i);
  if (wiki) {
    try {
      const summary = await getWikiSummary(wiki[1]);
      if (summary) return summary;
    } catch (err) {
      console.error('Wikipedia:', err.message);
    }
    return `I couldn't find anything about ${wiki[1]}.`;
  }

  return 'I can tell you the time, the date, the weather in a city, or facts. Try "who is Alan Turing".';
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