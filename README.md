# Lantern Voice Assistant 🏮

A voice and text assistant with a lantern-and-moon interface. Speak or type, and it replies on screen and out loud.

## Features

- Voice input and spoken replies using the Web Speech API
- Text input as an alternative to the microphone
- Current weather: “weather in Nakuru”
- Wikipedia summaries: “who is Alan Turing”
- Built-in replies for greetings, the time and the date (Nairobi time)

This assistant follows set commands. It is not a general AI chatbot.

## Tech stack

- Node.js and Express (REST API)
- HTML, CSS and vanilla JavaScript
- Open-Meteo and Wikipedia APIs (no API keys needed)

## Project structure

```
voice-chatbot/
├── index.js          # Server, API route and reply logic
├── package.json
└── public/
    ├── index.html    # Page markup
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

Voice recognition in Chrome may send audio to Google. Weather and Wikipedia questions are sent to those services.

## Acknowledgements

- Inspired by Tomomi Imura’s tutorial *Building A Simple AI Chatbot With Web Speech API And Node.js* (Smashing Magazine, 2017) and its [demo repo](https://github.com/girliemac/web-speech-ai)
- Built with help from AI assistants (Gemini and Claude)
