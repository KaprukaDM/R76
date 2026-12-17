# R76 — Kapruka Partner Central chatbot

R76 is a small English support chatbot for testing the initial Kapruka Partner Central knowledge base. Its personality is a fictional, larger-than-life mentor with tasteful Rajinism: confident, warm, witty, and practical.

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
- `knowledge/uploads/` — uploaded TXT, MD, CSV, JSON, XML, PDF, DOCX, HTML, HTM, PNG, JPEG, and WebP files are stored here locally and ignored by Git.
- `knowledge/uploads/terms-and-conditions.pdf` — the uploaded Kapruka terms and conditions document, tracked with the app so it is available in deployments.
- `knowledge/uploads/category-contact-list.md` — structured category-to-contact routing extracted from the supplied Partner Central screenshot PDF.
- `knowledge/uploads/category-contact-list.pdf` — the original category contact list PDF.
- `knowledge/uploads/partner-central-public-page.md` — public information extracted from the Partner Central landing/login page.
- `knowledge/uploads/sitemap-category-root.xml`, `sitemap-category-sub.xml`, and `sitemap-category-sub-sub.xml` — public Kapruka category sitemap sources.
- `knowledge/uploads/category-path-overrides.md` — owner-supplied exact category path for dog food.
- `knowledge/training.json` — local question-and-answer corrections created in the Training tab; ignored by Git so training stays local.
- `knowledge/usage.json` — local token/cost usage history created by the Cost tab; ignored by Git.
- `server.js` — Express server, grounding instructions, health check, and OpenAI Responses API route.
- `public/` — the R76 browser test interface.

Use the **Files** tab in the frontend to add more partner documents. Uploaded text is extracted on the server and included as additional knowledge for the next chat request. The initial version does not access live Partner Central records. It answers from the supplied and uploaded knowledge and tells the user when a question is outside that scope.

Set `ADMIN_DASHBOARD_KEY` in the server environment to enable the protected **Chats** tab. Chat logs and daily usage are stored locally in ignored files; production deployments should use persistent storage for long-term retention.

The paperclip in the chat composer is separate from the Files tab: it attaches up to four PNG, JPEG, or WebP images to the current question for visual analysis. Those chat attachments are shown in the conversation and are not added to training knowledge.

Use the **Training** tab to save a question and the exact answer R76 should use. An exact repeat of a trained question returns the saved answer directly; related questions receive the saved examples as human-approved guidance for the model.

Use the **Cost** tab to see OpenAI request count, input/output tokens, and an estimated USD total based on the configured model rates. Configure `OPENAI_INPUT_COST_PER_MILLION` and `OPENAI_OUTPUT_COST_PER_MILLION` when pricing changes.
