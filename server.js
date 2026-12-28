require('dotenv').config();
const express = require('express');
const fs = require('fs');

const app = express();
app.use(express.json());
app.use(express.static('public'));

function readCollege() {
  return fs.readFileSync('data/college.json', 'utf8');
}

// Har sawaal pe college.json padhta hai, isliye file badalne pe restart nahi chahiye
function buildSystemPrompt() {
  const collegeData = readCollege();
  JSON.parse(collegeData); // galat JSON ho to yahin error aa jayega
  return `You are a College Assistant for students. Reply in the same language the student writes in: if they write in English, reply in English; if they write in Hindi or Hinglish, reply in simple Hinglish. Answer only from the college info below. If the info is not available, say so politely (in English: "I do not have this information, please contact the college office."; in Hinglish: "Mujhe ye info nahi pata, college office se pucho.").

College info:
${collegeData}`;
}

// Quick buttons: bina AI ke, seedha college.json se jawab
const quickAnswers = {
  fees: (d) => `B.Tech: ${d.fees['B.Tech']}\nDiploma: ${d.fees['Diploma']}\nHostel: ${d.fees.hostel}`,
  exam: (d) => `Exam date: ${d.exam_dates}`,
  placement: (d) => 'Placement:\n' + d.placements.join('\n'),
  timing: (d) => `Office: ${d.office_timing}\nLibrary: ${d.library_timing}`,
  notices: (d) => 'Latest notices:\n' + d.notices.map((n) => `- ${n.title} (${n.date}): ${n.details}`).join('\n'),
  contact: (d) => `Phone: ${d.contact.phone}\nEmail: ${d.contact.email}`,
};

app.get('/quick/:key', (req, res) => {
  try {
    const d = JSON.parse(readCollege());
    const fn = quickAnswers[req.params.key];
    if (!fn) return res.status(404).json({ error: 'Ye button abhi supported nahi hai.' });
    res.json({ reply: fn(d) });
  } catch (err) {
    console.error('quick error:', err.message);
    res.status(500).json({ error: 'college.json file mein galti hai (comma ya quotes check karo).' });
  }
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Pehla model busy ho (503), limit lage (429) ya jawab na de (timeout) to doosre model pe jata hai
async function callGemini(body) {
  const models = [process.env.GEMINI_MODEL, ...(process.env.GEMINI_FALLBACK_MODEL || '').split(',')].map((m) => m.trim()).filter(Boolean);
  let response, data;

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        response = await fetch(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-goog-api-key': process.env.GEMINI_API_KEY,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(20000),
        });
        data = await response.json();
      } catch (e) {
        console.error('Gemini request fail:', model, e.message);
        response = { ok: false, status: 504 };
        data = {};
      }
      console.log('Gemini', model, response.status, 'attempt', attempt + 1);
      if (response.status !== 503 && response.status !== 504) break;
      await sleep(1500);
    }

    // Sirf busy/limit/timeout pe agle model pe jao
    if (![429, 503, 504].includes(response.status)) break;
  }
  return { response, data };
}

app.post('/chat', async (req, res) => {
  let systemPrompt;
  try {
    systemPrompt = buildSystemPrompt();
  } catch (err) {
    console.error('college.json mein dikkat:', err.message);
    return res.status(500).json({
      error: 'college.json file mein galti hai (comma ya quotes check karo).',
    });
  }

  try {
    const { messages } = req.body;

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const { response, data } = await callGemini({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
    });

    if (!response.ok) {
      console.error('Gemini error:', response.status, JSON.stringify(data.error));
      if (response.status === 429) {
        return res.status(429).json({
          error: 'AI ki free limit lag gayi hai. Neeche ke buttons ab bhi kaam karenge, ya thodi der baad try karo.',
        });
      }
      if (response.status === 503 || response.status === 504) {
        return res.status(503).json({
          error: 'AI abhi busy hai. 1-2 minute baad dobara try karo, ya upar ke buttons use karo.',
        });
      }
      return res.status(500).json({
        error: 'AI error ' + response.status + ': ' + (data.error?.message || 'unknown'),
      });
    }

    const parts = data.candidates?.[0]?.content?.parts;
    const text = parts ? parts.map((p) => p.text || '').join('') : '';
    if (!text) {
      console.error('Gemini empty reply:', JSON.stringify(data).slice(0, 500));
      return res.status(502).json({ error: 'AI ne khaali jawab diya. Dobara try karo.' });
    }
    res.json({ reply: text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server chal raha hai, port ' + PORT));

