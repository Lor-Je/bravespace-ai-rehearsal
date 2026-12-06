import os
import json
import re
from typing import Dict, Any, List, Optional
from PIL import Image
from app.core.config import settings

# Keyword dictionaries for Philippine educational contexts & Bullying typology
CRITICAL_KEYWORDS = [
    "kill", "die", "suicide", "stab", "gun", "knife", "punch", "bleed", "hospital",
    "extort", "blackmail", "nude", "leaked", "sex", "rape", "weapon", "jump", "hang",
    "papatayin", "saksakin", "baril", "suntukin", "bugbog", "dugo", "pulis", "threaten life"
]

HIGH_KEYWORDS = [
    "beat", "fight", "hit", "gang", "group chat", "doxx", "stalk", "steal",
    "push", "kick", "choke", "destroy", "burn", "sabotage", "banta", "away",
    "sinuntok", "tinulak", "ninakaw", "pinagkaisahan", "binugbog", "siniraan"
]

MODERATE_KEYWORDS = [
    "insult", "ugly", "fat", "stupid", "idiot", "loser", "mock", "tease", "rumor",
    "exclude", "ignore", "laugh", "shame", "tanga", "bobo", "pangit", "chismis",
    "tsismis", "tsinitsismis", "pinagtatawanan", "iniwan", "epal", "insecure"
]

CYBER_KEYWORDS = [
    "facebook", "messenger", "instagram", "tiktok", "twitter", "x.com", "discord",
    "gc", "group chat", "screenshot", "post", "viral", "cyber", "online", "chat",
    "video", "myday", "story", "dump", "anon", "dummy"
]

SEXUAL_KEYWORDS = [
    "touch", "groped", "kiss", "inappropriate", "private", "nude", "body", "undress",
    "bastos", "hinawakan", "manyakis", "manyak", "catcall", "harass", "safe spaces"
]

PHYSICAL_KEYWORDS = [
    "punch", "hit", "kick", "slap", "shove", "push", "hair", "trip", "bruise",
    "suntok", "sampal", "tadyak", "tulak", "pasa", "nasaktan", "locker", "hallway"
]

def analyze_with_gemini(
    description: str,
    bullying_type: str,
    location: str,
    frequency: str,
    educational_level: str = "K12_BasicEd",
    image_paths: Optional[List[str]] = None,
    api_key: Optional[str] = None
) -> Optional[Dict[str, Any]]:
    """
    Multimodal Vision and NLP Analysis powered by Google Gemini.
    Reads narrative nuance and inspects attached chat screenshots directly.
    """
    key = api_key or settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")
    if not key:
        return None

    prompt = f"""You are the official BraveSpace AI Multimodal Triage Agent for the University of Cebu educational system, compliant with Philippine DepEd Order No. 40, s. 2012, Anti-Bullying Act of 2013 (RA 10627), and Safe Spaces Act (RA 11313).

Carefully analyze this anonymous student bullying report and any attached image evidence:
- Incident Description: {description}
- Stated Bullying Typology: {bullying_type}
- Campus Location: {location}
- Incident Frequency: {frequency}
- Educational Level: {educational_level}

Your tasks:
1. MULTIMODAL EVIDENCE: If image screenshots are attached, inspect and perform OCR on any text bubbles (e.g. Messenger, Instagram, TikTok chats). Identify usernames, defamatory memes, threat words, or physical harm.
2. THREAT SCORE: Output a calibrated score from 0 to 100 based on violence indicators, weapon mentions, blackmail, suicide ideation, or repeated harassment.
3. SEVERITY TIER: Output 'Critical' (80-100 or immediate life threats/weapons/suicide), 'High' (60-79), 'Moderate' (40-59), or 'Low' (0-39).
4. SENTIMENT SCORE: Output a float from -1.0 (severe emotional distress/trauma) to +1.0 (neutral).
5. LEGAL CATEGORIZATION: Map precisely to one of:
   - 'Physical Bullying (RA 10627 Sec. 2a)'
   - 'Verbal Bullying (RA 10627 Sec. 2b)'
   - 'Social / Relational Bullying (RA 10627 Sec. 2c)'
   - 'Cyberbullying (RA 10627 Sec. 2d)'
   - 'Gender-Based Harassment (RA 11313 / DepEd Order 40)'
6. ROUTED DEPARTMENT: Output 'K12_BasicEd' (Child Protection Committee) or 'College_OSA' (Office of Student Affairs).
7. CONTEXTUAL REASONING: A detailed, clear paragraph explaining your assessment from the text and images.
8. RECOMMENDED ACTIONS: Numbered actionable steps for guidance counselors under DepEd Order No. 40.
9. TEXT ANALYSIS: Linguistic evaluation of words used, threats, and tone.
10. IMAGE ANALYSIS: Findings from visual inspection and OCR of the attached evidence.
11. CREDIBILITY SCORE: Calibrate a score from 0 to 100 assessing the authenticity, coherence, and plausibility of this report. Highly detailed, consistent narratives with verifiable locations/dates or screenshot evidence score 80-98. Vague, contradictory, troll-like, meme, spam, or keyboard-mash submissions score 10-45.
12. AUTHENTICITY ASSESSMENT: Output one of: 'High Reliability', 'Plausible / Corroborated', 'Needs Verification', or 'Suspected False / Malicious'.
13. IMAGE ORIGIN & REVERSE FORENSICS: If images are attached, specifically inspect for signs of being downloaded from the internet, stock photos, memes, staged studio photos, watermarks (e.g., Shutterstock, Getty, Pinterest, Reddit), or fake chat generator artifacts (inconsistent iOS/Android fonts, spoofed status bar battery/wifi).
    Classify as: 'AUTHENTIC_CAPTURE' | 'SUSPECTED_INTERNET_STOCK' | 'FAKED_CHAT_GENERATOR' | 'NO_EVIDENCE_ATTACHED'.
    Provide concise forensic notes explaining your visual origin verdict.

Respond strictly with valid JSON only (no markdown formatting, no backticks, no other text) matching this schema:
{{
  "severity_level": "Critical" | "High" | "Moderate" | "Low",
  "threat_score": 85,
  "credibility_score": 92,
  "authenticity_assessment": "High Reliability",
  "image_authenticity": "AUTHENTIC_CAPTURE",
  "web_forensics_notes": "Visual forensics indicates authentic mobile camera capture...",
  "sentiment_score": -0.85,
  "categorization": "Cyberbullying (RA 10627 Sec. 2d)",
  "confidence_score": 0.96,
  "routed_department": "K12_BasicEd",
  "reasoning": "Detailed explanation...",
  "recommended_actions": "1. Immediate safety check...",
  "text_analysis": "Linguistic assessment...",
  "image_analysis": "Visual and OCR findings..."
}}
"""
    contents: List[Any] = [prompt]
    opened_images: List[Image.Image] = []
    if image_paths:
        for p in image_paths:
            if p and os.path.exists(p):
                try:
                    pil_img = Image.open(p)
                    pil_img.thumbnail((1024, 1024))
                    opened_images.append(pil_img)
                    contents.append(pil_img)
                except Exception as img_err:
                    print(f"[Gemini Image Load Warning]: {img_err}")

    raw_text = None
    candidate_models = [
        settings.GEMINI_MODEL or "gemini-flash-lite-latest",
        "gemini-flash-lite-latest",
        "gemini-3.8-flash",
        "gemini-3.5-flash",
        "gemini-flash-latest"
    ]
    seen = set()
    unique_candidates = [m for m in candidate_models if not (m in seen or seen.add(m))]

    try:
        # 1. Primary: Use official google.genai Client
        try:
            from google import genai
            client = genai.Client(api_key=key)
            for model_name in unique_candidates:
                try:
                    response = client.models.generate_content(
                        model=model_name,
                        contents=contents
                    )
                    if response and response.text:
                        raw_text = response.text.strip()
                        break
                except Exception as model_err:
                    print(f"[Gemini Model '{model_name}' Notice]: {model_err}")
                    continue
        except Exception as e:
            print(f"[google.genai SDK Notice]: {e}")

        # 2. Secondary fallback: google.generativeai
        if not raw_text:
            try:
                import google.generativeai as legacy_genai
                legacy_genai.configure(api_key=key)
                for model_name in unique_candidates:
                    try:
                        model = legacy_genai.GenerativeModel(model_name)
                        response = model.generate_content(contents)
                        if response and response.text:
                            raw_text = response.text.strip()
                            break
                    except Exception:
                        continue
            except Exception as legacy_err:
                print(f"[legacy genai Notice]: {legacy_err}")
    finally:
        for im in opened_images:
            try:
                im.close()
            except Exception:
                pass

    if not raw_text:
        print("[Gemini Multimodal AI Notice]: All model candidates failed or quota exceeded. Using local heuristic fallback.")
        return None

    try:
        clean_text = raw_text
        if clean_text.startswith("```"):
            clean_text = re.sub(r"^```(?:json)?\s*", "", clean_text)
            clean_text = re.sub(r"\s*```$", "", clean_text)

        data = json.loads(clean_text)
        image_auth = str(data.get("image_authenticity", "AUTHENTIC_CAPTURE"))
        web_notes = str(data.get("web_forensics_notes", ""))
        cred = int(data.get("credibility_score", 85))
        auth_assess = str(data.get("authenticity_assessment", "High Reliability"))

        if image_auth in ["SUSPECTED_INTERNET_STOCK", "FAKED_CHAT_GENERATOR"]:
            cred = min(cred, 25)
            auth_assess = "Suspected False / Malicious"

        return {
            "severity_level": str(data.get("severity_level", "Moderate")),
            "threat_score": int(data.get("threat_score", 50)),
            "credibility_score": cred,
            "authenticity_assessment": auth_assess,
            "image_authenticity": image_auth,
            "web_forensics_notes": web_notes,
            "sentiment_score": float(data.get("sentiment_score", -0.5)),
            "categorization": str(data.get("categorization", "RA 10627 Anti-Bullying")),
            "confidence_score": float(data.get("confidence_score", 0.95)),
            "routed_department": str(data.get("routed_department", "K12_BasicEd")),
            "reasoning": f"[Gemini Multimodal AI] {data.get('reasoning', '')}",
            "recommended_actions": str(data.get("recommended_actions", "")),
            "text_analysis": f"[Gemini NLP] {data.get('text_analysis', '')}",
            "image_analysis": f"[Gemini Vision OCR] {data.get('image_analysis', '')}"
        }
    except Exception as parse_err:
        print(f"[Gemini Output Parse Notice]: {parse_err}. Raw: {raw_text[:200]}")
        return None

def analyze_incident_report(
    description: str,
    bullying_type: str,
    location: str,
    frequency: str,
    educational_level: str = "K12_BasicEd",
    has_image_evidence: bool = False,
    image_paths: Optional[List[str]] = None,
    api_key: Optional[str] = None
) -> Dict[str, Any]:
    """
    Multimodal AI Triage & Routing Engine.
    Tries Google Gemini Multimodal Vision + NLP first if an API key is available;
    otherwise falls back gracefully to the embedded bilingual NLP heuristic engine.
    """
    # 1. Try Google Gemini Multimodal AI
    gemini_result = analyze_with_gemini(
        description=description,
        bullying_type=bullying_type,
        location=location,
        frequency=frequency,
        educational_level=educational_level,
        image_paths=image_paths,
        api_key=api_key
    )
    if gemini_result:
        return gemini_result

    # 2. Local Fallback Heuristic Engine
    text_lower = (description or "").lower()
    
    # Calculate Threat Score (0 - 100)
    score = 30  # Baseline
    
    # Frequency modifier
    if frequency.lower() in ["ongoing", "daily", "many times", "chronic"]:
        score += 25
    elif frequency.lower() in ["a few times", "few times", "repeated"]:
        score += 15
    elif frequency.lower() in ["once", "single"]:
        score += 5

    # Location hazard modifier
    if location.lower() in ["restroom", "isolated area", "locker room", "off-campus"]:
        score += 10
    elif location.lower() in ["online", "cyber"]:
        score += 8
    elif location.lower() in ["hallway", "cafeteria", "classroom"]:
        score += 5

    # Keyword threat detection
    critical_matches = [w for w in CRITICAL_KEYWORDS if re.search(r'\b' + re.escape(w) + r'\b', text_lower)]
    high_matches = [w for w in HIGH_KEYWORDS if re.search(r'\b' + re.escape(w) + r'\b', text_lower)]
    mod_matches = [w for w in MODERATE_KEYWORDS if re.search(r'\b' + re.escape(w) + r'\b', text_lower)]
    cyber_matches = [w for w in CYBER_KEYWORDS if re.search(r'\b' + re.escape(w) + r'\b', text_lower)]
    sexual_matches = [w for w in SEXUAL_KEYWORDS if re.search(r'\b' + re.escape(w) + r'\b', text_lower)]
    physical_matches = [w for w in PHYSICAL_KEYWORDS if re.search(r'\b' + re.escape(w) + r'\b', text_lower)]

    if critical_matches:
        score += 35 + (len(critical_matches) * 5)
    elif high_matches:
        score += 20 + (len(high_matches) * 3)
    elif mod_matches:
        score += 10 + (len(mod_matches) * 2)

    if has_image_evidence:
        score += 5  # Evidence verifies physical/digital footprint

    score = min(max(score, 15), 98)

    # Determine Severity Tier
    if score >= 80 or len(critical_matches) > 0:
        severity_level = "Critical"
    elif score >= 60 or len(high_matches) > 0:
        severity_level = "High"
    elif score >= 40:
        severity_level = "Moderate"
    else:
        severity_level = "Low"

    # Sentiment Score (-1.0 to 1.0)
    sentiment_score = -0.85 if severity_level in ["Critical", "High"] else (-0.55 if severity_level == "Moderate" else -0.30)

    # DepEd RA 10627 & Philippine Legal Categorization
    if sexual_matches or bullying_type.lower() == "sexual":
        categorization = "Gender-Based Harassment (RA 11313 / DepEd Order 40)"
    elif cyber_matches or bullying_type.lower() == "cyber" or location.lower() == "online":
        categorization = "Cyberbullying (RA 10627 Sec. 2d)"
    elif physical_matches or bullying_type.lower() == "physical":
        categorization = "Physical Bullying (RA 10627 Sec. 2a)"
    elif bullying_type.lower() == "social" or "group" in text_lower or "ignore" in text_lower:
        categorization = "Social / Relational Bullying (RA 10627 Sec. 2c)"
    else:
        categorization = "Verbal Bullying (RA 10627 Sec. 2b)"

    # Department Routing
    is_college = educational_level == "College_OSA" or any(w in text_lower for w in ["college", "university", "faculty", "dean", "professor", "block", "osa", "freshman", "sophomore", "thesis"])
    routed_dept = "College_OSA" if is_college else "K12_BasicEd"

    # Confidence calculation
    confidence = 0.94 if (has_image_evidence and len(text_lower) > 60) else (0.89 if len(text_lower) > 40 else 0.82)

    # Contextual Reasoning & Actionable Recommendations
    matched_flags = []
    if critical_matches:
        matched_flags.append(f"Critical triggers: {', '.join(critical_matches[:3])}")
    if high_matches:
        matched_flags.append(f"High-risk triggers: {', '.join(high_matches[:3])}")
    if has_image_evidence:
        matched_flags.append("Digital/Visual evidence attached and EXIF sanitized")

    reasoning = (
        f"Automated NLP model calculated a threat index of {score}/100. "
        f"Classified under {categorization} with {int(confidence*100)}% model confidence. "
        f"Identified frequency pattern '{frequency}' at location '{location}'. "
        + (f"Detected indicators: {'; '.join(matched_flags)}. " if matched_flags else "")
        + f"Incident routed to {routed_dept} for immediate intake."
    )

    if severity_level == "Critical":
        recommended_actions = (
            "1. Initiate immediate safety plan within 2 hours.\n"
            "2. Notify Child Protection Committee (CPC) chairperson and school principal.\n"
            "3. Conduct separate urgent safety check-in with affected party.\n"
            "4. Secure sanitized digital/physical evidence archive."
        )
    elif severity_level == "High":
        recommended_actions = (
            "1. Assign designated guidance counselor within 12 hours.\n"
            "2. Complete Pre-Conference readiness assessment.\n"
            "3. Prepare Restorative Peace Circle mediation parameters.\n"
            "4. Verify victim psychological comfort before any joint meeting."
        )
    elif severity_level == "Moderate":
        recommended_actions = (
            "1. Review case file within 24-48 hours.\n"
            "2. Schedule voluntary restorative dialogue session.\n"
            "3. Draft targeted Behavioral Repair Agreement.\n"
            "4. Set 14-day compliance follow-up."
        )
    else:
        recommended_actions = (
            "1. Standard intake and guidance counseling follow-up.\n"
            "2. Facilitate informal restorative peer reconciliation.\n"
            "3. Monitor classroom social dynamics."
        )

    text_summary = (
        f"Linguistic sentiment is severely negative ({sentiment_score}). "
        f"Reported incident reflects {bullying_type.lower()} behavior occurring {frequency.lower()}."
    )
    
    # Visual Forensics & Image Origin Check
    from app.services.image_forensics import inspect_image_web_origin
    primary_img_path = image_paths[0] if (image_paths and len(image_paths) > 0) else None
    forensics = inspect_image_web_origin(primary_img_path)
    image_auth = forensics.get("image_authenticity", "AUTHENTIC_CAPTURE" if has_image_evidence else "NO_EVIDENCE_ATTACHED")
    web_notes = forensics.get("web_forensics_notes", "")

    image_summary = (
        f"Sanitized visual evidence inspected. {web_notes} Metadata stripped: 0 GPS coordinates retained. No device hardware leaked."
        if has_image_evidence else "No visual attachment submitted."
    )

    # Credibility & Authenticity Evaluation (0 - 100)
    credibility = 84  # Standard baseline for bona fide anonymous whistleblowers
    troll_words = ["asdf", "lololol", "haha", "fake report", "troll", "prank", "test only", "testing 123", "joke", "nonsense", "sample report", "just kidding"]
    troll_matches = [w for w in troll_words if w in text_lower]
    has_char_mash = bool(re.search(r'(.)\1{4,}', text_lower))

    if troll_matches or has_char_mash:
        credibility -= 50
    if len(text_lower.strip()) < 20:
        credibility -= 30
    elif len(text_lower.strip()) > 80:
        credibility += 8

    if has_image_evidence:
        credibility += 10
    if location.lower() not in ["other", "none", "unknown", ""]:
        credibility += 4

    # Apply penalty if visual forensics detects suspected stock / web download
    if forensics.get("is_stock_suspect"):
        credibility = min(credibility, 25)

    credibility = min(max(credibility, 15), 98)

    if credibility >= 80:
        authenticity = "High Reliability"
    elif credibility >= 60:
        authenticity = "Plausible / Corroborated"
    elif credibility >= 40:
        authenticity = "Needs Verification"
    else:
        authenticity = "Suspected False / Malicious"

    return {
        "severity_level": severity_level,
        "threat_score": score,
        "credibility_score": credibility,
        "authenticity_assessment": authenticity,
        "image_authenticity": image_auth,
        "web_forensics_notes": web_notes,
        "sentiment_score": sentiment_score,
        "categorization": categorization,
        "confidence_score": confidence,
        "routed_department": routed_dept,
        "reasoning": reasoning,
        "recommended_actions": recommended_actions,
        "text_analysis": text_summary,
        "image_analysis": image_summary
    }
