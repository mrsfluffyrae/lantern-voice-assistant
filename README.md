# Lantern Voice Assistant 🏮

A voice and text chatbot with a lantern-and-moon interface, powered by a dry, formal **J.A.R.V.I.S.** (pre-Ultron Stark Tower) persona. Speak or type, and it replies on screen and out loud.

**Live Demo:** [lantern-voice-assistant.vercel.app](https://lantern-voice-assistant.vercel.app)

## Features

- **J.A.R.V.I.S. persona:** Crisp, understated, formally polite replies across both built-in commands and AI responses
- **Voice input and spoken replies:** Uses the Web Speech API, preferring `Google UK English Male` (or other British English voices) at a calm, measured `0.91` rate
- **Text input:** Alternative to the microphone for any browser
- **Live weather telemetry:** “weather in Nakuru”
- **Wikipedia summaries:** “who is Alan Turing”
- **Built-in replies:** Greetings, goodbyes, identity, small talk, time and date (East African Time / Nairobi), fun facts, and jokes
- **AI fallback:** Conversational replies via Pollinations.ai for general questions, formatted specifically for speech output (no markdown or emojis)

## Tech stack

- Node.js and Express (REST API)
- HTML, CSS and vanilla JavaScript
- Web Speech API (`SpeechRecognition` & `SpeechSynthesis`)
- Open-Meteo, Wikipedia, and Pollinations.ai APIs (no API keys needed)

## Project structure

```text
voice-chatbot/
├── index.js          # Server, API route, J.A.R.V.I.S. persona and reply logic
├── package.json
├── vercel.json       # Vercel serverless configuration
├── views/
│   └── index.html    # Page markup
└── public/
    ├── css/style.css # Lantern theme
    └── js/script.js  # Speech recognition, British voice tuning and chat logic
```

## Run locally

You need Node.js 18 or newer.

```bash
npm install
node index.js
```

Then open http://localhost:5000.

## Deploy

Import the repository into Vercel and click **Deploy**. No environment variables are needed.

## Browser support

Use **Google Chrome** for the full experience (both microphone input and the built-in `Google UK English Male` voice). In Brave on Ubuntu, speech recognition fails with a `network` error and `speechSynthesis` may have no voices installed unless `speech-dispatcher` and `espeak-ng` are added, though typing still works.

## Privacy

Voice recognition in Chrome may send audio to Google. Weather, Wikipedia, and general fallback questions are sent to Open-Meteo, Wikipedia, and Pollinations.ai respectively.

## Acknowledgements

- Inspired by Tomomi Imura’s tutorial *Building A Simple AI Chatbot With Web Speech API And Node.js* (Smashing Magazine, 2017) and its [demo repo](https://github.com/girliemac/web-speech-ai)
- Built with help from AI assistants (Gemini and Claude)