# AI College Assistant

A chatbot that answers student questions about GIET, Baniatangi: fees, branches, exam dates, notices, timings, placements and contact details. It replies in English or Hinglish, depending on how the student writes.

## Features
- Quick buttons (Fees, Exam, Placement, Timing, Contact, Notices) that answer instantly from college data, without using AI
- AI answers for typed questions, using the Gemini API
- Replies in English or Hinglish, matching the student
- College data lives in data/college.json, and changes apply without restarting the server

## Tech stack
- Node.js, Express
- HTML, CSS, JavaScript
- Gemini API

## How it works
1. The student opens the chat page and either taps a quick button or types a question
2. Quick buttons are answered directly from data/college.json
3. Typed questions go to the Gemini API together with the college data, and the model answers only from that data

## Setup
1. Install Node.js
2. Run: npm install
3. Create a .env file with:

        GEMINI_API_KEY=your_key_here
        GEMINI_MODEL=your_model_id_here

4. Run: node server.js
5. Open http://localhost:3000

## Updating college data
Edit data/college.json and save. The next question uses the new data.
