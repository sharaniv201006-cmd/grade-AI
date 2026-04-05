# EvalAI — Exam Answer Evaluator
### Project EL-38

A browser-based exam grading assistant that compares each student answer to a **golden reference**. It outputs a **numeric score**, **embedding-style similarity**, and **qualitative feedback** — with **no API keys** and no calls to cloud LLM providers.

---

## Folder structure

```
evalai/
├── index.html
├── css/style.css
├── js/
│   ├── stars.js
│   ├── localEngine.js   ← TF–IDF similarity, metrics, rubric augmentation, scoring
│   ├── referenceBank.js ← localStorage reference retrieval
│   ├── students.js
│   ├── evaluate.js
│   ├── render.js
│   └── main.js
└── README.md
```

---

## How to run

Open `index.html` in a modern browser, or serve the folder locally:

```bash
npx serve evalai
# or
python -m http.server 8080
```

Then open the URL shown (e.g. `http://localhost:3000`).

---

## EL-38 key concepts (implemented)

| Concept | What the app does |
|--------|-------------------|
| **Embedding similarity** | Reference and student texts are represented as **TF–IDF** vectors; **cosine similarity** is shown as 0–100%. |
| **Evaluation metrics** | Scores combine **cosine similarity**, **keyword coverage** (important terms from the reference), and **length balance**, with **Strict / Lenient** shaping. |
| **Prompt augmentation** | The reference is split into sentences to build an **augmented rubric** that drives alignment, feedback lists, and tips. |
| **Reference retrieval** | Save **question ↔ golden answer** pairs in **localStorage** and reload them from the dashboard dropdown. |

---

## Features

- Multi-student batch evaluation  
- Strict / Lenient grading mode  
- Score ring, similarity bar, keyword match/miss  
- Expandable analysis with metric breakdown and augmented rubric  
- Export `.txt` report per student  

---

## Tech stack

- HTML5, CSS3, vanilla JavaScript (no build step)  
- **Local algorithms only** — no Anthropic/OpenAI or other key-based APIs  
- Google Fonts (Syne + DM Sans)  
