require('dotenv').config();
const express = require('express');
const fs = require('fs');

const app = express();
app.use(express.json());
app.use(express.static('public'));

// Har sawaal pe college.json padhta hai, isliye file badalne pe restart nahi chahiye
function buildSystemPrompt() {
  const collegeData = fs.readFileSync('data/college.json', 'utf8');
  JSON.parse(collegeData); // galat JSON ho to yahin error aa jayega
  return `You are a College Assistant for students. Reply in the same language the student writes in: if they write in English, reply in English; if they write in Hindi or Hinglish, reply in simple Hinglish. Answer only from the college info below. If the info is not available, say so politely (in English: "I do not have this information, please contact the college office."; in Hinglish: "Mujhe ye info nahi pata, college office se pucho.").

College info:
${collegeData}`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function callGemini(body) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL}:generateContent`;
  let response, data;

  for (let attempt = 0; attempt < 3; attempt++) {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify(body),
    });
    data = await response.json();

    // Sirf 503 (high demand) pe retry. 429 pe retry nahi, warna quota aur jaldi khatam hota hai
    if (response.status !== 503) break;
    await sleep(1500 * (attempt + 1));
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
          error: 'Free limit lag gayi hai. 1-2 minute ruko aur dobara try karo.',
        });
      }
      return res.status(500).json({
        error: 'AI error ' + response.status + ': ' + (data.error?.message || 'unknown'),
      });
    }
    res.json({ reply: data.candidates[0].content.parts[0].text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

const PORT = process.env.PORT || 3000; app.listen(PORT, () => console.log('Server chal raha hai, port ' + PORT));



