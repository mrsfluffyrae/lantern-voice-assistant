# Lantern Voice Assistant 🏮

A voice and text chatbot with a lantern-and-moon interface. Speak or type, and the assistant replies on screen and out loud.

## Features

- Voice input and spoken replies using the Web Speech API
- Text input as an alternative to the microphone
- Current weather: “weather in Miami”
- Wikipedia summaries: “who is Alan Turing”
- General chat using a local AI model through Ollama

## Tech stack

- Node.js, Express and Socket.IO
- HTML, CSS and vanilla JavaScript
- Ollama (`qwen2.5:1.5b`), Open-Meteo and Wikipedia APIs

## Project structure

```
voice-chatbot/
├── index.js            # Server and reply logic
├── views/index.html    # Page markup
└── public/
    ├── css/style.css   # Lantern theme
    └── js/script.js    # Speech and chat logic
```

## Getting started

You need Node.js 18 or newer and [Ollama](https://ollama.com).

```bash
npm install
ollama pull qwen2.5:1.5b
node index.js
```

Then open http://localhost:5000.

## Browser support

Use Google Chrome for voice input. In Brave, speech recognition can fail with a `network` error, but typing still works.

## Privacy

The AI model runs on your computer. Voice recognition in Chrome may send audio to Google, and weather and Wikipedia questions are sent to those services.

## Acknowledgements

- Inspired by Tomomi Imura’s tutorial *Building A Simple AI Chatbot With Web Speech API And Node.js* (Smashing Magazine, 2017) and its [demo repo](https://github.com/girliemac/web-speech-ai)
- Built with help from AI assistants (Gemini and Claude)
