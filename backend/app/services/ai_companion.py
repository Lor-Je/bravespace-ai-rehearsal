import os
from typing import Optional, List
from sqlalchemy.orm import Session
from app.database.models import IncidentReport, CaseMessage
from app.core.config import settings

FALLBACK_EMPATHETIC_REPLY = (
    "I hear you, and you are not alone. Reaching out takes tremendous courage.\n\n"
    "Here are 3 things to remember right now:\n"
    "• **You are 100% anonymous:** Your identity is fully protected by BraveSpace zero-trace tokens.\n"
    "• **Take a gentle breath:** Safe zones like the guidance office are open whenever you need a quiet space.\n"
    "• **Counselor is near:** Your assigned guidance counselor monitors this feed and can step in to help directly.\n\n"
    "Please take all the time you need. I'm right here listening whenever you're ready to share."
)

def generate_ai_companion_reply(
    report: IncidentReport,
    new_student_msg: str,
    db: Session
) -> CaseMessage:
    """
    Generates an empathetic, trauma-informed response from BraveSpace AI Companion
    powered by Google Gemini, saving it directly to the 2-way message feed.
    """
    key = settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")
    reply_text = None

    if key:
        # Build conversation history context
        past_msgs: List[CaseMessage] = (
            db.query(CaseMessage)
            .filter(CaseMessage.report_id == report.report_id)
            .order_by(CaseMessage.created_at.desc())
            .limit(8)
            .all()
        )
        past_msgs.reverse()

        history_lines = []
        for m in past_msgs:
            sender = "Student" if m.sender_type == "STUDENT" else ("AI Companion" if m.sender_type == "AI" else "Counselor")
            history_lines.append(f"{sender}: {m.message_text}")
        chat_history = "\n".join(history_lines)

        triage_info = ""
        if report.ai_triage:
            triage_info = f"Severity: {report.ai_triage.severity_level}, Threat Score: {report.ai_triage.threat_score}/100"

        prompt = f"""You are the BraveSpace AI Companion, an empathetic, trauma-informed digital peer support assistant for students at University of Cebu.
A student who submitted an anonymous bullying report is chatting with you in their private, encrypted 2-way support thread.

Case Context:
- Bullying Type: {report.bullying_type}
- Campus Location: {report.location}
- Incident Background: {report.description[:350]}
- {triage_info}

Recent Conversation History:
{chat_history}

Student's Latest Message:
"{new_student_msg}"

CRITICAL FORMATTING & READABILITY RULES (PREVENT READER OVERWHELM):
1. LENGTH & BREATHING ROOM: Keep the entire response SHORT, BITE-SIZED, and EASY TO READ (under 100 words total).
2. NO WALLS OF TEXT: NEVER output a single unbroken paragraph. Students under emotional distress feel overwhelmed and exhausted by dense text blocks.
3. THREE-PART STRUCTURE (Separate with blank lines):
   - Part 1 (Validation): 1 to 2 warm, validating sentences acknowledging their feelings and reassuring them.
   - Part 2 (Actionable Bullets): Exactly 2 to 3 concise bullet points using "• " with bold lead-ins:
     • **Breathe & Pause:** Quick grounding advice (e.g., slow breath, relaxing shoulders).
     • **100% Anonymous:** Clear reassurance that their identity is safe.
     • **Guidance Support:** Gentle note that their school counselor sees this and can step in directly anytime.
   - Part 3 (Gentle Close): 1 short sentence inviting them to take their time or share whatever is on their mind.
4. TONE: Warm, gentle, non-clinical, calming. If the student uses Tagalog/Cebuano, mirror it warmly.
5. CRISIS: If severe crisis/self-harm is detected, include Bantay Bata 163 or NCMH 1553 in a bullet.
"""
        candidate_models = [
            settings.GEMINI_MODEL or "gemini-flash-lite-latest",
            "gemini-flash-lite-latest",
            "gemini-3.8-flash",
            "gemini-3.5-flash",
            "gemini-flash-latest"
        ]
        seen = set()
        unique_candidates = [m for m in candidate_models if not (m in seen or seen.add(m))]

        # 1. Try google.genai Client
        try:
            from google import genai
            client = genai.Client(api_key=key)
            for model_name in unique_candidates:
                try:
                    response = client.models.generate_content(
                        model=model_name,
                        contents=prompt
                    )
                    if response and response.text:
                        reply_text = response.text.strip()
                        break
                except Exception as model_err:
                    print(f"[AI Companion Gemini Model '{model_name}' Notice]: {model_err}")
                    continue
        except Exception as genai_err:
            print(f"[AI Companion SDK Notice]: {genai_err}")

        # 2. Try legacy google.generativeai if needed
        if not reply_text:
            try:
                import google.generativeai as legacy_genai
                legacy_genai.configure(api_key=key)
                for model_name in unique_candidates:
                    try:
                        model = legacy_genai.GenerativeModel(model_name)
                        response = model.generate_content(prompt)
                        if response and response.text:
                            reply_text = response.text.strip()
                            break
                    except Exception:
                        continue
            except Exception as legacy_err:
                print(f"[AI Companion Legacy Notice]: {legacy_err}")

    if not reply_text:
        reply_text = FALLBACK_EMPATHETIC_REPLY

    # Save AI message to database
    ai_msg = CaseMessage(
        report_id=report.report_id,
        sender_type="AI",
        sender_name="BraveSpace AI Companion",
        message_text=reply_text
    )
    db.add(ai_msg)
    db.commit()
    db.refresh(ai_msg)
    return ai_msg
