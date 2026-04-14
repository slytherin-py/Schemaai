# ⬡ SchemaAI

**Describe any business in plain English. Get a production-ready database schema in seconds.**

SchemaAI turns a single sentence into a complete relational database — ER diagram, PostgreSQL CREATE statements, realistic sample data, and an AI architect that explains every design decision. Then iterate live through natural language chat.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.109-009688?logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![Anthropic](https://img.shields.io/badge/Claude-API-D4A017)

---

## What it does

| Feature | Description |
|---|---|
| **Natural Language Input** | Describe any system — hospital, e-commerce, SaaS, supply chain — in plain English |
| **ER Diagram** | Auto-generated entity-relationship diagram with primary keys, foreign keys, and relationship labels rendered as SVG |
| **Production SQL** | PostgreSQL CREATE TABLE statements with REFERENCES constraints, indexes, and proper types |
| **Sample Data** | 3 realistic domain-appropriate rows per table, instantly viewable |
| **Design Decisions** | The AI explains normalization choices, type selection, indexing strategy, and trade-offs |
| **AI Chat Refinement** | Iterate the schema live — "Add a returns table", "Add soft deletes", "Why TEXT not VARCHAR?" |
| **Change Log** | Every chat-driven change is tracked and shown in the Design Notes tab |

---

## Tech stack

**Frontend** — React 18, Vite 5, custom CSS (no UI framework), SVG-based ER renderer

**Backend** — Python 3.11, FastAPI, Pydantic v2 (field validators, typed models), python-dotenv

**AI** — Anthropic Claude API (`claude-opus-4-6`) with structured JSON output and multi-turn conversation context

---

## Quick start

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/schemaai.git
cd schemaai
```

### 2. Set up the backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# Add your ANTHROPIC_API_KEY to .env
```

Get your API key at [console.anthropic.com](https://console.anthropic.com)

```bash
python main.py
# → Running on http://localhost:8000
# → API docs at http://localhost:8000/docs
```

### 3. Set up the frontend

```bash
cd ../frontend
npm install
npm run dev
# → Running on http://localhost:5173
```

### 4. Open the app

Go to [http://localhost:5173](http://localhost:5173), type a business description, and hit **Generate**.

---

## API reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Health check |
| `POST` | `/api/schema/generate` | Generate full schema from natural language |
| `POST` | `/api/schema/chat` | Refine or query schema via natural language chat |

Full interactive docs at `http://localhost:8000/docs` when the backend is running.

### Example request

```bash
curl -X POST http://localhost:8000/api/schema/generate \
  -H "Content-Type: application/json" \
  -d '{"description": "A supply chain with suppliers, warehouses, products, and purchase orders"}'
```

### Example response (abbreviated)

```json
{
  "success": true,
  "schema": {
    "tables": [
      {
        "name": "suppliers",
        "columns": [
          { "name": "id", "type": "INTEGER", "constraints": ["PRIMARY KEY", "AUTOINCREMENT"] },
          { "name": "name", "type": "VARCHAR(255)", "constraints": ["NOT NULL"] },
          { "name": "country", "type": "VARCHAR(100)", "constraints": ["NOT NULL"] }
        ]
      }
    ],
    "relationships": [
      {
        "from_table": "purchase_orders",
        "from_column": "supplier_id",
        "to_table": "suppliers",
        "to_column": "id",
        "label": "MANY_TO_ONE"
      }
    ],
    "sql": "CREATE TABLE suppliers (...);",
    "sample_data": { "suppliers": [{ "id": 1, "name": "Acme Corp", "country": "USA" }] },
    "design_decisions": "Used VARCHAR(255) for name to balance flexibility..."
  }
}
```

---

## Project structure

```
schemaai/
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # Full React app — ER diagram, SQL view, data view, chat
│   │   └── main.jsx       # Entry point
│   ├── index.html
│   ├── package.json
│   └── vite.config.js     # Proxies /api → localhost:8000
│
├── backend/
│   ├── app/
│   │   ├── main.py        # FastAPI app, CORS, route registration
│   │   └── routes/
│   │       └── schema.py  # Generate + chat routes, Pydantic models, Claude API
│   ├── requirements.txt
│   ├── main.py            # Uvicorn entry point
│   └── .env.example
│
├── .gitignore
└── README.md
```

---

## Backend highlights

- **Pydantic v2 field validators** — input sanitization before any API call
- **Structured JSON output** — Claude is prompted to return strict JSON; the backend validates structure before returning to the client
- **Conversation context management** — chat endpoint trims history to last 8 turns for context window efficiency
- **Markdown fence stripping** — regex post-processing handles models that add code fences despite instructions
- **Typed route models** — all request/response shapes are explicit Pydantic models

---

## Notes

- AI response time is typically 4–10 seconds depending on schema complexity
- The ER diagram is rendered as pure SVG — no diagram library dependencies
- Streaming is on the roadmap (currently request/response only)

---

*Built by Mohammed Saleeq · MS Business Analytics, UMass Amherst*
*[linkedin.com/in/mohammed-saleeq-sunil](https://linkedin.com/in/mohammed-saleeq-sunil)*
