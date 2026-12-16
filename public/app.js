const messagesEl = document.querySelector('#messages');
const form = document.querySelector('#chat-form');
const input = document.querySelector('#message-input');
const sendButton = document.querySelector('#send-button');
const clearButton = document.querySelector('#clear-button');
const statusText = document.querySelector('#status-text');
const suggestionButtons = document.querySelectorAll('[data-prompt]');

let conversation = [];

function showWelcome() {
  messagesEl.innerHTML = `
    <div class="welcome">
      <p class="welcome-kicker">Good to see you</p>
      <h3>What can I help you with?</h3>
      <p>Ask a question about selling on Kapruka, shipping products, payments, or vouchers.</p>
    </div>`;
}

function addMessage(role, content, { temporary = false } = {}) {
  const row = document.createElement('div');
  row.className = `message ${role}${temporary ? ' typing' : ''}`;
  if (temporary) {
    row.innerHTML = '<div class="message-label">R76</div><div class="message-bubble"><i></i><i></i><i></i></div>';
  } else {
    const label = role === 'user' ? 'You' : 'R76';
    row.innerHTML = `<div class="message-label">${label}</div><div class="message-bubble"></div>`;
    row.querySelector('.message-bubble').textContent = content;
  }
  messagesEl.appendChild(row);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return row;
}

function setBusy(busy) {
  input.disabled = busy;
  sendButton.disabled = busy;
  sendButton.querySelector('span').textContent = busy ? '…' : '↑';
}

async function sendMessage(content) {
  const text = content.trim();
  if (!text || sendButton.disabled) return;
  const welcome = messagesEl.querySelector('.welcome');
  if (welcome) welcome.remove();

  input.value = '';
  input.style.height = 'auto';
  conversation.push({ role: 'user', content: text });
  addMessage('user', text);
  const typing = addMessage('assistant', '', { temporary: true });
  setBusy(true);

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: conversation }),
    });
    const data = await response.json();
    typing.remove();
    if (!response.ok) throw new Error(data.error || 'Something went wrong.');
    conversation.push({ role: 'assistant', content: data.reply });
    addMessage('assistant', data.reply);
  } catch (error) {
    typing.remove();
    addMessage('assistant', `I’m sorry — ${error.message}`);
    conversation.pop();
  } finally {
    setBusy(false);
    input.focus();
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  sendMessage(input.value);
});

input.addEventListener('input', () => {
  input.style.height = 'auto';
  input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
});

input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

clearButton.addEventListener('click', () => {
  conversation = [];
  showWelcome();
  input.focus();
});

suggestionButtons.forEach((button) => {
  button.addEventListener('click', () => sendMessage(button.dataset.prompt));
});

async function checkHealth() {
  try {
    const response = await fetch('/api/health');
    const data = await response.json();
    statusText.textContent = data.configured ? 'AI service connected' : 'Add API key to connect';
    document.querySelector('.status-dot').style.background = data.configured ? 'var(--lime)' : '#f2bb67';
  } catch {
    statusText.textContent = 'Server unavailable';
    document.querySelector('.status-dot').style.background = '#ef8b75';
  }
}

showWelcome();
checkHealth();
