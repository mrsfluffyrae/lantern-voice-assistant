import { KokoroTTS } from 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js';

const $ = (id) => document.getElementById(id);
const talkBtn = $('talk-btn'), btnLabel = $('btn-label'), statusText = $('status-text');
const orb = $('voice-orb'), userText = $('user-text'), botText = $('bot-text');
const textForm = $('text-form'), textInput = $('text-input');
const sendBtn = textForm.querySelector('button');

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = Recognition ? new Recognition() : null;
let listening = false, busy = false, discard = false, heard = '';
let selectedVoice = null;

// Kokoro TTS state
let kokoro = null;
let kokoroLoading = false;
let currentAudio = null;

async function initKokoro() {
  if (kokoro || kokoroLoading) return;
  kokoroLoading = true;
  try {
    kokoro = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
      dtype: 'q8', // ~92 MB download, cached by the browser after first load
      device: 'wasm',
    });
    console.log('Kokoro TTS ready (bm_george).');
  } catch (err) {
    console.warn('Kokoro failed to load, using browser fallback:', err);
  } finally {
    kokoroLoading = false;
  }
}

// Start downloading Kokoro in the background as soon as the page opens
initKokoro();

function pickBestVoice() {
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferences = [
    /Google UK English Male/i,
    /Microsoft Ryan Online/i,
    /Microsoft George/i,
    /Daniel/i,
    /en-GB/i,
    /Google US English/i,
    /en-/i,
  ];

  for (const pattern of preferences) {
    const match = voices.find((v) => pattern.test(v.name) || pattern.test(v.lang));
    if (match) return match;
  }
  return voices[0];
}

window.speechSynthesis.onvoiceschanged = () => {
  selectedVoice = pickBestVoice();
};

function stopSpeaking() {
  window.speechSynthesis.cancel();
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
}

function setListening(on) {
  listening = on;
  btnLabel.textContent = on ? 'Tap to Send' : 'Tap to Talk';
  talkBtn.setAttribute('aria-pressed', on);
  orb.classList.toggle('listening', on);
}

function setBusy(on) {
  busy = on;
  talkBtn.disabled = on || !recognition;
  sendBtn.disabled = on;
}

function speakFallback(text) {
  window.speechSynthesis.resume();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-GB';
  u.rate = 0.96;
  u.pitch = 1.0;

  if (!selectedVoice) selectedVoice = pickBestVoice();
  if (selectedVoice) {
    u.voice = selectedVoice;
    u.lang = selectedVoice.lang;
  }

  u.onstart = () => {
    statusText.textContent = 'Speaking';
    orb.classList.add('listening');
  };
  u.onend = u.onerror = () => {
    if (listening || busy) return;
    statusText.textContent = 'Ready';
    orb.classList.remove('listening');
  };

  window.speechSynthesis.speak(u);
}

async function speak(text) {
  stopSpeaking();

  // If Kokoro is ready, use bm_george (British male neural voice)
  if (kokoro) {
    try {
      statusText.textContent = 'Synthesizing...';
      const audio = await kokoro.generate(text, { voice: 'bm_george' });
      const blob = audio.toBlob();
      const url = URL.createObjectURL(blob);

      currentAudio = new Audio(url);
      currentAudio.onplay = () => {
        statusText.textContent = 'Speaking';
        orb.classList.add('listening');
      };
      currentAudio.onended = currentAudio.onerror = () => {
        URL.revokeObjectURL(url);
        currentAudio = null;
        if (listening || busy) return;
        statusText.textContent = 'Ready';
        orb.classList.remove('listening');
      };
      await currentAudio.play();
      return;
    } catch (err) {
      console.warn('Kokoro playback failed, falling back:', err);
    }
  }

  // Fallback while Kokoro is still downloading on first visit
  speakFallback(text);
}

async function send(message) {
  stopSpeaking();
  orb.classList.remove('listening');
  userText.textContent = message;
  statusText.textContent = 'Thinking...';
  setBusy(true);

  let reply;
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
      signal: AbortSignal.timeout(35000),
    });
    reply = (await res.json()).reply;
  } catch {
    reply = 'I am unable to establish contact with the server at present, sir.';
  }

  setBusy(false);
  statusText.textContent = 'Ready';
  botText.textContent = reply;
  speak(reply);
}

textForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const message = textInput.value.trim();
  if (!message || busy) return;
  if (listening) {
    discard = true;
    recognition.abort();
    setListening(false);
  }
  textInput.value = '';
  send(message);
});

if (!recognition) {
  talkBtn.disabled = true;
  botText.textContent = 'Voice input is unavailable in this browser, sir. Typing remains operational.';
} else {
  recognition.lang = 'en-GB';
  recognition.continuous = true;
  recognition.interimResults = true;

  talkBtn.addEventListener('click', () => {
    if (listening) return recognition.stop();
    stopSpeaking();
    heard = '';
    discard = false;
    try {
      recognition.start();
    } catch {
      return;
    }
    setListening(true);
    userText.textContent = 'Listening...';
    statusText.textContent = 'Listening';
  });

  recognition.addEventListener('result', (e) => {
    heard = Array.from(e.results, (r) => r[0].transcript).join(' ').trim();
    userText.textContent = heard;
  });

  recognition.addEventListener('error', (e) => {
    if (e.error === 'aborted') return;
    discard = true;
    statusText.textContent = 'Mic error';
    botText.textContent = e.error === 'network'
      ? 'Voice recognition requires Google Chrome in this environment, sir. Typing remains operational.'
      : `Microphone fault detected (${e.error}), sir. Typing remains operational.`;
  });

  recognition.addEventListener('end', () => {
    setListening(false);
    if (discard) return;
    if (heard) send(heard);
    else {
      statusText.textContent = 'Ready';
      userText.textContent = 'No speech detected. Do try again, sir.';
    }
  });
}