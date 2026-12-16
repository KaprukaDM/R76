const messagesEl = document.querySelector('#messages');
const form = document.querySelector('#chat-form');
const input = document.querySelector('#message-input');
const sendButton = document.querySelector('#send-button');
const clearButton = document.querySelector('#clear-button');
const statusText = document.querySelector('#status-text');
const suggestionButtons = document.querySelectorAll('[data-prompt]');
const viewTabs = document.querySelectorAll('.view-tab');
const chatView = document.querySelector('#chat-view');
const filesView = document.querySelector('#files-view');
const uploadForm = document.querySelector('#upload-form');
const fileInput = document.querySelector('#file-input');
const fileList = document.querySelector('#file-list');
const fileCount = document.querySelector('#file-count');
const fileListCount = document.querySelector('#file-list-count');
const uploadStatus = document.querySelector('#upload-status');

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
    row.innerHTML = '<div class="message-label">R76</div><div class="message-bubble"><div class="thinking-wrap"><img src="/assets/r76-rajni-cartoon.png" alt="R76 thinking" /><span class="thinking-copy">R76 is thinking…</span><i></i><i></i><i></i></div></div>';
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

viewTabs.forEach((button) => {
  button.addEventListener('click', () => {
    const isFiles = button.dataset.view === 'files';
    viewTabs.forEach((tab) => tab.classList.toggle('active', tab === button));
    chatView.hidden = isFiles;
    filesView.hidden = !isFiles;
    if (isFiles) loadFiles();
    else input.focus();
  });
});

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function renderFiles(files) {
  fileCount.textContent = files.length;
  fileListCount.textContent = `${files.length} file${files.length === 1 ? '' : 's'}`;
  if (!files.length) {
    fileList.innerHTML = '<div class="empty-files">No extra files yet. Upload a guide and R76 will add it to the knowledge room.</div>';
    return;
  }
  fileList.innerHTML = files.map((file) => {
    const extension = file.name.split('.').pop()?.slice(0, 4) || 'file';
    return `<div class="file-row"><div class="file-type">${extension}</div><div class="file-meta"><div class="file-name" title="${file.name}">${file.name}</div><div class="file-size">${formatBytes(file.size)}</div></div><button class="remove-file" type="button" data-file="${file.storedName}" aria-label="Remove ${file.name}">×</button></div>`;
  }).join('');
  fileList.querySelectorAll('.remove-file').forEach((button) => {
    button.addEventListener('click', async () => {
      const response = await fetch(`/api/files/${encodeURIComponent(button.dataset.file)}`, { method: 'DELETE' });
      if (response.ok) loadFiles();
    });
  });
}

async function loadFiles() {
  try {
    const response = await fetch('/api/files');
    const data = await response.json();
    renderFiles(data.files || []);
  } catch {
    fileList.innerHTML = '<div class="empty-files">Could not load uploaded files.</div>';
  }
}

uploadForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!fileInput.files.length) return;
  const body = new FormData();
  [...fileInput.files].forEach((file) => body.append('files', file));
  uploadStatus.textContent = 'Uploading…';
  try {
    const response = await fetch('/api/files', { method: 'POST', body });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Upload failed.');
    uploadStatus.textContent = data.message;
    fileInput.value = '';
    await loadFiles();
  } catch (error) {
    uploadStatus.textContent = error.message;
  }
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
loadFiles();
