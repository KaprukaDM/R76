const messagesEl = document.querySelector('#messages');
const form = document.querySelector('#chat-form');
const input = document.querySelector('#message-input');
const sendButton = document.querySelector('#send-button');
const clearButton = document.querySelector('#clear-button');
const statusText = document.querySelector('#status-text');
const suggestionButtons = document.querySelectorAll('[data-prompt]');
const viewTabs = document.querySelectorAll('.view-tab');
const chatView = document.querySelector('#chat-view');
const historyView = document.querySelector('#history-view');
const adminView = document.querySelector('#admin-view');
const filesView = document.querySelector('#files-view');
const trainingView = document.querySelector('#training-view');
const costView = document.querySelector('#cost-view');
const uploadForm = document.querySelector('#upload-form');
const fileInput = document.querySelector('#file-input');
const fileList = document.querySelector('#file-list');
const fileCount = document.querySelector('#file-count');
const historyCount = document.querySelector('#history-count');
const historyList = document.querySelector('#history-list');
const clearHistory = document.querySelector('#clear-history');
const fileListCount = document.querySelector('#file-list-count');
const uploadStatus = document.querySelector('#upload-status');
const trainingForm = document.querySelector('#training-form');
const trainingId = document.querySelector('#training-id');
const trainingQuestion = document.querySelector('#training-question');
const trainingAnswer = document.querySelector('#training-answer');
const trainingStatus = document.querySelector('#training-status');
const trainingList = document.querySelector('#training-list');
const trainingCount = document.querySelector('#training-count');
const trainingListCount = document.querySelector('#training-list-count');
const cancelTraining = document.querySelector('#cancel-training');
const costModel = document.querySelector('#cost-model');
const totalCost = document.querySelector('#total-cost');
const totalRequests = document.querySelector('#total-requests');
const inputTokens = document.querySelector('#input-tokens');
const cachedInputTokens = document.querySelector('#cached-input-tokens');
const outputTokens = document.querySelector('#output-tokens');
const costRate = document.querySelector('#cost-rate');
const dailyCostList = document.querySelector('#daily-cost-list');
const costDailyCount = document.querySelector('#cost-daily-count');
const costRecentCount = document.querySelector('#cost-recent-count');
const costList = document.querySelector('#cost-list');
const adminForm = document.querySelector('#admin-form');
const adminKey = document.querySelector('#admin-key');
const adminStatus = document.querySelector('#admin-status');
const adminChatList = document.querySelector('#admin-chat-list');
const adminChatCount = document.querySelector('#admin-chat-count');
const chatFileInput = document.querySelector('#chat-file-input');
const chatAttachments = document.querySelector('#chat-attachments');
const chatUploadStatus = document.querySelector('#chat-upload-status');

const historyStorageKey = 'r76-chat-history-v1';
const sessionStorageKey = 'r76-session-id';
let conversation = [];
let currentChatId = null;
let pendingChatImages = [];
let clientSessionId = localStorage.getItem(sessionStorageKey);
if (!clientSessionId) {
  clientSessionId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem(sessionStorageKey, clientSessionId);
}

function getChatHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(historyStorageKey) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveChatHistory(history) {
  localStorage.setItem(historyStorageKey, JSON.stringify(history.slice(0, 50)));
  historyCount.textContent = history.length;
}

function persistCurrentConversation() {
  const messages = conversation.filter((message) => message?.content).map((message) => ({
    ...message,
    images: Array.isArray(message.images) ? message.images.map((image) => ({ name: image.name })) : [],
  }));
  if (!messages.some((message) => message.role === 'user')) return;
  const history = getChatHistory();
  const firstQuestion = messages.find((message) => message.role === 'user')?.content || 'New conversation';
  const now = new Date().toISOString();
  const entry = history.find((item) => item.id === currentChatId);
  if (entry) {
    entry.messages = messages;
    entry.updatedAt = now;
    entry.title = firstQuestion.slice(0, 80);
  } else {
    currentChatId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    history.unshift({ id: currentChatId, title: firstQuestion.slice(0, 80), messages, createdAt: now, updatedAt: now });
  }
  history.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  saveChatHistory(history);
  renderHistory(history);
}

function renderConversation() {
  messagesEl.innerHTML = '';
  if (!conversation.length) {
    showWelcome();
    return;
  }
  let lastQuestion = '';
  conversation.forEach((message) => {
    if (message.role === 'user') {
      lastQuestion = message.content;
      addMessage('user', message.content, { images: message.images || [] });
    } else if (message.role === 'assistant') {
      addMessage('assistant', message.content, { question: lastQuestion });
    }
  });
}

function renderHistory(history = getChatHistory()) {
  historyCount.textContent = history.length;
  if (!history.length) {
    historyList.innerHTML = '<div class="empty-files">No saved conversations yet. Your completed chats will appear here.</div>';
    return;
  }
  historyList.innerHTML = history.map((entry) => {
    const messageCount = Array.isArray(entry.messages) ? entry.messages.length : 0;
    const updated = new Date(entry.updatedAt).toLocaleString();
    return `<article class="history-row"><div class="history-copy"><strong>${escapeHtml(entry.title || 'Conversation')}</strong><small>${updated} · ${messageCount} message${messageCount === 1 ? '' : 's'}</small></div><div class="history-actions"><button class="load-history" type="button" data-id="${escapeHtml(entry.id)}">Open</button><button class="delete-history" type="button" data-id="${escapeHtml(entry.id)}">Delete</button></div></article>`;
  }).join('');
  historyList.querySelectorAll('.load-history').forEach((button) => {
    button.addEventListener('click', () => {
      const entry = getChatHistory().find((item) => item.id === button.dataset.id);
      if (!entry) return;
      persistCurrentConversation();
      currentChatId = entry.id;
      conversation = Array.isArray(entry.messages) ? entry.messages : [];
      renderConversation();
      viewTabs.forEach((tab) => tab.classList.toggle('active', tab.dataset.view === 'chat'));
      chatView.hidden = false;
      historyView.hidden = true;
      adminView.hidden = true;
      filesView.hidden = true;
      trainingView.hidden = true;
      costView.hidden = true;
      input.focus();
    });
  });
  historyList.querySelectorAll('.delete-history').forEach((button) => {
    button.addEventListener('click', () => {
      const history = getChatHistory().filter((item) => item.id !== button.dataset.id);
      if (currentChatId === button.dataset.id) {
        currentChatId = null;
        conversation = [];
        renderConversation();
      }
      saveChatHistory(history);
      renderHistory(history);
    });
  });
}

function showWelcome() {
  messagesEl.innerHTML = `
    <div class="welcome">
      <p class="welcome-kicker">Good to see you</p>
      <h3>What can I help you with?</h3>
      <p>Ask a question about selling on Kapruka, shipping products, payments, or vouchers.</p>
    </div>`;
}

function renderImageAttachments(container, images = []) {
  if (!images.length) return;
  const wrapper = document.createElement('div');
  wrapper.className = 'message-attachments';
  images.forEach((image) => {
    if (image.dataUrl) {
      const preview = document.createElement('img');
      preview.src = image.dataUrl;
      preview.alt = image.name || 'Attached image';
      preview.title = image.name || 'Attached image';
      wrapper.appendChild(preview);
    } else {
      const label = document.createElement('span');
      label.textContent = `📎 ${image.name || 'Attached image'}`;
      wrapper.appendChild(label);
    }
  });
  container.appendChild(wrapper);
}

function addMessage(role, content, { temporary = false, question = '', images = [] } = {}) {
  const row = document.createElement('div');
  row.className = `message ${role}${temporary ? ' typing' : ''}`;
  if (temporary) {
    row.innerHTML = '<div class="message-label">R76</div><div class="message-bubble"><div class="thinking-wrap"><img src="/assets/r76-rajni-cartoon.png" alt="R76 thinking" /><span class="thinking-copy">R76 is thinking…</span><i></i><i></i><i></i></div></div>';
  } else {
    const label = role === 'user' ? 'You' : 'R76';
    const trainAction = role === 'assistant' && question ? '<button class="train-reply" type="button">Edit & train this reply</button>' : '';
    row.innerHTML = `<div class="message-label">${label}</div><div><div class="message-bubble"></div>${trainAction}</div>`;
    const bubble = row.querySelector('.message-bubble');
    if (role === 'assistant') renderAssistantContent(bubble, content);
    else {
      bubble.textContent = content;
      renderImageAttachments(bubble, images);
    }
    const trainButton = row.querySelector('.train-reply');
    if (trainButton) trainButton.addEventListener('click', () => openTrainingFromReply(question, content));
  }
  messagesEl.appendChild(row);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return row;
}

function renderAssistantContent(container, content) {
  const urlPattern = /(https?:\/\/[^\s)]+)/g;
  let cursor = 0;
  for (const match of content.matchAll(urlPattern)) {
    if (match.index > cursor) container.appendChild(document.createTextNode(content.slice(cursor, match.index)));
    const link = document.createElement('a');
    link.href = match[0];
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = match[0];
    container.appendChild(link);
    cursor = match.index + match[0].length;
  }
  if (cursor < content.length) container.appendChild(document.createTextNode(content.slice(cursor)));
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
  const attachedImages = pendingChatImages.slice();
  pendingChatImages = [];
  renderPendingChatImages();
  chatUploadStatus.textContent = '';
  conversation.push({ role: 'user', content: text, images: attachedImages });
  addMessage('user', text, { images: attachedImages });
  const typing = addMessage('assistant', '', { temporary: true });
  setBusy(true);

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: conversation.map(({ role, content }) => ({ role, content })), images: attachedImages.map((image) => image.dataUrl).filter(Boolean), sessionId: clientSessionId }),
    });
    const data = await response.json();
    typing.remove();
    if (!response.ok) throw new Error(data.error || 'Something went wrong.');
    conversation.push({ role: 'assistant', content: data.reply });
    addMessage('assistant', data.reply, { question: text });
    persistCurrentConversation();
    if (!costView.hidden) loadCosts();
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
  persistCurrentConversation();
  conversation = [];
  currentChatId = null;
  pendingChatImages = [];
  renderPendingChatImages();
  chatUploadStatus.textContent = '';
  showWelcome();
  input.focus();
});

clearHistory.addEventListener('click', () => {
  if (!getChatHistory().length || !window.confirm('Delete all saved chat history from this browser?')) return;
  localStorage.removeItem(historyStorageKey);
  currentChatId = null;
  saveChatHistory([]);
  renderHistory([]);
});

suggestionButtons.forEach((button) => {
  button.addEventListener('click', () => sendMessage(button.dataset.prompt));
});

viewTabs.forEach((button) => {
  button.addEventListener('click', () => {
    const isHistory = button.dataset.view === 'history';
    const isAdmin = button.dataset.view === 'admin';
    const isFiles = button.dataset.view === 'files';
    const isTraining = button.dataset.view === 'training';
    const isCost = button.dataset.view === 'cost';
    viewTabs.forEach((tab) => tab.classList.toggle('active', tab === button));
    chatView.hidden = isHistory || isAdmin || isFiles || isTraining || isCost;
    historyView.hidden = !isHistory;
    adminView.hidden = !isAdmin;
    filesView.hidden = !isFiles;
    trainingView.hidden = !isTraining;
    costView.hidden = !isCost;
    if (isHistory) renderHistory();
    else if (isAdmin) adminKey.focus();
    else if (isFiles) loadFiles();
    else if (isTraining) loadTraining();
    else if (isCost) loadCosts();
    else input.focus();
  });
});

function openTrainingFromReply(question, answer) {
  viewTabs.forEach((tab) => tab.classList.toggle('active', tab.dataset.view === 'training'));
  chatView.hidden = true;
  filesView.hidden = true;
  adminView.hidden = true;
  trainingView.hidden = false;
  trainingId.value = '';
  trainingQuestion.value = question;
  trainingAnswer.value = answer;
  trainingStatus.textContent = 'Review this answer, edit it if needed, then save.';
  cancelTraining.hidden = true;
  trainingForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
  trainingAnswer.focus();
  loadTraining();
}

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
    const badge = file.source === 'initial' ? 'Initial' : extension;
    const remove = file.readOnly ? '<span class="file-lock">Built in</span>' : `<button class="remove-file" type="button" data-file="${file.storedName}" aria-label="Remove ${file.name}">×</button>`;
    return `<div class="file-row"><div class="file-type">${badge}</div><div class="file-meta"><div class="file-name" title="${file.name}">${file.name}</div><div class="file-size">${formatBytes(file.size)} · ${file.source === 'initial' ? 'Initial knowledge' : 'Uploaded knowledge'}</div></div>${remove}</div>`;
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
    const data = await uploadKnowledgeFiles(fileInput.files);
    uploadStatus.textContent = data.message;
    fileInput.value = '';
    await loadFiles();
  } catch (error) {
    uploadStatus.textContent = error.message;
  }
});

async function uploadKnowledgeFiles(files) {
  const body = new FormData();
  [...files].forEach((file) => body.append('files', file));
  const response = await fetch('/api/files', { method: 'POST', body });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Upload failed.');
  return data;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

function renderPendingChatImages() {
  chatAttachments.innerHTML = '';
  chatAttachments.hidden = !pendingChatImages.length;
  pendingChatImages.forEach((image, index) => {
    const item = document.createElement('div');
    item.className = 'pending-image';
    const preview = document.createElement('img');
    preview.src = image.dataUrl;
    preview.alt = image.name;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove-pending-image';
    remove.textContent = '×';
    remove.title = `Remove ${image.name}`;
    remove.addEventListener('click', () => {
      pendingChatImages.splice(index, 1);
      renderPendingChatImages();
      chatUploadStatus.textContent = pendingChatImages.length ? `${pendingChatImages.length} image${pendingChatImages.length === 1 ? '' : 's'} ready.` : '';
    });
    item.append(preview, remove);
    chatAttachments.appendChild(item);
  });
}

chatFileInput.addEventListener('change', async () => {
  const selected = [...chatFileInput.files].filter((file) => ['image/png', 'image/jpeg', 'image/webp'].includes(file.type));
  if (!selected.length) return;
  const available = Math.max(0, 4 - pendingChatImages.length);
  const files = selected.slice(0, available).filter((file) => file.size <= 8 * 1024 * 1024);
  if (!files.length) {
    chatUploadStatus.textContent = 'Choose PNG, JPEG, or WebP images up to 8 MB each (maximum 4 images).';
    chatFileInput.value = '';
    return;
  }
  chatUploadStatus.textContent = 'Preparing image…';
  try {
    const images = await Promise.all(files.map(async (file) => ({ name: file.name, dataUrl: await readFileAsDataUrl(file) })));
    pendingChatImages.push(...images);
    renderPendingChatImages();
    chatUploadStatus.textContent = `${pendingChatImages.length} image${pendingChatImages.length === 1 ? '' : 's'} ready. Ask about the image and send.`;
  } catch (error) {
    chatUploadStatus.textContent = error.message;
  } finally {
    chatFileInput.value = '';
  }
});

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character]));
}

function resetTrainingForm() {
  trainingId.value = '';
  trainingQuestion.value = '';
  trainingAnswer.value = '';
  cancelTraining.hidden = true;
  trainingStatus.textContent = '';
}

function renderTraining(entries) {
  trainingCount.textContent = entries.length;
  trainingListCount.textContent = `${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}`;
  if (!entries.length) {
    trainingList.innerHTML = '<div class="empty-files">No training saved yet. Add the first question and expected answer above.</div>';
    return;
  }
  trainingList.innerHTML = entries.map((entry) => `<article class="training-row"><div class="training-copy"><div class="training-question">Q: ${escapeHtml(entry.question)}</div><div class="training-answer">A: ${escapeHtml(entry.answer)}</div></div><div class="training-row-actions"><button class="edit-training" type="button" data-id="${entry.id}">Edit</button><button class="delete-training" type="button" data-id="${entry.id}">Delete</button></div></article>`).join('');
  trainingList.querySelectorAll('.edit-training').forEach((button) => {
    button.addEventListener('click', async () => {
      const entries = await fetch('/api/training').then((response) => response.json());
      const entry = (entries.entries || []).find((item) => item.id === button.dataset.id);
      if (!entry) return;
      trainingId.value = entry.id;
      trainingQuestion.value = entry.question;
      trainingAnswer.value = entry.answer;
      cancelTraining.hidden = false;
      trainingQuestion.focus();
      trainingForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  trainingList.querySelectorAll('.delete-training').forEach((button) => {
    button.addEventListener('click', async () => {
      const response = await fetch(`/api/training/${encodeURIComponent(button.dataset.id)}`, { method: 'DELETE' });
      if (response.ok) loadTraining();
    });
  });
}

async function loadTraining() {
  try {
    const response = await fetch('/api/training');
    const data = await response.json();
    renderTraining(data.entries || []);
  } catch {
    trainingList.innerHTML = '<div class="empty-files">Could not load saved training.</div>';
  }
}

function formatUsd(value) {
  return `$${Number(value || 0).toFixed(4)}`;
}

function renderCosts(data) {
  const totals = data.totals || {};
  costModel.textContent = data.model || 'Model unavailable';
  totalCost.textContent = formatUsd(totals.estimatedCostUsd);
  totalRequests.textContent = Number(totals.requests || 0).toLocaleString();
  inputTokens.textContent = Number(totals.inputTokens || 0).toLocaleString();
  cachedInputTokens.textContent = Number(totals.cachedInputTokens || 0).toLocaleString();
  outputTokens.textContent = Number(totals.outputTokens || 0).toLocaleString();
  costRate.textContent = `Configured rates: $${Number(data.rates?.inputPerMillion || 0).toFixed(2)} input · $${Number(data.rates?.cachedInputPerMillion || 0).toFixed(2)} cached · $${Number(data.rates?.outputPerMillion || 0).toFixed(2)} output per 1M tokens`;
  const daily = data.daily || [];
  costDailyCount.textContent = `${daily.length} day${daily.length === 1 ? '' : 's'}`;
  dailyCostList.innerHTML = daily.length
    ? daily.map((item) => `<div class="cost-row"><div><strong>${escapeHtml(item.date)}</strong><small>${Number(item.requests || 0).toLocaleString()} requests · ${Number(item.inputTokens || 0).toLocaleString()} input · ${Number(item.outputTokens || 0).toLocaleString()} output</small></div><b>${formatUsd(item.estimatedCostUsd)}</b></div>`).join('')
    : '<div class="empty-files">No daily usage recorded yet.</div>';
  const recent = data.recent || [];
  costRecentCount.textContent = `${recent.length} recent request${recent.length === 1 ? '' : 's'}`;
  if (!recent.length) {
    costList.innerHTML = '<div class="empty-files">No API usage recorded yet.</div>';
    return;
  }
  costList.innerHTML = recent.map((item) => `<div class="cost-row"><div><strong>${new Date(item.createdAt).toLocaleString()}</strong><small>${Number(item.inputTokens || 0).toLocaleString()} input · ${Number(item.outputTokens || 0).toLocaleString()} output tokens</small></div><b>${formatUsd(item.estimatedCostUsd)}</b></div>`).join('');
}

function renderAdminChats(chats) {
  adminChatCount.textContent = `${chats.length} chat${chats.length === 1 ? '' : 's'}`;
  if (!chats.length) {
    adminChatList.innerHTML = '<div class="empty-files">No server chats have been recorded yet.</div>';
    return;
  }
  adminChatList.innerHTML = chats.map((chat) => `<article class="admin-chat-row"><div class="admin-chat-meta">${new Date(chat.createdAt).toLocaleString()} · Session ${escapeHtml(chat.sessionId)}</div><div class="admin-chat-user"><strong>User</strong><span>${escapeHtml(chat.userMessage)}</span></div><div class="admin-chat-reply"><strong>R76</strong><span>${escapeHtml(chat.reply)}</span></div></article>`).join('');
}

async function loadAdminChats() {
  const key = adminKey.value.trim();
  if (!key) {
    adminStatus.textContent = 'Enter the admin dashboard key.';
    return;
  }
  adminStatus.textContent = 'Loading protected chats…';
  try {
    const response = await fetch('/api/admin/chats?limit=500', { headers: { Authorization: `Bearer ${key}` } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not load chats.');
    adminStatus.textContent = 'Protected chat log loaded.';
    renderAdminChats(data.chats || []);
  } catch (error) {
    adminStatus.textContent = error.message;
    adminChatList.innerHTML = '<div class="empty-files">Chats are not available with this key.</div>';
  }
}

adminForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  await loadAdminChats();
});

async function loadCosts() {
  try {
    const response = await fetch('/api/costs');
    const data = await response.json();
    renderCosts(data);
  } catch {
    costList.innerHTML = '<div class="empty-files">Could not load cost usage.</div>';
  }
}

trainingForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const question = trainingQuestion.value.trim();
  const answer = trainingAnswer.value.trim();
  if (!question || !answer) {
    trainingStatus.textContent = 'Add both a question and an expected answer.';
    return;
  }
  const id = trainingId.value;
  const response = await fetch(id ? `/api/training/${encodeURIComponent(id)}` : '/api/training', {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, answer }),
  });
  const data = await response.json();
  if (!response.ok) {
    trainingStatus.textContent = data.error || 'Could not save training.';
    return;
  }
  trainingStatus.textContent = id ? 'Training updated — R76 will use it next time.' : 'Training saved — R76 will use it next time.';
  resetTrainingForm();
  await loadTraining();
});

cancelTraining.addEventListener('click', resetTrainingForm);

async function checkHealth() {
  try {
    const response = await fetch('/api/health');
    const data = await response.json();
    statusText.textContent = data.configured ? 'API key loaded' : 'Add API key to connect';
    document.querySelector('.status-dot').style.background = data.configured ? 'var(--lime)' : '#f2bb67';
  } catch {
    statusText.textContent = 'Server unavailable';
    document.querySelector('.status-dot').style.background = '#ef8b75';
  }
}

showWelcome();
renderHistory();
checkHealth();
loadFiles();
loadTraining();
loadCosts();
