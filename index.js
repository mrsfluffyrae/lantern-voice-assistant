const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 10_000 });

app.use((req, res, next) => {
  res.set('Content-Security-Policy', "default-src 'self'");
  res.set('X-Content-Type-Options', 'nosniff');
  next();
});
app.use(express.static(path.join(__dirname, 'views')));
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
    { headers: { 'User-Agent': 'LanternAssistant/1.0 (your-email@example.com)' } }
  );
  return data.type === 'disambiguation' ? null : data.extract;
}

async function askAI(message) {
  const data = await fetchJson('http://localhost:11434/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'qwen2.5:1.5b',
      stream: false,
      messages: [
        { role: 'system', content: 'You are a voice assistant. Reply in one to three short sentences of plain text.' },
        { role: 'user', content: message },
      ],
    }),
  }, 60000);
  return data.message.content;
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

  const wiki = message.match(/^(?:tell me about|who is|who was|wikipedia)\s+(.+?)[?.!]*$/i);
  if (wiki) {
    try {
      const summary = await getWikiSummary(wiki[1]);
      if (summary) return summary;
    } catch (err) {
      console.error('Wikipedia:', err.message); // falls back to the AI
    }
  }

  try {
    return await askAI(message);
  } catch (err) {
    console.error('AI:', err.message);
    return "My AI model isn't responding. Check that Ollama is running.";
  }
}

io.on('connection', (socket) => {
  let busy = false;
  socket.on('chat message', async (text, ack) => {
    if (typeof ack !== 'function') return;
    if (typeof text !== 'string' || !text.trim() || text.length > 500) {
      return ack('Please send a message under 500 characters.');
    }
    if (busy) return ack("I'm still working on your last message.");
    busy = true;
    ack(await getBotReply(text.trim()));
    busy = false;
  });
});

server.listen(5000, '127.0.0.1', () => {
  console.log('Chatbot running at http://localhost:5000');
});