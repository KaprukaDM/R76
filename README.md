# R76 — Kapruka Partner Central chatbot

R76 is a small English support chatbot for testing the initial Kapruka Partner Central knowledge base.

## Run locally

Requirements: Node.js 20 or newer.

```powershell
npm install
Copy-Item .env.example .env
```

Open `.env` and replace `your_openai_api_key_here` with an OpenAI API key. The key is read only by the server and is never sent to the browser.

```powershell
npm start
```

Open [http://localhost:3000](http://localhost:3000).

For auto-reloading during development:

```powershell
npm run dev
```

Set `OPENAI_MODEL` in `.env` if you want to use a different model. The default is `gpt-4.1-mini`.

## Project layout

- `knowledge/partner-central.md` — the English knowledge base created from the supplied transcripts.
- `server.js` — Express server, grounding instructions, health check, and OpenAI Responses API route.
- `public/` — the R76 browser test interface.

The initial version does not access live Partner Central records. It answers from the supplied knowledge base and tells the user when a question is outside that scope.
