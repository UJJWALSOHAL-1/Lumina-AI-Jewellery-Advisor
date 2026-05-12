(function initCanvas() {
  // Add rotation animation styles
  if (!document.getElementById('spinAnimation')) {
    const style = document.createElement('style');
    style.id = 'spinAnimation';
    style.textContent = `
      @keyframes spin {
        from { transform: rotateY(0deg); }
        to { transform: rotateY(360deg); }
      }
    `;
    document.head.appendChild(style);
  }

  const canvas = document.getElementById('bgCanvas');
  const ctx = canvas.getContext('2d');
  let W, H, points = [], frame = 0;
  const COLORS = ['#00e5cc', '#e040fb', '#ffab00', '#00e676', '#ff4081'];

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function initPoints() {
    points = [];
    const count = Math.floor((W * H) / 28000);
    for (let i = 0; i < count; i++) {
      points.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        r: 1.5 + Math.random() * 2
      });
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    frame++;
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const dx = points[i].x - points[j].x;
        const dy = points[i].y - points[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 180) {
          ctx.beginPath();
          ctx.moveTo(points[i].x, points[i].y);
          ctx.lineTo(points[j].x, points[j].y);
          const alpha = (1 - dist / 180) * 0.08;
          ctx.strokeStyle = `rgba(0,229,204,${alpha})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }
    points.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color + '40';
      ctx.fill();
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
    });
    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', () => { resize(); initPoints(); });
  resize(); initPoints(); draw();
})();

(function initParticles() {
  const container = document.getElementById('particles');
  const GEMS = ['◆', '◇', '✦', '✧', '◈'];
  const COLORS = ['#00e5cc', '#e040fb', '#ffab00', '#00e676'];
  for (let i = 0; i < 20; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.textContent = GEMS[Math.floor(Math.random() * GEMS.length)];
    p.style.cssText = `left: ${Math.random() * 100}%; font-size: ${8 + Math.random() * 10}px; color: ${COLORS[Math.floor(Math.random() * COLORS.length)]}; animation-duration: ${12 + Math.random() * 18}s; animation-delay: ${-Math.random() * 20}s; opacity: 0; background: none; width: auto; height: auto; border-radius: 0;`;
    container.appendChild(p);
  }
})();

let conversationHistory = [];
let isLoading = false;
let serverOnline = false;
let isApiKeySet = false;

async function checkServerStatus() {
  const statusText = document.getElementById('statusText');
  const notice = document.getElementById('apiNotice');
  const serverDot = document.getElementById('serverDot');
  const serverLabel = document.getElementById('serverStatusLabel');
  try {
    const res = await fetch('/api/status', { signal: AbortSignal.timeout(3000) });
    const data = await res.json();
    if (data.status === 'running') {
      serverOnline = true;
      if (serverDot) { serverDot.style.background = 'var(--teal)'; serverDot.style.boxShadow = '0 0 6px var(--teal)'; }
      if (serverLabel) serverLabel.textContent = 'Server running ✦';
      if (data.api_key_set) {
        isApiKeySet = true;
        statusText.textContent = `Gemini Flash 3 Preview · Ready ✦`;
        statusText.style.color = 'var(--teal)';
        if (notice) notice.classList.add('hidden');
      } else {
        isApiKeySet = false;
        statusText.textContent = 'Set API key in server.py';
        statusText.style.color = 'var(--amber)';
        if (serverLabel) serverLabel.textContent = 'Key missing in server.py';
        if (serverDot) serverDot.style.background = 'var(--amber)';
      }
      // Sync history with backend on start
      if (window.syncHistoryWithBackend) window.syncHistoryWithBackend();
    }
  } catch (e) {
    serverOnline = false; isApiKeySet = false;
    statusText.textContent = 'Offline Mode (Basic)';
    statusText.style.color = 'var(--amber)';
    if (serverDot) { serverDot.style.background = 'var(--amber)'; serverDot.style.boxShadow = '0 0 6px var(--amber)'; }
    if (serverLabel) serverLabel.textContent = 'Offline';
    if (notice) notice.querySelector('span:last-child').textContent = '⚠️ Run: python server.py in your terminal for real AI.';
  }
}
checkServerStatus();

function showToast(msg, isError = false) {
  let toast = document.getElementById('toast');
  if (!toast) { toast = document.createElement('div'); toast.id = 'toast'; toast.className = 'toast'; document.body.appendChild(toast); }
  toast.textContent = msg;
  toast.className = 'toast' + (isError ? ' error' : '');
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => toast.classList.remove('show'), 3500);
}

function renderMarkdown(text) {
  return text
    .replace(/```[\w]*\n?([\s\S]*?)```/g, '<pre style="background:rgba(0,0,0,0.4);padding:12px;border-radius:8px;font-size:0.78rem;overflow-x:auto;border:1px solid rgba(0,229,204,0.15);margin:8px 0"><code>$1</code></pre>')
    .replace(/`([^`]+)`/g, '<code style="background:rgba(0,229,204,0.1);padding:2px 6px;border-radius:4px;font-size:0.82em;color:var(--teal)">$1</code>')
    .replace(/^### (.+)$/gm, '<h4 style="font-family:Playfair Display,serif;font-size:0.95rem;color:var(--teal);margin:12px 0 6px;letter-spacing:0.5px">$1</h4>')
    .replace(/^## (.+)$/gm, '<h3 style="font-family:Playfair Display,serif;font-size:1.05rem;color:var(--teal);margin:14px 0 8px;letter-spacing:0.5px">$1</h3>')
    .replace(/^# (.+)$/gm, '<h2 style="font-family:Playfair Display,serif;font-size:1.15rem;color:var(--teal);margin:14px 0 8px">$1</h2>')
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em style="color:var(--amber)">$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong style="color:var(--teal);font-weight:600">$1</strong>')
    .replace(/\*(.+?)\*/g, '<em style="color:var(--amber);font-style:normal;font-weight:500">$1</em>')
    .replace(/^---$/gm, '<hr style="border:none;height:1px;background:linear-gradient(90deg,transparent,rgba(0,229,204,0.2),transparent);margin:12px 0">')
    .replace(/^\s*[-•\*]\s+(.+)$/gm, '<li style="margin-bottom:6px;color:var(--text-soft);list-style:none;padding-left:16px;position:relative"><span style="position:absolute;left:0;color:var(--magenta)">◆</span>$1</li>')
    .replace(/^\s*(\d+)\.\s+(.+)$/gm, '<li style="margin-bottom:6px;color:var(--text-soft);list-style:none;padding-left:20px;position:relative"><span style="position:absolute;left:0;color:var(--teal);font-weight:600">$1.</span>$2</li>')
    .replace(/((<li[^>]*>.*<\/li>\n?)+)/g, '<ul style="padding:0;margin:8px 0">$1</ul>')
    .replace(/\n\n/g, '</p><p style="margin-bottom:8px">')
    .replace(/\n/g, '<br>');
}

const FALLBACK_RULES = [
  { keys: ["wedding", "bride", "bridal", "engagement", "proposal", "anniversary", "marriage"], answer: "## 💍 Wedding & Bridal Jewellery Guide\n\n**Engagement Rings** — Solitaire diamonds are timeless; halo settings add extra sparkle. Consider your partner's lifestyle — active people love bezel settings.\n\n**Wedding Bands** — Eternity bands pair beautifully with solitaires. *Mixed metals* (rose gold + white gold) are trending right now.\n\n💡 *Budget tip: Lab-grown diamonds offer the same brilliance at 40-60% less cost.*" },
  { keys: ["everyday", "daily", "casual", "work", "office", "simple", "minimalist"], answer: "## ✨ Everyday Jewellery Picks\n\n**Best metals for daily wear** — 14k gold or sterling silver resist tarnish well.\n\n- **Rings** — Thin stacking rings or a simple signet ring.\n- **Necklaces** — A delicate chain with a small pendant.\n- **Earrings** — Huggies or small hoops are the ultimate everyday earring.\n\n💡 *Build a capsule jewellery collection of 5-7 versatile pieces.*" },
  { keys: ["gemstone", "ruby", "emerald", "sapphire", "amethyst", "birthstone"], answer: "## 💠 Gemstone Guide\n\n- **Diamond (April)** — Hardest stone (10 Mohs). Brilliant and timeless.\n- **Ruby (July)** — Deep red passion stone. Very durable.\n- **Sapphire (September)** — Royal blue brilliance.\n- **Emerald (May)** — Lush green. More delicate, handle with care.\n\n💡 *Want a gemstone based on your birth month? Just tell me when you were born!*" }
];

function getClientFallbackAnswer(userMessage) {
  const lower = userMessage.toLowerCase();
  const greetings = ["hi", "hello", "hey", "hii", "helo"];
  if (greetings.some(g => lower.includes(g))) return "## 💎 Welcome to Lumina!\n\nI am your personal AI jewellery advisor. How can I help you sparkle today? ✦";
  let bestAnswer = null, bestScore = 0;
  for (const rule of FALLBACK_RULES) {
    let score = rule.keys.filter(k => lower.includes(k)).length;
    if (score > bestScore) { bestScore = score; bestAnswer = rule.answer; }
  }
  return bestAnswer || "## 💎 Tell Me More\n\nI would love to give you the best jewellery advice! Are you shopping for a special occasion or everyday wear? ✦";
}

async function callGemini(userMessage) {
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: userMessage, history: conversationHistory.slice(-10) })
    });
    const data = await res.json();
    if (!res.ok) return { text: `**Error** ✦\n\n${data.message || 'Something went wrong.'}`, error: true };
    conversationHistory.push({ role: 'user', parts: [{ text: userMessage }] });
    conversationHistory.push({ role: 'model', parts: [{ text: data.reply }] });
    return { text: data.reply, error: false };
  } catch (e) {
    const reply = getClientFallbackAnswer(userMessage);
    conversationHistory.push({ role: 'user', parts: [{ text: userMessage }] });
    conversationHistory.push({ role: 'model', parts: [{ text: reply }] });
    return { text: reply, error: false };
  }

}

const messagesEl = document.getElementById('messages');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const typingIndicator = document.getElementById('typingIndicator');
const menuToggle = document.getElementById('menuToggle');
const sidebar = document.getElementById('sidebar');
const micBtn = document.getElementById('micBtn');
const uploadBtn = document.getElementById('uploadBtn');
const imageInput = document.getElementById('imageInput');
const statsBtn = document.getElementById('statsBtn');
const statsModal = document.getElementById('statsModal');
const closeStats = document.getElementById('closeStats');

// ── Voice Input ────────────────────────────────────────────────
(function initVoice() {
  const micBtn = document.getElementById('micBtn');
  if (!micBtn) return;

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    console.warn("[Voice] Web Speech API not supported.");
    micBtn.style.display = 'none';
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = 'en-IN';
  recognition.continuous = false;
  recognition.interimResults = false;

  let isRecording = false;

  micBtn.onclick = () => {
    if (isRecording) {
      recognition.stop();
      return;
    }

    try {
      recognition.start();
    } catch (err) {
      console.error("[Voice] Start error:", err);
      // If already started, just ignore or stop
      recognition.stop();
    }
  };

  recognition.onstart = () => {
    isRecording = true;
    micBtn.classList.add('active');
    showToast('Listening... ✦');
    console.log("[Voice] Session started");
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    console.log("[Voice] Captured:", transcript);
    if (userInput) {
      userInput.value = transcript;
      sendMessage();
    }
  };

  recognition.onerror = (event) => {
    console.error("[Voice] API Error:", event.error);
    isRecording = false;
    micBtn.classList.remove('active');

    const errors = {
      'not-allowed': 'Microphone access denied. Please check browser settings.',
      'no-speech': 'No speech detected. Try again.',
      'network': 'Network error. Voice recognition requires internet.',
      'aborted': 'Voice input cancelled.'
    };

    showToast(errors[event.error] || `Voice error: ${event.error}`, true);
  };

  recognition.onend = () => {
    isRecording = false;
    micBtn.classList.remove('active');
    console.log("[Voice] Session ended");
  };
})();

// ── Image Upload ────────────────────────────────────────────────
uploadBtn.onclick = () => imageInput.click();

imageInput.onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (event) => {
    const base64 = event.target.result.split(',')[1];
    const welcome = document.getElementById('welcomeCard');
    if (welcome) welcome.remove();

    appendMessage("Identify this jewellery...", 'user');
    showTyping();

    try {
      const res = await fetch('/api/identify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64 })
      });
      const data = await res.json();
      hideTyping();
      if (data.reply) appendMessage(data.reply, 'bot');
      else appendMessage(data.error || "Could not identify jewellery.", 'bot', true);
    } catch (err) {
      hideTyping();
      appendMessage("Network error during identification.", 'bot', true);
    }
  };
  reader.readAsDataURL(file);
};


// ── Analytics ───────────────────────────────────────────────────
statsBtn.onclick = async () => {
  try {
    const res = await fetch('/api/stats');
    const data = await res.json();
    document.getElementById('statTotal').textContent = data.total;
    document.getElementById('statGemini').textContent = data.gemini;
    document.getElementById('statFallback').textContent = data.fallback;

    const topicsList = document.getElementById('topicsList');
    topicsList.innerHTML = Object.entries(data.topics || {})
      .sort((a, b) => b[1] - a[1])
      .map(([topic, count]) => `
        <div class="topic-tag">
          ${topic} <span class="topic-count">${count}</span>
        </div>
      `).join('');

    statsModal.classList.add('show');
  } catch (e) {
    showToast('Failed to load stats', true);
  }
};

closeStats.onclick = () => statsModal.classList.remove('show');
statsModal.onclick = (e) => { if (e.target === statsModal) statsModal.classList.remove('show'); };

function copyToClipboard(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    const originalContent = btn.innerHTML;
    btn.classList.add('copied');
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
      Copied!
    `;
    setTimeout(() => {
      btn.classList.remove('copied');
      btn.innerHTML = originalContent;
    }, 2000);
  });
}

function appendMessage(text, role, isError = false) {
  const msg = document.createElement('div');
  msg.className = `message ${role}`;
  const avatar = document.createElement('div');
  avatar.className = 'msg-avatar';
  avatar.textContent = role === 'bot' ? 'L' : '👤';
  const bubbleWrapper = document.createElement('div');
  bubbleWrapper.style.cssText = "display: flex; flex-direction: column; flex: 1; min-width: 0;";
  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble' + (isError ? ' error-bubble' : '');
  if (role === 'bot') {
    bubble.innerHTML = `<p style="margin-bottom:0">${renderMarkdown(text)}</p>`;
    const actions = document.createElement('div');
    actions.className = 'msg-actions';
    const copyBtn = document.createElement('button');
    copyBtn.className = 'copy-btn';
    copyBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
      Copy
    `;
    copyBtn.onclick = () => copyToClipboard(text, copyBtn);
    actions.appendChild(copyBtn);
    bubbleWrapper.appendChild(bubble);
    bubbleWrapper.appendChild(actions);
  } else {
    bubble.textContent = text;
    bubbleWrapper.appendChild(bubble);
  }
  msg.appendChild(avatar); msg.appendChild(bubbleWrapper);
  messagesEl.appendChild(msg);
  messagesEl.scrollTo({ top: messagesEl.scrollHeight, behavior: 'smooth' });
  return msg;
}

function showTyping() { typingIndicator.classList.add('show'); messagesEl.scrollTo({ top: messagesEl.scrollHeight, behavior: 'smooth' }); }
function hideTyping() { typingIndicator.classList.remove('show'); }

async function sendMessage(text) {
  const msg = (text || userInput.value).trim();
  if (!msg || isLoading) return;
  const welcome = document.getElementById('welcomeCard');
  if (welcome) welcome.remove();
  appendMessage(msg, 'user');
  userInput.value = ''; userInput.style.height = 'auto';
  isLoading = true; sendBtn.style.opacity = '0.5'; sendBtn.disabled = true;
  showTyping();
  await new Promise(r => setTimeout(r, 600));
  const { text: reply, error } = await callGemini(msg);
  hideTyping();
  appendMessage(reply, 'bot', error);
  if (window.saveCurrentChat) window.saveCurrentChat();
  isLoading = false; sendBtn.style.opacity = '1'; sendBtn.disabled = false;
}

sendBtn.addEventListener('click', () => sendMessage());
userInput.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } });
userInput.addEventListener('input', () => { userInput.style.height = 'auto'; userInput.style.height = Math.min(userInput.scrollHeight, 120) + 'px'; });

document.addEventListener('click', e => { if (e.target.classList.contains('chip')) sendMessage(e.target.dataset.msg); });
menuToggle.addEventListener('click', () => sidebar.classList.toggle('open'));
document.addEventListener('click', e => { if (window.innerWidth <= 768 && sidebar.classList.contains('open') && !sidebar.contains(e.target) && e.target !== menuToggle) sidebar.classList.remove('open'); });
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); userInput.focus(); } });

// ── Auth & Theme ────────────────────────────────────────────────
(function initAppLogic() {
  const authOverlay = document.getElementById('authOverlay');
  const authForm = document.getElementById('authForm');
  const authTitle = document.getElementById('authTitle');
  const authBtn = document.getElementById('authBtn');
  const toggleAuth = document.getElementById('toggleAuth');
  const toggleText = document.getElementById('toggleText');
  const themeToggle = document.getElementById('themeToggle');
  const logoutBtn = document.getElementById('logoutBtn');
  const nameGroup = document.getElementById('nameGroup'), nameInput = document.getElementById('username');
  let isLoginMode = true;

  function updateWelcomeMessage(name) {
    const welcomeH3 = document.querySelector('#welcomeCard h3');
    if (welcomeH3) welcomeH3.innerHTML = `Welcome back, <em>${name}</em>`;
  }

  const currentUser = localStorage.getItem('lumina_user');
  if (currentUser) { authOverlay.classList.add('hidden'); updateWelcomeMessage(currentUser); }

  toggleAuth.addEventListener('click', () => {
    isLoginMode = !isLoginMode;
    authTitle.textContent = isLoginMode ? 'Welcome back' : 'Create Account';
    authBtn.textContent = isLoginMode ? 'Log In' : 'Sign Up';
    toggleText.textContent = isLoginMode ? "Don't have an account?" : "Already have an account?";
    toggleAuth.textContent = isLoginMode ? 'Sign Up' : 'Log In';
    nameGroup.style.display = isLoginMode ? 'none' : 'block';

    nameInput.required = !isLoginMode;
  });

  authForm.addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('email').value, name = nameInput.value;
    const displayName = isLoginMode ? (email.split('@')[0]) : name;
    localStorage.setItem('lumina_user', displayName);
    authOverlay.classList.add('hidden');
    showToast(`Welcome, ${displayName}! ✦`);
    updateWelcomeMessage(displayName);
  });

  logoutBtn.addEventListener('click', () => { localStorage.removeItem('lumina_user'); authOverlay.classList.remove('hidden'); location.reload(); });

  const currentTheme = localStorage.getItem('lumina_theme') || 'dark';
  if (currentTheme === 'light') document.documentElement.classList.add('light-mode');
  themeToggle.addEventListener('click', () => {
    const isLight = document.documentElement.classList.toggle('light-mode');
    localStorage.setItem('lumina_theme', isLight ? 'light' : 'dark');
    showToast(`✦ ${isLight ? 'Light' : 'Dark'} mode enabled`);
  });
})();

// ── History ─────────────────────────────────────────────────────
(function initHistoryLogic() {
  const historyContainer = document.getElementById('chatHistory'), newChatBtn = document.getElementById('newChatBtn'), clearBtn = document.getElementById('clearBtn');
  let currentChatId = null;

  function getHistory() { return JSON.parse(localStorage.getItem('lumina_history') || '[]'); }
  function saveHistory(h) {
    localStorage.setItem('lumina_history', JSON.stringify(h));
    // If backend is online, sync current chat
    if (serverOnline && currentChatId) {
      fetch(`/api/conversation/${currentChatId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: conversationHistory,
          title: h.find(c => c.id === currentChatId)?.title || 'New Consultation'
        })
      });
    }
  }

  window.syncHistoryWithBackend = async function () {
    if (!serverOnline) return;
    try {
      const res = await fetch('/api/conversations');
      const backendHistory = await res.json();
      const localHistory = getHistory();

      // Merge: backend takes priority for existing IDs
      const merged = [...localHistory];
      Object.entries(backendHistory).forEach(([id, data]) => {
        const idx = merged.findIndex(c => c.id === id);
        const item = { id, title: data.title, history: data.messages, date: new Date(data.updated_at).toLocaleString() };
        if (idx !== -1) merged[idx] = item;
        else merged.unshift(item);
      });

      saveHistory(merged.slice(0, 50));
      renderHistory();
    } catch (e) { console.error("Sync failed", e); }
  };

  function renderHistory() {
    const h = getHistory();
    if (h.length === 0) { historyContainer.innerHTML = '<p class="empty-history">No past consultations</p>'; return; }
    historyContainer.innerHTML = h.map(item => `
      <div class="history-item ${item.id === currentChatId ? 'active' : ''}" data-id="${item.id}">
        <span class="history-icon">💎</span>
        <div class="history-info">
          <span class="history-title">${item.title}</span>
          <span class="history-date">${item.date}</span>
        </div>
        <button class="history-delete" data-id="${item.id}">✕</button>
      </div>`).join('');
    historyContainer.querySelectorAll('.history-item').forEach(el => el.addEventListener('click', e => { if (!e.target.classList.contains('history-delete')) loadChat(el.dataset.id); }));
    historyContainer.querySelectorAll('.history-delete').forEach(btn => btn.addEventListener('click', e => { e.stopPropagation(); deleteChat(btn.dataset.id); }));
  }

  function loadChat(id) {
    const h = getHistory(), chat = h.find(c => c.id === id);
    if (!chat) return;
    currentChatId = id; conversationHistory = chat.history || [];
    messagesEl.innerHTML = '';
    if (conversationHistory.length === 0) startNewChat();
    else { conversationHistory.forEach(m => appendMessage(m.parts[0].text, m.role === 'user' ? 'user' : 'bot')); }
    renderHistory();
  }

  window.saveCurrentChat = function () {
    if (conversationHistory.length === 0) return;
    const h = getHistory(), now = new Date(), dateStr = now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const firstMsg = conversationHistory.find(m => m.role === 'user');
    const title = firstMsg ? firstMsg.parts[0].text.substring(0, 25) + '...' : 'New Consultation';
    if (!currentChatId) {
      currentChatId = 'chat_' + Date.now();
      h.unshift({ id: currentChatId, title, date: dateStr, history: conversationHistory });
    } else {
      const idx = h.findIndex(c => c.id === currentChatId);
      if (idx !== -1) { h[idx].history = conversationHistory; h[idx].title = title; const item = h.splice(idx, 1)[0]; h.unshift(item); }
    }
    saveHistory(h.slice(0, 50)); renderHistory();
  };

  function deleteChat(id) {
    let h = getHistory().filter(c => c.id !== id);
    saveHistory(h); if (currentChatId === id) startNewChat(); else renderHistory();
    showToast('Consultation deleted');
  }

  window.startNewChat = function () {
    currentChatId = null; conversationHistory = []; messagesEl.innerHTML = '';
    const card = document.createElement('div'); card.id = 'welcomeCard'; card.className = 'welcome-card';
    const name = localStorage.getItem('lumina_user') || 'Guest';
    card.innerHTML = `
      <div class="glowing-diamond welcome-size">💎</div>
      <h3>Welcome back, <em>${name}</em></h3>
      <p>Your luxury AI-powered jewellery advisor, now enhanced with <strong>Google Gemini AI</strong>. Ask me anything about rings, necklaces, gemstones, styling, and more.</p>
      <div class="welcome-chips">
        <span class="chip" data-msg="What's trending in jewellery right now in 2026?">✦ Trending Now</span>
        <span class="chip" data-msg="Help me pick a unique birthday gift for my mother who loves jewellery">✦ Gift Ideas</span>
        <span class="chip" data-msg="What metal is best for people with sensitive skin?">✦ Skin-Safe Metals</span>
        <span class="chip" data-msg="I have a budget of ₹50,000, what fine jewellery can I buy?">✦ Budget Guide</span>
      </div>`;
    messagesEl.appendChild(card); renderHistory();
  };


  newChatBtn.addEventListener('click', startNewChat);
  clearBtn.addEventListener('click', () => { startNewChat(); showToast('✦ Consultation cleared'); });
  renderHistory();
  if (!currentChatId) startNewChat();
})();
