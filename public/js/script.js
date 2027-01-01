const $ = (id) => document.getElementById(id);
const talkBtn = $('talk-btn'), btnLabel = $('btn-label'), statusText = $('status-text');
const orb = $('voice-orb'), userText = $('user-text'), botText = $('bot-text');
const textForm = $('text-form'), textInput = $('text-input');
const sendBtn = textForm.querySelector('button');

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = Recognition ? new Recognition() : null;
let listening = false, busy = false, discard = false, heard = '';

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

function speak(text) {
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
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

async function send(message) {
  window.speechSynthesis.cancel();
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
    reply = "I couldn't reach the server. Please try again.";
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
  botText.textContent = "Voice input isn't supported here. You can still type.";
} else {
  recognition.lang = 'en-US';
  recognition.continuous = true;
  recognition.interimResults = true;

  talkBtn.addEventListener('click', () => {
    if (listening) return recognition.stop(); // 'end' does the sending
    window.speechSynthesis.cancel();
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
      ? 'Voice needs Chrome here. You can type instead.'
      : `Mic problem (${e.error}). You can type instead.`;
  });

  recognition.addEventListener('end', () => {
    setListening(false);
    if (discard) return;
    if (heard) send(heard);
    else {
      statusText.textContent = 'Ready';
      userText.textContent = 'No speech detected. Try again.';
    }
  });
}
