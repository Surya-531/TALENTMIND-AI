"""
OpenRouter API client – wraps httpx for all LLM calls.
"""
import json
import asyncio
from typing import Any, Dict, Optional
from config import settings


class OpenRouterClient:
    def __init__(self):
        self.base_url = settings.OPENROUTER_BASE_URL
        self.api_key = settings.OPENROUTER_API_KEY
        self.model = settings.OPENROUTER_MODEL
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "TalentMind AI",
        }

    async def chat(
        self,
        prompt: str,
        system: str = "",
        temperature: float = 0.2,
        max_tokens: int = 2048,
    ) -> str:
        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})

        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }

        # Lazy-import httpx so the module can be imported even when httpx
        # isn't installed. Use a small retry loop instead of tenacity.
        try:
            import httpx
        except Exception:
            raise RuntimeError("httpx is required to call the LLM; please install it.")

        for attempt in range(3):
            try:
                async with httpx.AsyncClient(timeout=60) as client:
                    response = await client.post(
                        f"{self.base_url}/chat/completions",
                        headers=self.headers,
                        json=payload,
                    )
                    response.raise_for_status()
                    data = response.json()
                    return data["choices"][0]["message"]["content"]
            except Exception as exc:
                if attempt == 2:
                    raise
                await asyncio.sleep(2 ** attempt)

    async def chat_json(
        self,
        prompt: str,
        system: str = "",
        temperature: float = 0.1,
    ) -> Dict[str, Any]:
        """Chat and parse JSON response."""
        raw = await self.chat(
            prompt=prompt,
            system=system + "\nRespond ONLY with valid JSON. No markdown, no explanation.",
            temperature=temperature,
        )
        # Strip possible markdown fences
        raw = raw.strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        raw = raw.strip()
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            # Try to extract JSON from the response
            import re
            match = re.search(r'\{.*\}', raw, re.DOTALL)
            if match:
                return json.loads(match.group())
            raise ValueError(f"Could not parse JSON from LLM response: {raw[:200]}")


llm_client = OpenRouterClient()
