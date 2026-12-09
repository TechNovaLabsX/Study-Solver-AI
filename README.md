# Study Solver AI

Developed by Mr E HEMANATHAN

Tamil and English offline study chat with curated CS lessons, flashcards, quizzes, bookmarks, and optional on-device English AI in supported browsers.

[Open the GitHub Pages preview](https://technovalabsx.github.io/Study-Solver-AI/)

## Modules and functionality

- **Study chat:** Matches typed questions to a curated library and supports bilingual explanations, examples, comparisons, and quiz follow-ups.
- **Practice tools:** Lesson search, flashcards, short quizzes, glossary, bookmarks, and in-tab progress.
- **Optional local AI:** Explicitly request an English answer when the browser already exposes a ready on-device model.

## Stack and tools

- HTML5 (page structure), CSS3 (responsive design), and vanilla JavaScript (behavior).
- Browser DOM, localStorage for bookmarks, and optional browser LanguageModel API.
- GitHub for source control and GitHub Pages for this preview. No package installation or build is needed for the main frontend.

## Source files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure and accessible controls |
| `style.css` | Layout, component styles, and responsive rules |
| `script.js` | Input handling, user interface logic, and feature modules |

## Functions and classes

| Key function | Responsibility |
| --- | --- |
| `findCoach()` | Ranks lesson matches using known topic aliases. |
| `chooseLanguage()` | Chooses English or Tamil for the curated response. |
| `reply()` | Builds a lesson answer, example, quiz, or fallback. |
| `chatTurn()` | Appends plain-text messages to the session. |
| `renderGlossary()` | Displays filtered English–Tamil terms. |
| `showQuiz()` | Presents the built-in practice questions. |

**CSS classes:** `.coach`, `.coach-turn`, `.box`. **JavaScript:** the main app uses functions and browser events, not custom JavaScript classes.

<details>
<summary>Named functions in script.js</summary>

`search()`, `show()`, `draw()`, `parseSaved()`, `findTerms()`, `make()`, `pulse()`, `renderProgress()`, `renderSaved()`, `updateSave()`, `flashShow()`, `go()`, `showQuiz()`, `renderGlossary()`, `renderModel()`, `findCoach()`, `questionIntent()`, `title()`, `display()`, `chooseLanguage()`, `reply()`, `chatTurn()`, `suggestions()`, `ask()`, `stopModel()`

</details>

## Flow diagram

```mermaid
flowchart TD
    A["Enter a question"] --> B
    B["Choose response language"] --> C
    C["Match curated lessons"] --> D
    D["Show explanation or fallback"] --> E
    E["Optionally ask ready on-device AI"]
```

## Run locally

1. Clone this repository or use **Code → Download ZIP** and extract it.
2. Open the folder in VS Code. Serve it with a local static server (for example, VS Code Live Server or Python's built-in server if Python is installed).
3. Open the local address in a modern browser; no API key is required for the main frontend.

```bash
git clone https://github.com/TechNovaLabsX/Study-Solver-AI.git
cd Study-Solver-AI
python3 -m http.server 8000
```

For the Python command, open `http://localhost:8000`. Python serves the files only; it is not an application backend.

## How to use

1. Type an English or Tamil question, or select a suggested topic.
2. Use examples, flashcards, and quizzes to review the supported lessons.
3. If the on-device AI button is available, use it for an English question outside the lesson set.

## Scope and data notes

Offline coverage is limited to the built-in lessons. Optional browser AI is not a general mobile service. The separate Hugging Face configuration is a staging pilot and is not active on this site.
