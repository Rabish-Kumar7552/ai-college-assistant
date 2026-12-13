const messagesEl = document.getElementById('messages');
const input = document.getElementById('input');
const sendBtn = document.getElementById('send');
const history = [];

function addMessage(text, who) {
  const div = document.createElement('div');
  div.className = 'msg ' + who;
  div.textContent = text;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return div;
}

async function send(textArg) {
  const text = (typeof textArg === 'string' ? textArg : input.value).trim();
  if (!text || sendBtn.disabled) return;
  addMessage(text, 'user');
  history.push({ role: 'user', content: text });
  input.value = '';
  sendBtn.disabled = true;

  const typing = addMessage('Soch raha hu...', 'bot typing');

  try {
    const res = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history }),
    });
    const data = await res.json();
    typing.remove();
    const reply = data.reply || 'Error: ' + data.error;
    addMessage(reply, 'bot');
    if (data.reply) history.push({ role: 'assistant', content: reply });
  } catch (e) {
    typing.remove();
    addMessage('Server se connect nahi ho paya.', 'bot');
  }
  sendBtn.disabled = false;
  input.focus();
}

sendBtn.addEventListener('click', () => send());
input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => send(chip.dataset.q));
});
