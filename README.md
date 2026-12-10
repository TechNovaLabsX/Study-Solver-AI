# Study Solver AI

[Download the Word project report](./docs/project-report.docx?raw=true)


Developed by Mr E HEMANATHAN

A chat-first study assistant for English and Tamil, with a browser-based revision workspace.

## Start here

- **[Open the live AI chat](https://study-solver-ai.vercel.app/).** Type a question, tick the consent box, and select **Send question**. The reply appears in the same chat. Try one of the sample questions if you are not sure where to start.
- **[Open the GitHub Pages study preview](https://technovalabsx.github.io/Study-Solver-AI/).** This static version can run local study tools, not the AI server. Use the Vercel link for live replies.
- **[View the source of the deployed chat](https://github.com/TechNovaLabsX/Study-Solver-AI/tree/staging/cloudflare-study).** This branch contains the chat UI, server code, and tests.

## What you can do

| Tool | How to use it |
| --- | --- |
| AI chat | Ask about topics such as coding, maths, science, or history. **Language and answer style** lets you choose English, Tamil, and a quick answer, hint, or practice question. Important answers should be checked; the model can be wrong. |
| Local study tools | Open **Study tools** for curated lessons, a quiz, flashcards, a glossary, a focus timer, a lesson checklist, spaced recall, a scratchpad, and summary statistics. |
| New chat | Clears this tab’s conversation. Refreshing the page also clears the chat. Local checklist and review progress can stay on this browser. |

Cloud consent is required for each question. The server gets the current question and selected options, not the previous chat, bookmarks, or scratchpad. Include any needed context when asking a follow-up. Do not enter private information. Cloud access has daily limits; the local tools stay available.

## Run the project in VS Code

1. Clone this repository and open the folder in VS Code.
2. Run `python3 -m http.server 8000` from the project folder.
3. Open `http://localhost:8000/` to use the local tools. This command does not launch the Vercel API.

| File | Purpose |
| --- | --- |
| `index.html` | Chat screen and study-tool markup. |
| `style.css` | Responsive layout, focus styles, and colours. |
| `script.js` | Browser interactions, local tools, and display of streamed replies. |
| `api/study-chat.js` | Server-side consent, quota enforcement, and model routing. |
| `lib/` and `tests/` | Server helpers and mock tests in the deployed source snapshot. |

The live tutor uses a Vercel server route, a separate Study Solver knowledge and quota store, and Cloudflare inference. Server keys are not included in the source download.
