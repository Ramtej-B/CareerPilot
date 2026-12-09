from __future__ import annotations

import json
import logging
import re
import time
from typing import Any

from groq import Groq
from pydantic import BaseModel

from config import (
    GROQ_API_KEY,
    GROQ_DEFAULT_REASONING_EFFORT,
    GROQ_FAST_MAX_TOKENS,
    GROQ_FAST_MODEL,
    GROQ_MAX_GENERATION_RETRIES,
    GROQ_REASONING_MAX_TOKENS,
    GROQ_REASONING_MODEL,
)

logger = logging.getLogger(__name__)


class TruncatedGenerationError(RuntimeError):
    """Raised when a model response is truncated (finish_reason='length') or hits token limit."""

    def __init__(self, message: str, partial_text: str = "") -> None:
        super().__init__(message)
        self.partial_text = partial_text


class GroqClient:
    """Thin wrapper around Groq Cloud models for structured JSON and grounded text."""

    def __init__(self, api_key: str = GROQ_API_KEY) -> None:
        if not api_key:
            raise RuntimeError(
                "GROQ_API_KEY is missing. Set it in backend/.env before invoking AI agents."
            )
        self.client = Groq(api_key=api_key, max_retries=0)
        self.reasoning_model = GROQ_REASONING_MODEL
        self.fast_model = GROQ_FAST_MODEL

    def _extract_json(self, raw_text: str) -> dict[str, Any]:
        cleaned = raw_text.strip()
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)

        try:
            parsed = json.loads(cleaned)
            if isinstance(parsed, dict):
                return parsed
            return {"data": parsed}
        except json.JSONDecodeError:
            match = re.search(r"\{[\s\S]*\}", cleaned)
            if match:
                parsed = json.loads(match.group(0))
                if isinstance(parsed, dict):
                    return parsed
            raise ValueError(f"Model response was not valid JSON: {cleaned[:280]}")

    def _create_with_compat(self, kwargs: dict[str, Any]):
        """Execute Groq completion while gracefully stripping unsupported optional params."""
        call_kwargs = dict(kwargs)
        for _ in range(3):
            try:
                return self.client.chat.completions.create(**call_kwargs)
            except Exception as exc:
                err_str = str(exc).lower()
                if "json_schema" in err_str and isinstance(call_kwargs.get("response_format"), dict):
                    logger.warning("Model rejected json_schema; falling back to json_object: %s", exc)
                    call_kwargs["response_format"] = {"type": "json_object"}
                    continue
                if ("reasoning_effort" in err_str or "include_reasoning" in err_str) and (
                    "reasoning_effort" in call_kwargs or "include_reasoning" in call_kwargs
                ):
                    call_kwargs.pop("reasoning_effort", None)
                    call_kwargs.pop("include_reasoning", None)
                    continue
                if "response_format" in call_kwargs and (
                    "response_format" in err_str or "json_object" in err_str
                ):
                    logger.warning("Retrying Groq call without response_format: %s", exc)
                    call_kwargs.pop("response_format", None)
                    continue
                raise
        return self.client.chat.completions.create(**call_kwargs)

    def chat_json(
        self,
        system_prompt: str,
        user_prompt: str,
        use_fast: bool = False,
        temperature: float = 0.2,
        max_tokens: int | None = None,
        max_retries: int = GROQ_MAX_GENERATION_RETRIES,
        reasoning_effort: str = GROQ_DEFAULT_REASONING_EFFORT,
        include_reasoning: bool = False,
        schema_model: type[BaseModel] | None = None,
        raise_on_length: bool = False,
    ) -> tuple[dict[str, Any], str]:
        model = self.fast_model if use_fast else self.reasoning_model
        budget = max_tokens if max_tokens is not None else (
            GROQ_FAST_MAX_TOKENS if use_fast else GROQ_REASONING_MAX_TOKENS
        )
        effort = reasoning_effort if reasoning_effort in {"low", "medium", "high"} else "low"

        if schema_model is not None:
            response_format: dict[str, Any] = {
                "type": "json_schema",
                "json_schema": {
                    "name": schema_model.__name__,
                    "strict": False,
                    "schema": schema_model.model_json_schema(),
                },
            }
        else:
            response_format = {"type": "json_object"}

        kwargs: dict[str, Any] = {
            "model": model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": temperature,
            "max_completion_tokens": budget,
            "reasoning_effort": effort,
            "include_reasoning": include_reasoning,
            "response_format": response_format,
        }

        last_exc: Exception | None = None
        for attempt in range(max_retries + 1):
            active_model = self.fast_model if (attempt > 0 and not use_fast) else model
            kwargs["model"] = active_model
            try:
                response = self._create_with_compat(kwargs)
                choice = response.choices[0]
                finish_reason = getattr(choice, "finish_reason", None) or "stop"
                content = choice.message.content or "{}"

                if finish_reason == "length":
                    msg = f"Model '{active_model}' hit max_completion_tokens ({budget}) with finish_reason='length'."
                    logger.warning(msg)
                    if raise_on_length:
                        raise TruncatedGenerationError(msg, partial_text=content)
                    try:
                        return self._extract_json(content), finish_reason
                    except Exception as parse_exc:
                        raise TruncatedGenerationError(msg, partial_text=content) from parse_exc

                return self._extract_json(content), finish_reason
            except TruncatedGenerationError:
                raise
            except Exception as exc:
                last_exc = exc
                err_str = str(exc)
                if "max completion tokens reached" in err_str.lower():
                    if raise_on_length:
                        raise TruncatedGenerationError(err_str) from exc
                if attempt < max_retries:
                    delay = 0.75 * (2 ** attempt)
                    if "rate_limit_exceeded" in err_str or "429" in err_str:
                        m = re.search(r"try again in ([\d.]+)\s*(ms|s)", err_str, re.I)
                        if m:
                            val = float(m.group(1))
                            delay = (val / 1000.0) if m.group(2).lower() == "ms" else val
                            delay = min(max(delay + 0.5, 1.0), 30.0)
                    logger.warning(
                        "Groq chat_json attempt %d/%d failed (%s); retrying in %.2fs",
                        attempt + 1,
                        max_retries + 1,
                        exc,
                        delay,
                    )
                    time.sleep(delay)
                else:
                    raise last_exc
        raise RuntimeError(f"Groq chat_json failed: {last_exc}")

    def chat_text(
        self,
        system_prompt: str,
        messages: list[dict[str, str]],
        use_fast: bool = False,
        temperature: float = 0.3,
        max_tokens: int = 2048,
    ) -> tuple[str, str]:
        model = self.fast_model if use_fast else self.reasoning_model
        response = self._create_with_compat(
            {
                "model": model,
                "messages": [{"role": "system", "content": system_prompt}, *messages],
                "temperature": temperature,
                "max_completion_tokens": max_tokens,
                "reasoning_effort": GROQ_DEFAULT_REASONING_EFFORT,
                "include_reasoning": False,
            }
        )
        choice = response.choices[0]
        finish_reason = getattr(choice, "finish_reason", None) or "stop"
        return (choice.message.content or "").strip(), finish_reason
