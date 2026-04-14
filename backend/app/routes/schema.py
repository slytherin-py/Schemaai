import json
import re
import os
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, field_validator
from anthropic import Anthropic
from typing import Any

router = APIRouter()
client = Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))

# ─────────────────────────────────────────────
# Request / Response Models
# ─────────────────────────────────────────────

class GenerateRequest(BaseModel):
    description: str

    @field_validator("description")
    @classmethod
    def description_must_not_be_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Description cannot be empty")
        if len(v.strip()) < 10:
            raise ValueError("Please provide a more detailed description")
        return v.strip()


class ChatRequest(BaseModel):
    message: str
    current_schema: dict[str, Any]
    history: list[dict[str, str]] = []

    @field_validator("message")
    @classmethod
    def message_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Message cannot be empty")
        return v.strip()


# ─────────────────────────────────────────────
# System Prompts
# ─────────────────────────────────────────────

GENERATE_SYSTEM_PROMPT = """You are a world-class database architect. Given a plain English description of any business or system, you design an optimal, normalized relational database schema.

Respond ONLY with valid JSON — no markdown fences, no preamble, no explanation outside the JSON.

Your response must strictly follow this structure:
{
  "tables": [
    {
      "name": "snake_case_table_name",
      "columns": [
        {
          "name": "column_name",
          "type": "SQL_TYPE",
          "constraints": ["PRIMARY KEY", "NOT NULL", "UNIQUE", "AUTOINCREMENT"]
        }
      ]
    }
  ],
  "relationships": [
    {
      "from_table": "child_table",
      "from_column": "foreign_key_col",
      "to_table": "parent_table",
      "to_column": "id",
      "label": "MANY_TO_ONE"
    }
  ],
  "sql": "Full PostgreSQL CREATE TABLE statements separated by semicolons and newlines",
  "sample_data": {
    "table_name": [
      { "column": "value" }
    ]
  },
  "design_decisions": "Bullet-pointed explanation of your design choices"
}

Architecture rules:
- Every table MUST have an id INTEGER PRIMARY KEY AUTOINCREMENT column
- Use precise SQL types: INTEGER, VARCHAR(n), TEXT, DECIMAL(10,2), BOOLEAN, TIMESTAMP, DATE
- Include all foreign key columns explicitly in the table definition
- Normalise to 3NF — avoid redundancy, use junction tables for many-to-many
- Add indexes on all foreign keys and high-cardinality lookup columns
- Generate exactly 3 realistic, domain-appropriate sample rows per table
- SQL must be production-ready PostgreSQL with REFERENCES constraints
- design_decisions must name specific trade-offs (e.g. why TEXT vs VARCHAR, why a junction table)
- label in relationships must be one of: ONE_TO_ONE, ONE_TO_MANY, MANY_TO_ONE, MANY_TO_MANY"""


CHAT_SYSTEM_PROMPT = """You are a world-class database architect helping a user iteratively refine their schema.

You receive the user's current schema and a natural-language instruction. Either update the schema or answer a question.

If updating, respond ONLY with:
{
  "action": "update",
  "tables": [...],
  "relationships": [...],
  "sql": "...",
  "sample_data": {...},
  "design_decisions": "...",
  "change_summary": "One sentence describing exactly what changed and why"
}

If answering a question, respond ONLY with:
{
  "action": "explain",
  "explanation": "Clear, specific answer",
  "change_summary": "No schema changes"
}

No markdown, no preamble. Valid JSON only."""


# ─────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────

def strip_fences(text: str) -> str:
    """Remove markdown code fences if the model adds them despite instructions."""
    text = re.sub(r"^```(?:json)?\s*", "", text.strip())
    text = re.sub(r"\s*```$", "", text)
    return text.strip()


def validate_schema_structure(schema: dict) -> None:
    """Raise ValueError if the schema is missing required keys."""
    required = {"tables", "relationships", "sql", "sample_data", "design_decisions"}
    missing = required - set(schema.keys())
    if missing:
        raise ValueError(f"AI response missing keys: {missing}")
    if not isinstance(schema["tables"], list) or len(schema["tables"]) == 0:
        raise ValueError("Schema must contain at least one table")


# ─────────────────────────────────────────────
# Routes
# ─────────────────────────────────────────────

@router.post("/generate")
async def generate_schema(request: GenerateRequest):
    """Generate a full relational DB schema from a natural language description."""
    try:
        response = client.messages.create(
            model="claude-opus-4-6",
            max_tokens=4096,
            system=GENERATE_SYSTEM_PROMPT,
            messages=[{
                "role": "user",
                "content": f"Design a production-ready database schema for: {request.description}"
            }]
        )

        raw = strip_fences(response.content[0].text)

        try:
            schema = json.loads(raw)
        except json.JSONDecodeError as e:
            raise HTTPException(status_code=500, detail=f"AI returned invalid JSON: {e}")

        try:
            validate_schema_structure(schema)
        except ValueError as e:
            raise HTTPException(status_code=500, detail=str(e))

        return {"success": True, "schema": schema}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/chat")
async def chat_schema(request: ChatRequest):
    """Refine or query an existing schema through natural language chat."""
    try:
        # Build message history (last 8 turns max for context window hygiene)
        history = request.history[-8:]
        messages = [{"role": h["role"], "content": h["content"]} for h in history]

        user_content = (
            f"Current schema:\n{json.dumps(request.current_schema, indent=2)}\n\n"
            f"User request: {request.message}"
        )
        messages.append({"role": "user", "content": user_content})

        response = client.messages.create(
            model="claude-opus-4-6",
            max_tokens=4096,
            system=CHAT_SYSTEM_PROMPT,
            messages=messages
        )

        raw = strip_fences(response.content[0].text)

        try:
            result = json.loads(raw)
        except json.JSONDecodeError as e:
            raise HTTPException(status_code=500, detail=f"AI returned invalid JSON: {e}")

        if "action" not in result:
            raise HTTPException(status_code=500, detail="AI response missing 'action' field")

        return {"success": True, "result": result}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
