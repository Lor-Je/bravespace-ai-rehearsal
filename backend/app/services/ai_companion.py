import os
import re
from typing import List
from sqlalchemy.orm import Session
from app.database.models import IncidentReport, CaseMessage
from app.core.config import settings
from app.services.gemini_client import generate_gemini_content


def _build_contextual_fallback(
    new_student_msg: str,
    report: IncidentReport,
    past_ai_replies: List[str],
) -> str:
    """
    Context-aware offline fallback used ONLY when no GEMINI_API_KEY is configured
    or the cloud API is unreachable. Adapts directly to what the student wrote so
    replies never repeat the same static canned block.
    """
    msg = (new_student_msg or "").strip()
    low = msg.lower()
    loc = report.location or "campus"
    btype = (report.bullying_type or "bullying").lower()

    # 1. Crisis / self-harm / severe immediate physical threat
    crisis_terms = [
        "suicide", "kill myself", "want to die", "end my life", "self harm", "cut myself",
        "magpakamatay", "gusto ko mamatay", "weapon", "knife", "gun", "kutsilyo", "baril",
    ]
    if any(t in low for t in crisis_terms):
        return (
            "Please pause for a second—your life and safety matter deeply, and you do not have to face this alone.\n\n"
            "• **Immediate 24/7 Help:** Call **NCMH Crisis Hotline 1553** (or `0917-899-8727`) or **Bantay Bata 163** right now.\n"
            "• **Move to a Safe Space:** Go to the nearest school nurse, guard, teacher, or the UC Main Guidance Office immediately.\n"
            "• **Counselor Alerted:** Your anonymous case thread is flagged for urgent counselor review.\n\n"
            "Are you in a physically safe place right this moment?"
        )

    # 2. Physical pain / hurt / injured
    hurt_terms = [
        "hurt", "pain", "bleed", "bruise", "hit", "punch", "slap", "shove", "injured",
        "masakit", "nasaktan", "sakit", "dugo", "sinuntok", "binugbog", "kulata", "sumbag",
    ]
    if any(t in low for t in hurt_terms):
        return (
            "I'm really sorry you're hurting right now—thank you for telling me instead of holding it in.\n\n"
            "• **Check Your Body First:** If you have any physical injury or pain, please visit the **UC Campus Clinic** or ask a trusted adult to accompany you.\n"
            "• **Document Safely:** If it's safe to do so, note the time and place so your counselor can coordinate Campus Security (CSU) protection.\n"
            "• **Zero Retaliation:** Your identity stays 100% protected under your anonymous token unless you choose to reveal it.\n\n"
            "Is this physical pain from what happened, or are you feeling emotionally overwhelmed right now?"
        )

    # 3. Fear / scared / anxious / panic / crying
    fear_terms = [
        "scared", "afraid", "fear", "anxious", "panic", "cry", "crying", "nervous", "shaking",
        "takot", "natatakot", "hadlok", "nahadlok", "kinakabahan", "iyak", "hilak",
    ]
    if any(t in low for t in fear_terms):
        return (
            "It makes complete sense to feel scared right now, and you're completely safe speaking here.\n\n"
            "• **5-Second Grounding:** Breathe in slowly for 4 seconds, hold for 4, and breathe out for 6 to steady your heart.\n"
            "• **Campus Protection:** Your counselor can deploy discreet **CSU patrols** near the reported area without ever exposing your name.\n"
            "• **Safe Way to Meet:** When ready, you can even use a **Discreet 3-Student Call-Slip** so classmates never suspect anything.\n\n"
            "Are you somewhere safe right now, away from the people involved?"
        )

    # 4. Greeting / opening check-in ("hi", "hello", "hey", "po", "kumusta")
    if re.fullmatch(r"(hi+|hello+|hey+|yo+|good\s+(morning|afternoon|evening)|kumusta|kamusta|maayong\s+\w+|hello po|hi po)[\s!?.]*", low):
        return (
            "Hi there—I'm glad you checked in. I'm your BraveSpace AI Companion, and this private space is all yours.\n\n"
            f"• **Your Case Is Active:** Your {btype} report regarding **{loc}** is securely logged under your anonymous token.\n"
            "• **No Rush:** You can vent, ask how the counselor process works, or share updates anytime.\n"
            "• **Human Support Ready:** Your assigned UC guidance counselor monitors this thread and can step in directly.\n\n"
            "How are you holding up today?"
        )

    # 5. Questions about anonymity / counselor / what happens next
    question_terms = [
        "anonymous", "know my name", "who can see", "counselor", "what happens", "next step",
        "help me", "what should i do", "safe", "secret", "expose", "bully find out",
    ]
    if any(t in low for t in question_terms) or "?" in msg:
        return (
            "That's a really fair question—knowing how your safety is protected helps take the weight off.\n\n"
            "• **Strict Anonymity (RA 10173):** Counselors only see your random token—never your name, School ID, or photo GPS data.\n"
            "• **How Help Starts:** Your counselor reviews your case, can message you directly right here, and can increase hallway/CSU monitoring immediately.\n"
            "• **You Stay in Control:** Nothing forces you to face the other person—any Restorative Peace Circle requires your voluntary consent.\n\n"
            "Would you like to share any new details, or ask anything else about how your counselor handles this?"
        )

    # 6. Gratitude / feeling better
    if any(t in low for t in ["thank", "salamat", "ok na", "okay na", "better", "fine now"]):
        return (
            "You're very welcome—I'm really glad things feel even a little steadier right now.\n\n"
            "• **Keep Your Token Handy:** You can return to this thread anytime if anything changes on campus.\n"
            "• **Ongoing Monitoring:** Your guidance counselor will continue tracking your safety and follow-ups.\n\n"
            "Take good care of yourself today—I'm always here if you need to talk again."
        )

    # 7. Rotating empathetic follow-ups so consecutive turns never repeat verbatim
    variants = [
        (
            "Thank you for trusting this space and sharing that with me—what you're going through matters.\n\n"
            f"• **Logged Safely:** Your message has been added to your confidential **{loc}** case feed for your counselor.\n"
            "• **One Step at a Time:** You don't have to solve everything alone today—take a slow breath and stay near trusted peers or staff.\n"
            "• **Direct Support:** Your counselor can take over this chat directly whenever they review your latest update.\n\n"
            "Would you like to share what happened most recently, or what would help you feel safest right now?"
        ),
        (
            "I hear you, and it takes real strength to keep speaking up about this.\n\n"
            "• **Your Voice Counts:** Every detail you share helps the UC Child Protection / OSA desk respond accurately.\n"
            "• **Protected Channel:** Your identity remains shielded under your zero-trace token—nobody in your class can see this chat.\n"
            "• **Immediate Option:** If you feel ready for an in-person talk, you can use the **Reveal Identity** button with a discreet 3-student call-slip.\n\n"
            "Is there anything urgent happening today that your counselor should know right away?"
        ),
    ]
    for v in variants:
        if v not in past_ai_replies[-2:]:
            return v
    return variants[0]


def generate_ai_companion_reply(
    report: IncidentReport,
    new_student_msg: str,
    db: Session
) -> CaseMessage:
    """
    Generates an empathetic, context-aware, trauma-informed response from BraveSpace AI Companion
    powered by Google Gemini REST API, saving it directly to the 2-way message feed.
    """
    # Build conversation history context
    past_msgs: List[CaseMessage] = (
        db.query(CaseMessage)
        .filter(CaseMessage.report_id == report.report_id)
        .order_by(CaseMessage.created_at.desc())
        .limit(10)
        .all()
    )
    past_msgs.reverse()

    history_lines = []
    past_ai_replies = []
    for m in past_msgs:
        sender = (
            "Student" if m.sender_type == "STUDENT"
            else ("AI Companion" if m.sender_type == "AI" else "Counselor")
        )
        history_lines.append(f"{sender}: {m.message_text}")
        if m.sender_type == "AI":
            past_ai_replies.append(m.message_text)
    chat_history = "\n".join(history_lines)

    triage_info = ""
    if report.ai_triage:
        triage_info = f"Severity: {report.ai_triage.severity_level}, Threat Score: {report.ai_triage.threat_score}/100"

    prompt = f"""You are the BraveSpace AI Companion, an empathetic, trauma-informed digital peer support assistant for students at University of Cebu - Main Campus.
A student who submitted an anonymous bullying report is chatting with you in their private 2-way support thread.

Case Context:
- Bullying Type: {report.bullying_type}
- Campus Location: {report.location}
- Incident Background: {(report.description or '')[:350]}
- {triage_info}

Conversation History So Far:
{chat_history}

Student's Latest Message (RESPOND DIRECTLY TO THIS SPECIFIC MESSAGE):
"{new_student_msg}"

STRICT CONVERSATION & FORMATTING RULES:
1. DIRECTLY ANSWER THEIR LATEST MESSAGE: Your reply MUST specifically address what the student just said (e.g., if they say "hi", greet them warmly and ask how they're doing; if they say "im hurt", respond with immediate care about whether they're physically injured or emotionally hurting; if they ask a question, answer it directly). NEVER repeat a generic canned response from earlier in the chat.
2. SHORT & EASY TO READ: Keep the entire reply under 95 words total. No walls of text.
3. CLEAN STRUCTURE (separate with blank lines):
   - 1–2 warm sentences directly addressing their latest message.
   - 2–3 short bullet points using "• " with **bold lead-ins** tailored specifically to their situation right now (do NOT repeat the exact same 3 generic bullets every turn).
   - 1 gentle follow-up question inviting them to share more at their own pace.
4. LANGUAGE: Match the EXACT language of the Student's Latest Message (reply in clear English if their latest message is English, Tagalog if Tagalog, Cebuano/Bisaya if Cebuano).
5. SAFETY & CRISIS: If severe crisis, self-harm, or immediate physical danger is mentioned, include **NCMH 1553** or **Bantay Bata 163** and suggest visiting the UC Clinic/Guidance Office or a trusted adult right away.
"""

    reply_text = generate_gemini_content(
        prompt=prompt,
        temperature=0.7,
        max_output_tokens=320,
        timeout_sec=14,
    )

    if not reply_text:
        reply_text = _build_contextual_fallback(new_student_msg, report, past_ai_replies)

    # Save AI message to database
    ai_msg = CaseMessage(
        report_id=report.report_id,
        sender_type="AI",
        sender_name="BraveSpace AI Companion",
        message_text=reply_text,
    )
    db.add(ai_msg)
    db.commit()
    db.refresh(ai_msg)
    return ai_msg
