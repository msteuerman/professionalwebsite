"""Model backends.

Two ways to call Claude, chosen automatically:
  1. Anthropic Python SDK, when ANTHROPIC_API_KEY is set (and the `anthropic` package is installed).
  2. `claude -p` (Claude Code headless mode) otherwise.

Both ask for JSON that matches a schema, and both return the same thing:
    LLMResult(raw_text, data, error, backend, cost_usd)
`data` is the parsed JSON object, or None if the model's output couldn't be parsed.
Nothing here raises on bad model output; problems come back in `error`.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import tempfile
from dataclasses import dataclass

DEFAULT_MODEL = "claude-opus-5-5"


@dataclass
class LLMResult:
    raw_text: str
    data: dict | None
    error: str | None
    backend: str
    cost_usd: float | None = None


def extract_json(text: str | None) -> dict | None:
    """Best-effort: pull one JSON object out of model text. Returns None if impossible."""
    if not text or not isinstance(text, str):
        return None
    candidates = [text.strip()]
    fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    if fenced:
        candidates.append(fenced.group(1))
    first, last = text.find("{"), text.rfind("}")
    if first != -1 and last > first:
        candidates.append(text[first : last + 1])
    for c in candidates:
        try:
            obj = json.loads(c)
        except (json.JSONDecodeError, ValueError):
            continue
        if isinstance(obj, dict):
            return obj
    return None


class SDKBackend:
    name = "anthropic-sdk"

    def __init__(self, model: str = DEFAULT_MODEL):
        import anthropic  # imported lazily so the CLI path works without the package

        self._anthropic = anthropic
        self.client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY
        self.model = model

    def complete(self, system: str, user: str, schema: dict) -> LLMResult:
        a = self._anthropic
        try:
            resp = self.client.beta.messages.create(
                model=self.model,
                max_tokens=16000,
                betas=["server-side-fallback-2026-07-01"],
                fallbacks="default",  # if the model declines, the API retries on a fallback model
                system=system,
                messages=[{"role": "user", "content": user}],
                output_config={
                    "effort": "medium",
                    "format": {"type": "json_schema", "schema": schema},
                },
            )
        except a.RateLimitError as e:
            return LLMResult("", None, f"rate limited: {e}", self.name)
        except a.APIStatusError as e:
            return LLMResult("", None, f"API error {e.status_code}: {e.message}", self.name)
        except a.APIConnectionError as e:
            return LLMResult("", None, f"connection error: {e}", self.name)

        text = "".join(getattr(b, "text", "") for b in resp.content if b.type == "text")
        if resp.stop_reason == "refusal":
            return LLMResult(text, None, "model refused the request", self.name)
        if resp.stop_reason == "max_tokens":
            return LLMResult(text, extract_json(text), "output truncated (max_tokens)", self.name)
        data = extract_json(text)
        return LLMResult(text, data, None if data else "response was not valid JSON", self.name)


class ClaudeCLIBackend:
    name = "claude-cli"

    def __init__(self, model: str = DEFAULT_MODEL, timeout_s: int = 300):
        exe = shutil.which("claude")
        if not exe:
            raise RuntimeError(
                "ANTHROPIC_API_KEY is not set and the `claude` CLI was not found on PATH."
            )
        self.exe = exe
        self.model = model
        self.timeout_s = timeout_s
        # Run from an empty folder with only project settings, so no CLAUDE.md, user hooks,
        # or MCP servers leak into the comparison. Both rule sets see identical conditions.
        self.workdir = tempfile.mkdtemp(prefix="bus3221_cli_")

    def complete(self, system: str, user: str, schema: dict) -> LLMResult:
        cmd = [
            self.exe, "-p",
            "--model", self.model,
            "--system-prompt", system,
            "--tools", "",
            "--strict-mcp-config",
            "--setting-sources", "project",
            "--no-session-persistence",
            "--output-format", "json",
            "--json-schema", json.dumps(schema),
        ]
        try:
            proc = subprocess.run(
                cmd, input=user, capture_output=True, text=True, encoding="utf-8",
                errors="replace", timeout=self.timeout_s, cwd=self.workdir,
            )
        except subprocess.TimeoutExpired:
            return LLMResult("", None, f"claude -p timed out after {self.timeout_s}s", self.name)
        except OSError as e:
            return LLMResult("", None, f"could not start claude: {e}", self.name)

        envelope = extract_json(proc.stdout)
        if envelope is None:
            msg = (proc.stderr or proc.stdout or "").strip()[:300]
            return LLMResult(proc.stdout, None, f"claude -p exit {proc.returncode}: {msg}", self.name)

        cost = envelope.get("total_cost_usd")
        result_text = envelope.get("result") if isinstance(envelope.get("result"), str) else ""
        if envelope.get("is_error"):
            return LLMResult(result_text, None, f"claude -p error: {result_text[:300]}", self.name, cost)

        data = envelope.get("structured_output")
        if not isinstance(data, dict):
            data = extract_json(result_text)
        return LLMResult(result_text, data, None if data else "response was not valid JSON",
                         self.name, cost)


def make_backend(model: str = DEFAULT_MODEL):
    """SDK if ANTHROPIC_API_KEY is set, else claude -p."""
    if os.environ.get("ANTHROPIC_API_KEY"):
        try:
            return SDKBackend(model)
        except ImportError:
            print("! ANTHROPIC_API_KEY is set but the `anthropic` package isn't installed "
                  "(pip install anthropic). Falling back to `claude -p`.")
    return ClaudeCLIBackend(model)
