"""
Lightweight, Render-512MB-safe Google Gemini Multimodal REST Client.
Uses direct HTTPS calls to Google's Generative Language API with strict per-model
timeouts, automatic skipping of retired models, and clean cascade fallback across
verified live Flash-Lite / Flash models.
"""
import base64
import io
import os
from typing import Any, Dict, List, Optional
import requests
from PIL import Image
from app.core.config import settings

RETIRED_MODELS = {
    "gemini-1.5-flash",
    "gemini-1.5-flash-latest",
    "gemini-1.5-pro",
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
}

DEFAULT_LIVE_MODELS = [
    "gemini-flash-lite-latest",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-3-flash-preview",
    "gemini-flash-latest",
]


def get_candidate_models(preferred: Optional[str] = None) -> List[str]:
    configured = (preferred or settings.GEMINI_MODEL or "").strip()
    ordered: List[str] = []
    if configured and configured not in RETIRED_MODELS:
        ordered.append(configured)
    ordered.extend(DEFAULT_LIVE_MODELS)
    seen = set()
    return [m for m in ordered if not (m in seen or seen.add(m))]


def _encode_image_part(image_path: str) -> Optional[Dict[str, Any]]:
    if not image_path or not os.path.exists(image_path):
        return None
    try:
        with Image.open(image_path) as img:
            rgb = img.convert("RGB")
            rgb.thumbnail((1024, 1024))
            buf = io.BytesIO()
            rgb.save(buf, format="JPEG", quality=82, optimize=True)
            rgb.close()
            raw = buf.getvalue()
            buf.close()
        return {
            "inlineData": {
                "mimeType": "image/jpeg",
                "data": base64.b64encode(raw).decode("ascii"),
            }
        }
    except Exception as err:
        print(f"[Gemini Image Encode Warning]: {err}")
        return None


def generate_gemini_content(
    prompt: str,
    image_paths: Optional[List[str]] = None,
    api_key: Optional[str] = None,
    json_mode: bool = False,
    temperature: float = 0.6,
    max_output_tokens: int = 1024,
    timeout_sec: int = 14,
) -> Optional[str]:
    """
    Calls Google Gemini REST generateContent endpoint across verified live Flash models.
    Returns stripped response text, or None if no key or all candidates failed.
    """
    key = (api_key or settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")).strip()
    if not key:
        return None

    parts: List[Dict[str, Any]] = [{"text": prompt}]
    if image_paths:
        for p in image_paths[:3]:
            img_part = _encode_image_part(p)
            if img_part:
                parts.append(img_part)

    generation_config: Dict[str, Any] = {
        "temperature": temperature,
        "maxOutputTokens": max_output_tokens,
    }
    if json_mode:
        generation_config["responseMimeType"] = "application/json"

    payload: Dict[str, Any] = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": generation_config,
    }

    candidates = get_candidate_models()
    for model_name in candidates:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={key}"
        try:
            resp = requests.post(url, json=payload, timeout=timeout_sec)
            if resp.status_code == 200:
                data = resp.json()
                cands = data.get("candidates") or []
                if cands:
                    resp_parts = cands[0].get("content", {}).get("parts") or []
                    text_chunks = [p.get("text", "") for p in resp_parts if isinstance(p, dict) and p.get("text")]
                    text = "\n".join(text_chunks).strip()
                    if text:
                        return text
                print(f"[Gemini '{model_name}' Notice]: Empty candidate payload")
            else:
                try:
                    err_msg = resp.json().get("error", {}).get("message", resp.text[:160])
                except Exception:
                    err_msg = resp.text[:160]
                print(f"[Gemini '{model_name}' HTTP {resp.status_code}]: {err_msg}")
        except Exception as err:
            print(f"[Gemini '{model_name}' Request Notice]: {err}")

    return None
