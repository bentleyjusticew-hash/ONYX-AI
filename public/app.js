const $ = (s) => document.querySelector(s);
const form=$("#chatForm"), input=$("#messageInput"), messages=$("#messages"), welcome=$("#welcome");
const sendButton=$("#sendButton"), historyList=$("#historyList");
const STORAGE_KEY="onyx-ai-conversations-v2";
let conversations=load(), activeId=null, busy=false, toastTimer;
function load(){try{const x=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");return Array.isArray(x)?x:[]}catch{return[]}}
function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(conversations.slice(0,30)))}
function current(){return conversations.find(x=>x.id===activeId)}
function newConversation(){activeId=crypto.randomUUID();conversations.unshift({id:activeId,title:"New conversation",messages:[]});messages.innerHTML="";welcome.hidden=false;renderHistory();save()}
function renderHistory(){historyList.innerHTML="";if(!conversations.length){const e=document.createElement("div");e.className="history-empty";e.textContent="Your conversations will appear here.";historyList.append(e);return}conversations.forEach(c=>{const b=document.createElement("button");b.className="history-item"+(c.id===activeId?" selected":"");b.textContent=c.title||"New conversation";b.addEventListener("click",()=>openConversation(c.id));historyList.append(b)})}
function openConversation(id){const c=conversations.find(x=>x.id===id);if(!c)return;activeId=id;messages.innerHTML="";welcome.hidden=c.messages.length>0;c.messages.forEach(m=>addMessage(m.role,m.content));renderHistory();scroll();closeSidebar()}
function addMessage(role,content){const row=document.createElement("article");row.className="message "+role;const avatar=document.createElement("div");avatar.className="message-avatar";avatar.textContent=role==="user"?"Y":"O";const body=document.createElement("div");body.className="message-content";body.textContent=content;body.style.whiteSpace="pre-wrap";row.append(avatar,body);messages.append(row);return body}
function scroll(){const area=$("#chatScroll");requestAnimationFrame(()=>area.scrollTop=area.scrollHeight)}
function toast(s){const t=$("#toast");t.textContent=s;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2800)}
function setBusy(v){busy=v;sendButton.disabled=v;sendButton.innerHTML=v?"<span>…</span>":"<span>↑</span>"}
function typing(){const row=document.createElement("article");row.className="message assistant";row.id="typing";const a=document.createElement("div");a.className="message-avatar";a.textContent="O";const d=document.createElement("div");d.className="typing";d.innerHTML="<span></span><span></span><span></span>";row.append(a,d);messages.append(row);scroll()}
async function sendMessage(raw){const message=raw.trim();if(!message||busy)return;if(!activeId)newConversation();const c=current();welcome.hidden=true;c.messages.push({role:"user",content:message});if(c.title==="New conversation")c.title=message.slice(0,34)+(message.length>34?"…":"");addMessage("user",message);input.value="";resize();renderHistory();save();setBusy(true);typing();try{const r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message})});const data=await r.json().catch(()=>({}));$("#typing")?.remove();if(!r.ok)throw new Error(data.error||"Request failed.");const reply=data.reply||"No text generated.";c.messages.push({role:"assistant",content:reply});addMessage("assistant",reply);save()}catch(e){$("#typing")?.remove();addMessage("assistant",e.message||"Couldn't reach ONYX.");toast(e.message||"Couldn't reach ONYX.")}finally{setBusy(false);input.focus();scroll()}}
function resize(){input.style.height="auto";input.style.height=Math.min(input.scrollHeight,170)+"px"}
function closeSidebar(){$("#sidebar").classList.remove("open")}
form.addEventListener("submit",e=>{e.preventDefault();sendMessage(input.value)});
input.addEventListener("input",resize);
input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();form.requestSubmit()}});
$("#newChat").addEventListener("click",()=>{newConversation();closeSidebar();input.focus()});
$("#clearChat").addEventListener("click",()=>{if(!activeId){newConversation();return}const c=current();if(c){c.messages=[];c.title="New conversation"}messages.innerHTML="";welcome.hidden=false;renderHistory();save();toast("Conversation reset")});
$("#mobileMenu").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
document.querySelectorAll(".suggestion").forEach(b=>b.addEventListener("click",()=>sendMessage(b.dataset.prompt||"")));
async function checkHealth(){try{const r=await fetch("/api/health");const d=await r.json();$("#statusDot").classList.toggle("online",d.trained);$("#statusText").textContent=d.trained?"Local model ready":"Model needs training"}catch{$("#statusText").textContent="Local server unavailable"}}
renderHistory();if(conversations.length)openConversation(conversations[0].id);else newConversation();checkHealth();
