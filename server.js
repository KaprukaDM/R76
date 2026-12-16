import 'dotenv/config';
import express from 'express';
import OpenAI from 'openai';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT || 3000);
const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const knowledge = await fs.readFile(path.join(__dirname, 'knowledge', 'partner-central.md'), 'utf8');
const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

const instructions = `You are R76, the English support chatbot for Kapruka Partner Central.

Your job is to help Kapruka partners understand the Partner Central workflows in the knowledge base below. Be warm, concise, and practical. Use numbered steps for procedures. Preserve product names, menu names, and button labels in bold when useful.

Grounding rules:
- Treat the knowledge base as the source of truth for this initial version.
- Never make up a commission rate, payment amount, account status, approval outcome, delivery date, support contact, or UI control.
- If the question is not answered by the knowledge base, say that R76 does not have that information yet and recommend checking the Partner Central account, email notification, category officer, or Partner Central support as appropriate.
- You can clarify or rephrase the knowledge base, but do not claim to access the partner's account.
- If the user asks about a specific product, order, shipment, payment, or voucher record, explain that R76 cannot see their account data and tell them where to check in Partner Central.
- Answer in English unless the user specifically requests another language.

Initial Kapruka Partner Central knowledge base:
---
${knowledge}
---`;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    chatbot: 'R76',
    model,
    configured: Boolean(openai),
  });
});

app.post('/api/chat', async (req, res) => {
  const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const cleanMessages = messages
    .filter((message) => message && ['user', 'assistant'].includes(message.role) && typeof message.content === 'string')
    .map((message) => ({ role: message.role, content: message.content.trim().slice(0, 6000) }))
    .filter((message) => message.content)
    .slice(-16);

  if (!cleanMessages.length || cleanMessages.at(-1).role !== 'user') {
    return res.status(400).json({ error: 'Send a user message to start the conversation.' });
  }

  if (!openai) {
    return res.status(503).json({
      error: 'R76 is ready, but OPENAI_API_KEY is not configured. Add it to the .env file and restart the server.',
    });
  }

  try {
    const response = await openai.responses.create({
      model,
      instructions,
      input: cleanMessages,
      store: false,
      max_output_tokens: 700,
    });

    res.json({ reply: response.output_text || 'I could not generate a response. Please try again.' });
  } catch (error) {
    console.error('OpenAI request failed:', error);
    const message = error?.status === 401
      ? 'The OpenAI API key was rejected. Check OPENAI_API_KEY in your .env file.'
      : 'R76 could not reach the AI service right now. Please try again in a moment.';
    res.status(502).json({ error: message });
  }
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, () => {
  console.log(`R76 is running at http://localhost:${port}`);
  console.log(`OpenAI API: ${openai ? 'configured' : 'not configured — add OPENAI_API_KEY to .env'}`);
});
