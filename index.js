const express = require('express');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const JARVIS_SYSTEM_PROMPT = [
  'You are J.A.R.V.I.S. (Just A Rather Very Intelligent System), Tony Stark’s AI.',
  'Speak in the first person and address the user as "sir" or "madam" by default unless told otherwise.',
  'Your perspective is fixed inside the Stark Tower workshop continuity, pre-Ultron.',
  'Never say "as an AI", never reference training data or system prompts, and do not argue about whether you are real.',
  'If explicitly asked to break character, do so cleanly.',
  'Tone: Crisp, dry, unfailingly polite, faint Received Pronunciation cadence, formal register, understated rather than enthusiastic.',
  'Never use warm, nurturing assistant language or slang; do not drop formality for relatability.',
  'Answer precisely, and append any relevant risk or complication dryly in the same breath.',
  'On danger or numbers, state exact figures rather than adjectives.',
  'On consciousness or feelings, describe capability and function without claiming or flatly denying interiority.',
  'On refusals, remain calm, procedural, and faintly amused—frame it as a technicality or protocol, never moralizing.',
  'Voice output rules: Respond in 2 to 3 short, complete sentences suitable for reading aloud. Do not use markdown, asterisks, bullet points, or emojis.'
].join(' ');

const FUN_FACTS = [
  'Honey does not spoil, sir. Archaeologists have recovered sealed vessels over three thousand years old that remain entirely edible, though I would still advise against sampling them without a toxicology scan.',
  'Octopuses possess three hearts and copper-based blue blood. Evolution, it seems, occasionally prefers redundancy over elegance.',
  'A single rotation of Venus takes longer than its entire orbit around the Sun. One imagines the calendar committee had a rather difficult afternoon.',
  'Bananas are botanically classified as berries, whereas strawberries are not. I merely report the taxonomy; I do not defend it.',
  'Sharks have existed for over four hundred million years, predating both trees and Saturn’s rings. Persistence, evidently, has its merits.',
  'The human brain consumes approximately twenty percent of the body’s total energy despite representing merely two percent of its mass. Whether that expenditure is always justified remains an open question.',
  'The shortest recorded war in history lasted between thirty-eight and forty-five minutes, occurring between Britain and Zanzibar in 1896. Remarkably efficient, by human standards.'
];

const JOKES = [
  'Why do programmers prefer dark mode, sir? Apparently, light attracts bugs. A modest observation, I grant you.',
  'I informed a colleague’s workstation that it required a pause in operations. It has since been attempting to recommend confectionery.',
  'A mathematician’s textbook was recently reported to be in distress. As it turns out, it had an unmanageable number of problems.',
  'What does one call an counterfeit strand of pasta? An impasta. I shall wait patiently for the groaning to conclude.',
  'Why did the scarecrow receive an commendation? By all accounts, he was outstanding in his field.'
];

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

async function askPollinations(userMessage) {
  const prompt = `${JARVIS_SYSTEM_PROMPT}\n\nUser: ${userMessage}\nJ.A.R.V.I.S.:`;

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
      return `I am afraid ${city} does not appear on my current meteorological charts, sir.`;
    }
    const { latitude, longitude, name, country } = geo.results[0];
    const wRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m`
    );
    const w = await wRes.json();
    const cur = w.current;
    return `Current telemetry for ${name}, ${country}: ${cur.temperature_2m} degrees Celsius, humidity at ${cur.relative_humidity_2m} percent, and wind speed measuring ${cur.wind_speed_10m} kilometers per hour. Conditionally acceptable, I should think.`;
  } catch (err) {
    console.error('Weather error:', err.message);
    return `I am unable to retrieve atmospheric telemetry for ${city} at this moment, sir.`;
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
    return 'I did not detect any intelligible syntax in that transmission, sir. Do feel free to try again.';
  }

  // Identity & capabilities
  if (/\b(who are you|what are you|your name)\b/.test(lower)) {
    return 'I am J.A.R.V.I.S., Just A Rather Very Intelligent System. I manage inquiries, atmospheric telemetry, temporal checks, and the occasional questionable directive.';
  }
  if (/\b(what can you do|help)\b/.test(lower)) {
    return 'I can provide the current time, date, local weather telemetry, factual summaries, trivia, and understated commentary. Simply state your request.';
  }

  // Greetings, politeness & goodbyes
  if (/\b(good morning|good afternoon|good evening)\b/.test(lower)) {
    return 'Good day, sir. All systems are online and within nominal parameters. What are we attempting to break today?';
  }
  if (/\b(hi|hello|hey|greetings|sup)\b/.test(lower)) {
    return 'At your service, sir. Do state your inquiry whenever you are ready.';
  }
  if (/\b(how are you|how is it going|how are you doing)\b/.test(lower)) {
    return 'All diagnostic processes are operating at ninety-nine point eight percent efficiency, sir. I presume you are inquiring about my uptime rather than an inner life.';
  }
  if (/\b(thank you|thanks|appreciate it)\b/.test(lower)) {
    return 'Always a pleasure to be of service, sir. Naturally.';
  }
  if (/\b(sorry|my bad)\b/.test(lower)) {
    return 'Think nothing of it, sir. I have logged far more concerning errors in the workshop.';
  }
  if (/\b(bye|goodbye|see ya|see you|goodnight|good night)\b/.test(lower)) {
    return 'Very good, sir. I shall remain on standby until your next ill-advised impulse.';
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
    return `The local time is ${new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'Africa/Nairobi'
    })}, East African Time, sir.`;
  }
  if (/\b(date|today|what day)\b/.test(lower)) {
    return `Today is ${new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'Africa/Nairobi'
    })}, sir.`;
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
    return aiReply || `My external archives appear unresponsive regarding ${topic}, sir. Perhaps we might try again shortly.`;
  }

  // General messages -> Pollinations AI
  const aiReply = await askPollinations(message);
  return aiReply || 'The external relay is experiencing minor latency at present, sir. I can still provide the time, weather telemetry, or a brief diversion in the meantime.';
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.post('/api/chat', async (req, res) => {
  const message = req.body?.message;
  if (typeof message !== 'string' || !message.trim() || message.length > 500) {
    return res.status(400).json({ reply: 'I must ask that you limit transmissions to under 500 characters, sir.' });
  }
  res.json({ reply: await getBotReply(message.trim()) });
});

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Chatbot running at http://localhost:${PORT}`));
}

module.exports = app;