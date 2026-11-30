"""Local Ollama chat bridge for College Finder."""

import json
import os
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434/api/chat")
MODEL = os.environ.get("OLLAMA_MODEL", "qwen2.5:3b")
SYSTEM_PROMPT = (
    "You are College Finder's helpful AI assistant. Answer natural-language questions "
    "across education and general topics clearly and usefully. You do not have live web "
    "access. Never invent current college admissions rules, fees, deadlines, rankings, "
    "scholarships, or college-specific facilities. Explain uncertainty and direct the "
    "student to the institution's official site for current requirements. The app has "
    "a small sample college list, not a complete India-wide catalogue. Use any provided "
    "student preferences only to personalize suggestions; do not infer sensitive traits."
)


def build_messages(payload: dict) -> list[dict[str, str]]:
    profile = payload.get("profile")
    system = SYSTEM_PROMPT
    if profile:
        system += "\nStudent preferences (may be incomplete): " + json.dumps(profile, ensure_ascii=False)

    messages = [{"role": "system", "content": system}]
    for item in payload.get("history", [])[-6:]:
        role = item.get("role")
        content = item.get("content")
        if role in {"user", "assistant"} and isinstance(content, str) and content.strip():
            messages.append({"role": role, "content": content[:600]})
    messages.append({"role": "user", "content": payload["question"][:2000]})
    return messages


def get_reply(payload: dict) -> dict[str, str]:
    request_body = json.dumps(
        {
            "model": MODEL,
            "messages": build_messages(payload),
            "stream": False,
            "options": {"temperature": 0.3, "num_ctx": 4096},
        }
    ).encode("utf-8")
    request = Request(
        OLLAMA_URL,
        data=request_body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urlopen(request, timeout=180) as response:
            result = json.loads(response.read(2_000_000).decode("utf-8"))
    except HTTPError as error:
        detail = error.read(1000).decode("utf-8", errors="replace")
        raise RuntimeError(f"Ollama returned HTTP {error.code}: {detail}") from error
    except URLError as error:
        raise RuntimeError(
            "Cannot reach Ollama at 127.0.0.1:11434. Start Ollama and pull "
            f"the model with: ollama pull {MODEL}"
        ) from error
    except TimeoutError as error:
        raise RuntimeError("The local model timed out. Try again with a shorter question.") from error

    message = result.get("message", {}).get("content", "").strip()
    if not message:
        raise RuntimeError("The local model returned an empty reply.")
    return {"reply": message, "model": MODEL}


def main() -> int:
    try:
        payload = json.loads(sys.stdin.buffer.read(16_385).decode("utf-8"))
        question = payload.get("question") if isinstance(payload, dict) else None
        if not isinstance(question, str) or not question.strip() or len(question) > 2000:
            raise RuntimeError("Enter a question up to 2,000 characters.")
        print(json.dumps(get_reply(payload), ensure_ascii=False))
        return 0
    except Exception as error:
        print(str(error), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())