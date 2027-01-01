# Lantern Voice Assistant 🏮

A voice and text assistant with a lantern-and-moon interface. Speak or type, and it replies on screen and out loud.

**Live Demo:** [lantern-voice-assistant.vercel.app](https://lantern-voice-assistant.vercel.app)

## Features

- Voice input and spoken replies using the Web Speech API
- Text input as an alternative to the microphone
- Current weather: “weather in Nakuru”
- Wikipedia summaries: “who is Alan Turing”
- Built-in replies for greetings, goodbyes, identity, small talk, time and date (Nairobi time), fun facts, and jokes
- Conversational AI fallback via Pollinations.ai for general questions

## Tech stack

- Node.js and Express (REST API)
- HTML, CSS and vanilla JavaScript
- Open-Meteo, Wikipedia, and Pollinations.ai APIs (no API keys needed)

## Project structure

```text
voice-chatbot/
├── index.js          # Server, API route and reply logic
├── package.json
├── vercel.json       # Vercel serverless configuration
├── views/
│   └── index.html    # Page markup
└── public/
    ├── css/style.css # Lantern theme
    └── js/script.js  # Speech and chat logic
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

Use Google Chrome for voice input. In Brave, speech recognition can fail with a `network` error, but typing still works.

## Privacy

Voice recognition in Chrome may send audio to Google. Weather, Wikipedia, and general fallback questions are sent to Open-Meteo, Wikipedia, and Pollinations.ai respectively.

## Acknowledgements

- Inspired by Tomomi Imura’s tutorial *Building A Simple AI Chatbot With Web Speech API And Node.js* (Smashing Magazine, 2017) and its [demo repo](https://github.com/girliemac/web-speech-ai)
- Built with help from AI assistants (Gemini and Claude)