# Fine Print

**Live site: https://fine-print-trials.netlify.app**

**Read a clinical trial before you say yes.** Fine Print finds studies that are recruiting now, and lets your own AI
put the official record into plain words. Every statement is tied to the line of the record it comes from.

Built with [AI Connect](https://github.com/tensorpass/aiconnect) and live data from
[ClinicalTrials.gov](https://clinicaltrials.gov).

![A plain statement on the left, joined by a pink line to the sentence it comes from in the record on the right](docs/reading.png)

## Why this needs AI Connect

People ask a trial finder about their diagnosis, their medication and their cycle. A site that answers with its own API
key receives all of that and pays for each answer. With AI Connect, the answer runs on the visitor's own account. This
site has no server, no key and no copy of the question.

## Try it

```bash
npm install
npm run dev
```

- **No AI account:** press **See an example**. A scripted answer runs through the same tools, approval card and quote
  check as a real one, and the page says it is scripted.
- **With your AI:** add [AI Wallet](https://tensorpass.app/wallet), search for a condition, open a study and connect.
- **Sign in with TensorPass:** optional. Put a site key in `.env.local` (see `.env.example`). Free answers stay off on
  purpose: they run on free models whose providers may train on them, and people type about their health here.

## How it works

| Part | What it does |
| --- | --- |
| `src/ai/tools.ts` | Four tools that run in the page: search, read, show a reading, draft a message. |
| `src/registry/verifyQuote.ts` | Finds each quote in the record, word for word. A quote that isn't there is flagged to the visitor and sent back to the model to fix. |
| `src/ai/message.ts` | Builds the message from separate parts, so a struck detail can't return inside a sentence. |
| `src/ui/MessageCard.tsx` | AI Connect's approval, drawn as a card where you strike out what you won't share. |
| `src/ui/Thread.tsx` | The line from the statement to its source. |
| `src/ai/example.ts` | The scripted client behind the example. |

The design decisions are in [DESIGN.md](DESIGN.md).

## Tests

```bash
npm test          # quotes, parsing, redaction
npm run build && npx playwright install chromium && npm run e2e
```

The browser tests cover the example in five languages, a stand-in wallet on the live path, a quote the model made up,
and a reload that keeps the conversation.

## Limits

- It explains public records. It can't say whether someone qualifies, and it isn't medical advice.
- A checked quote proves the line exists. It doesn't prove the plain sentence reads it correctly, which is why both are
  always shown together.
- French, Hebrew, Arabic and Chinese were drafted with AI and need native review.
- It has not been tested with patients yet.

Made with help from an AI coding tool (Claude). Not affiliated with ClinicalTrials.gov or the U.S. National Library of
Medicine. Licensed under Apache 2.0.
