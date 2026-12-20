const $ = (selector) => document.querySelector(selector);
const form = $("#chatForm");
const input = $("#messageInput");
const messages = $("#messages");
const welcome = $("#welcome");
const sendButton = $("#sendButton");
const historyList = $("#historyList");
const STORAGE_KEY = "onyx-ai-conversations-v1";

let conversations = loadConversations();
let activeId = null;
let previousResponseId = null;
let busy = false;
let toastTimer;

function loadConversations() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations.slice(0, 30)));
}
function currentConversation() {
  return conversations.find((item) => item.id === activeId);
}
function newConversation() {
  activeId = crypto.randomUUID();
  previousResponseId = null;
  conversations.unshift({ id: activeId, title: "New conversation", messages: [], responseId: null });
  messages.innerHTML = "";
  welcome.hidden = false;
  renderHistory();
  save();
}
function renderHistory() {
  historyList.innerHTML = "";
  if (!conversations.length) {
    const empty = document.createElement("div");
    empty.className = "history-empty";
    empty.textContent = "Your conversations will appear here.";
    historyList.append(empty);
    return;
  }
  conversations.forEach((conversation) => {
    const button = document.createElement("button");
    button.className = "history-item" + (conversation.id === activeId ? " selected" : "");
    button.textContent = conversation.title || "New conversation";
    button.title = button.textContent;
    button.addEventListener("click", () => openConversation(conversation.id));
    historyList.append(button);
  });
}
function openConversation(id) {
  const conversation = conversations.find((item) => item.id === id);
  if (!conversation) return;
  activeId = id;
  previousResponseId = conversation.responseId || null;
  messages.innerHTML = "";
  welcome.hidden = conversation.messages.length > 0;
  conversation.messages.forEach((message) => addMessage(message.role, message.content));
  renderHistory();
  scrollToBottom();
  closeSidebar();
}
function addMessage(role, content) {
  const row = document.createElement("article");
  row.className = "message " + role;
  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "Y" : "O";
  const body = document.createElement("div");
  body.className = "message-content";
  body.textContent = content;
  row.append(avatar, body);
  messages.append(row);
  return body;
}
function setAssistantText(element, text) {
  // Render plain text safely; preserve paragraphs without interpreting model HTML.
  element.textContent = text;
  element.style.whiteSpace = "pre-wrap";
}
function scrollToBottom() {
  const area = $("#chatScroll");
  requestAnimationFrame(() => { area.scrollTop = area.scrollHeight; });
}
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}
function setBusy(value) {
  busy = value;
  sendButton.disabled = value;
  sendButton.innerHTML = value ? '<span>…</span>' : '<span>↑</span>';
}
function addTyping() {
  const row = document.createElement("article");
  row.className = "message assistant";
  row.id = "typing";
  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = "O";
  const dots = document.createElement("div");
  dots.className = "typing";
  dots.innerHTML = "<span></span><span></span><span></span>";
  row.append(avatar, dots);
  messages.append(row);
  scrollToBottom();
}
async function sendMessage(raw) {
  const message = raw.trim();
  if (!message || busy) return;
  if (!activeId) newConversation();
  const conversation = currentConversation();
  welcome.hidden = true;
  conversation.messages.push({ role: "user", content: message });
  if (conversation.title === "New conversation") conversation.title = message.slice(0, 34) + (message.length > 34 ? "…" : "");
  addMessage("user", message);
  input.value = "";
  resizeInput();
  renderHistory();
  save();
  setBusy(true);
  addTyping();
  scrollToBottom();

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, previousResponseId })
    });
    const data = await response.json().catch(() => ({}));
    $("#typing")?.remove();
    if (!response.ok) throw new Error(data.error || "The request failed.");
    previousResponseId = data.responseId || previousResponseId;
    conversation.responseId = previousResponseId;
    const reply = data.reply || "I didn't receive a response. Try again.";
    conversation.messages.push({ role: "assistant", content: reply });
    setAssistantText(addMessage("assistant", reply), reply);
    save();
  } catch (error) {
    $("#typing")?.remove();
    const errorText = error.message || "Couldn't reach ONYX.";
    addMessage("assistant", errorText);
    showToast(errorText);
  } finally {
    setBusy(false);
    input.focus();
    scrollToBottom();
  }
}
function resizeInput() {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 170) + "px";
}
function closeSidebar() { $("#sidebar").classList.remove("open"); }

form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(input.value);
});
input.addEventListener("input", resizeInput);
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});
$("#newChat").addEventListener("click", () => { newConversation(); closeSidebar(); input.focus(); });
$("#clearChat").addEventListener("click", () => {
  if (!activeId) { newConversation(); return; }
  const conversation = currentConversation();
  if (conversation) {
    conversation.messages = [];
    conversation.responseId = null;
    conversation.title = "New conversation";
  }
  previousResponseId = null;
  messages.innerHTML = "";
  welcome.hidden = false;
  renderHistory();
  save();
  showToast("Conversation reset");
});
$("#mobileMenu").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
document.querySelectorAll(".suggestion").forEach((button) => {
  button.addEventListener("click", () => sendMessage(button.dataset.prompt || ""));
});

async function checkHealth() {
  try {
    const response = await fetch("/api/health");
    const data = await response.json();
    $("#statusDot").classList.toggle("online", data.configured);
    $("#statusText").textContent = data.configured ? "AI connection ready" : "API key not configured";
  } catch {
    $("#statusText").textContent = "Server unavailable";
  }
}

renderHistory();
if (conversations.length) openConversation(conversations[0].id);
else newConversation();
checkHealth();
