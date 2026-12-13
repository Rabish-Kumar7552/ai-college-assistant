# AI College Assistant

A chatbot that answers student questions about GIET, Baniatangi (fees, branches, exam dates, timings, placements, contact). It replies in English or Hinglish, depending on how the student writes.

## Features
- Chat page with quick buttons (Fees, Exam, Placement, Timing, Contact) that answer instantly from college data
- AI answers for typed questions, using the Gemini API
- College data lives in data/college.json, and changes apply without restarting the server

## Tech stack
- Node.js, Express
- HTML, CSS, JavaScript
- Gemini API

## Setup
1. Install Node.js
2. Run: npm install
3. Create a .env file with:

        GEMINI_API_KEY=your_key_here
        GEMINI_MODEL=your_model_id_here

4. Run: node server.js
5. Open http://localhost:3000
