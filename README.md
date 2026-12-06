# BraveSpace AI — Interactive Final Defense Rehearsal Edition

A standalone copy of **BraveSpace AI** built specifically for our **Capstone Project 2 Final Defense**, featuring per-member interactive walkthrough buttons (**Lordjay**, **Christian**, **Kylle**, **Ryan**, and **Full Team**), live element highlighting, and student-friendly **Script** & **Q&A** study guides.

> **Production App (Clean, Without Walkthrough HUD):** https://github.com/Lor-Je/bravespace-ai

---

## Presenter Module Assignments

| Button | Presenter | Assigned Modules |
|---|---|---|
| **Lordjay** | Lordjay Auron | **Module 1** (LMS UC Main School ID Gate, First-Time Activation, Reporting, AI-Guided Interview, EXIF Scrubbing, Token Tracker & Chat) & **Module 5** (DepEd RA 10627 / OSA PDF Compliance Export) |
| **Christian** | Christian Reeve Manto | **Module 2** (AI Triage, Spam Quarantine, Vision Forensics, Google Lens, Auto-Routing) & **Module 6** (Users & Student Roster CSV Import, Staff RBAC, Audit Log, System Settings) |
| **Kylle** | Kylle Vincent Subrian | **Module 3** (Case Management Docket, Priority Alerts, Search/Filters, Case Dossier Custody & CSU Escort, Chat Handover, Notes, Analytics) |
| **Ryan** | Ryan Bryle Lim | **Module 4** (Restorative Justice Workflow: Pre-Conference Readiness, Peace Circle Mediation, Behavioral Repair Compact, Closure Gatekeeper) |
| **Full Team** | All 4 Speakers | Complete 27-step end-to-end defense rehearsal with speaker handoff banners |

---

## Quick Start (For Teammates)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/Lor-Je/bravespace-ai-rehearsal.git
cd bravespace-ai-rehearsal

# Backend (Python 3.11+)
pip install -r backend/requirements.txt

# Frontend (Node.js 18+)
cd frontend
npm install
cd ..
```

### 2. Launch the Walkthrough Portal
Double-click **`start.bat`** (Windows) — or run in two terminals:
- Terminal 1: `cd backend && py run.py` *(runs on `http://127.0.0.1:8001`)*
- Terminal 2: `cd frontend && npm run dev` *(runs on `http://localhost:5174`)*

Then open **http://localhost:5174** and click your name button at the top!

---

## Demo Accounts Included
- **UC Main Students (LMS Sync):**
  - `23850123` — *Andrea Mae Villanueva* (`BSIT 2nd Year`, Age 19) — **First-Time Password Setup Demo**
  - `23804800` — *Juan Dela Cruz* (`Grade 11 STEM`) / `StudentPass123!`
  - `237842451` — *Maria Clara Reyes* (`BSIT 3rd Year`) / `StudentPass123!`
  - `24909999` — *UC Banilad Outsider Test* (**HTTP 403 Blocked**)
- **Staff Accounts:**
  - **K-12 CPC Counselor:** `counselor.k12@bravespace.edu` / `CounselorPass123!`
  - **College OSA Counselor:** `counselor.osa@bravespace.edu` / `CounselorPass123!`
  - **System Admin:** `admin@bravespace.edu` / `AdminPass123!`
