import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { User, UserRole } from '../../types';
import {
  GraduationCap, ChevronLeft, ChevronRight, X,
  Play, PanelLeftClose, PanelRightClose, Minimize2, Maximize2,
  CheckCircle2, Users, Zap, MessageSquareQuote, HelpCircle, GripHorizontal
} from 'lucide-react';

export type PresenterId = 'lordjay' | 'christian' | 'kylle' | 'ryan' | 'team';

export interface TourControllerBridge {
  currentRole: UserRole;
  currentUser: User | null;
  activeView: string;
  ensurePublicStudent: () => void;
  ensureStudentLogin: (studentId: string) => Promise<void>;
  ensureStaffLogin: (email: string, password: string, role: 'Counselor' | 'Admin') => Promise<void>;
  navigate: (view: string, token?: string) => void;
}

interface QuickActionBtn {
  label: string;
  run: (bridge: TourControllerBridge) => void | Promise<void>;
}

interface FactItem {
  label: string;
  text: string;
}

interface ScriptGuide {
  howItWorks: string;
  whyWeBuiltIt: string;
  sayOutLoud: string;
}

interface TourStep {
  id: string;
  owner: 'Lordjay' | 'Christian' | 'Kylle' | 'Ryan';
  accent: 'sky' | 'indigo' | 'teal' | 'emerald';
  tag: string;
  title: string;
  targetSelector: string;
  preferredDock?: 'bottom-right' | 'bottom-left';
  doThis: string;
  facts: FactItem[];
  script: ScriptGuide;
  qaAnswer: string;
  quickAction?: QuickActionBtn;
  setup: (bridge: TourControllerBridge) => Promise<void> | void;
}

const dispatchTourEvent = (detail: Record<string, any>, delays: number[] = [0, 180, 460]) => {
  delays.forEach((ms) => {
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('bravespace:tour-cmd', { detail }));
    }, ms);
  });
};

const closeAllTourModals = () => {
  window.dispatchEvent(new CustomEvent('bravespace:tour-cmd', { detail: { action: 'compliance-modal', open: false } }));
  window.dispatchEvent(new CustomEvent('bravespace:tour-cmd', { detail: { action: 'queue-state', closeModal: true } }));
  window.dispatchEvent(new CustomEvent('bravespace:tour-cmd', { detail: { action: 'tracker-reveal-modal', open: false } }));
  window.dispatchEvent(new CustomEvent('bravespace:tour-cmd', { detail: { action: 'wizard-step', showLegalModal: false } }));
};

// ============================================================================
// 1. LORDJAY — Modules 1 & 5 (UC Login, Anonymous Intake, Tracker & PDF)
// ============================================================================
const LORDJAY_STEPS: TourStep[] = [
  {
    id: 'lj-1',
    owner: 'Lordjay',
    accent: 'sky',
    tag: 'Mod 1 • Home',
    title: 'Trauma-Informed Campus Sanctuary',
    targetSelector: '[data-tour="landing-hero"]',
    preferredDock: 'bottom-right',
    doThis: 'Point to "File Protected Report", "Track Case Token" & UC Main badge.',
    facts: [
      { label: 'Scope', text: 'University of Cebu – Main Campus (K-12 & College)' },
      { label: 'Mandate', text: 'RA 10627 (Anti-Bullying) & DepEd Order No. 40' },
      { label: 'UX', text: 'Web-first sanctuary — zero telltale app icon on phones' },
    ],
    script: {
      howItWorks:
        'This is the front door of BraveSpace AI. Instead of a scary legal form or a downloadable app, it opens straight in any phone or laptop browser with two clear choices: report bullying safely or check an existing case token.',
      whyWeBuiltIt:
        'Many bullied students never walk into the guidance office because they are embarrassed or afraid classmates will see them. Making it a calm website means no bully can spot a "bullying app" icon on their phone.',
      sayOutLoud:
        '"Good day, panelists. I’m Lordjay Auron, and I’ll walk you through Modules 1 and 5. This is our landing page built specifically for UC Main Campus under RA 10627 and DepEd Order 40. We designed it as a calm, browser-based sanctuary so any student who feels unsafe can report quietly or check their case status without downloading an app."',
    },
    qaAnswer: 'Why web-based instead of a mobile app? Students avoid bullies spotting an app icon on their phone, and anyone with a browser can use it immediately.',
    setup: async (bridge) => {
      closeAllTourModals();
      bridge.ensurePublicStudent();
      bridge.navigate('home');
    },
  },
  {
    id: 'lj-2',
    owner: 'Lordjay',
    accent: 'sky',
    tag: 'New • Student Login',
    title: 'UC Main LMS Login & First-Time Setup',
    targetSelector: '[data-tour="student-login-gate"]',
    preferredDock: 'bottom-left',
    doThis: 'Click "23850123" (First-Time Setup) or click below to test 403 block (24909999).',
    facts: [
      { label: 'LMS Sync', text: 'Pre-loaded UC Main IDs carry Name, Age, Year & Course' },
      { label: 'First Login', text: 'New/imported IDs (like 23850123) prompt to create a password' },
      { label: 'Anti-Troll', text: 'Outsider IDs (24909999) blocked (403); counselors only see tokens' },
    ],
    script: {
      howItWorks:
        'Just like UC’s own LMS, every student’s info (School ID, Name, Age, Year & Course) is already pre-loaded in our Registrar roster—either imported via CSV or added by the Admin. When a student types their School ID for the very first time (like 23850123), the site automatically shows their info and asks them to create a personal password. Outsiders like 24909999 get blocked with HTTP 403, and counselors still only see a random token.',
      whyWeBuiltIt:
        'Students don’t have to fill out a long registration form, outsiders can’t make fake accounts, and real victims stay 100% anonymous to bullies and counselors.',
      sayOutLoud:
        '"Just like our university LMS, student records are already pre-loaded in our UC Main roster. When a first-time student enters their School ID—like 23850123—their name, age, year, and course load automatically and the system prompts them to create their own password. Meanwhile, non-UC IDs like 24909999 are blocked with HTTP 403—let me show you—and counselors still only see an anonymous case token."',
    },
    qaAnswer: 'Does logging in break anonymity? No — the backend only uses the ID to verify UC Main enrollment and enforce the weekly limit. Counselor screens never receive the student’s name or ID.',
    quickAction: {
      label: 'Test 403 Outsider Block (24909999)',
      run: () => dispatchTourEvent({ action: 'fill-blocked-student' }, [0]),
    },
    setup: async (bridge) => {
      closeAllTourModals();
      bridge.ensurePublicStudent();
      bridge.navigate('report');
      dispatchTourEvent({ action: 'fill-valid-student', studentId: '23804800' }, [140]);
    },
  },
  {
    id: 'lj-3',
    owner: 'Lordjay',
    accent: 'sky',
    tag: 'Mod 1.1 • Quota',
    title: '3/Week Spam Cap & Campus Lock',
    targetSelector: '[data-tour="wizard-quota-bar"]',
    preferredDock: 'bottom-right',
    doThis: 'Point to "UC Main Verified • ID 23804800", "3/3 Limit" & K-12/OSA cards.',
    facts: [
      { label: 'Rate Limit', text: 'Rolling 3 reports / 7 days cap (HTTP 429 on flood)' },
      { label: 'Jurisdiction', text: 'Campus auto-locks to UC-MAIN from verified ID' },
      { label: 'Routing', text: 'DepEd K-12 CPC vs. College OSA desk selection' },
    ],
    script: {
      howItWorks:
        'After login, the server counts how many reports this student submitted in the last 7 days. Every student gets up to 3 reports per week—if someone tries to spam a 4th report in the same week, the backend stops them (HTTP 429). Also, the campus locks automatically to UC Main, and the student picks K-12 or College so the case goes straight to the right office.',
      whyWeBuiltIt:
        'Even inside a real school, one prankster could click submit 50 times and bury a real victim’s emergency. A 3-per-week limit is generous for genuine students while completely stopping spam floods.',
      sayOutLoud:
        '"Now that student 23804800 is verified, you can see their weekly limit at the top—maximum 3 reports every 7 days so nobody can flood the guidance desk with spam. Their campus automatically locks to UC Main, and selecting K-12 or College tells the system whether to route this to the DepEd Child Protection Committee or College OSA."',
    },
    qaAnswer: 'What if a student hits 3/3 during an emergency? The limit screen still gives them instant buttons to Track Existing Cases (and message their counselor) plus 24/7 Crisis Hotlines.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStudentLogin('23804800');
      bridge.navigate('report');
      dispatchTourEvent({ action: 'wizard-step', step: 1, aiGuided: false, showLegalModal: false });
    },
  },
  {
    id: 'lj-4',
    owner: 'Lordjay',
    accent: 'sky',
    tag: 'Mod 1.4 • Category',
    title: 'RA 10627 & Safe Spaces Categories',
    targetSelector: '[data-tour="wizard-step-2"]',
    preferredDock: 'bottom-right',
    doThis: 'Point to the 5 statutory bullying cards, campus location & frequency.',
    facts: [
      { label: 'Categories', text: 'Verbal, Physical, Cyber, Social & Sexual (RA 11313)' },
      { label: 'Hotspots', text: 'Captures exact location (hallway, canteen, online GC)' },
      { label: 'AI Check', text: 'Module 2 cross-validates narrative against selected law' },
    ],
    script: {
      howItWorks:
        'Step 2 asks three simple things: what kind of bullying happened (Verbal, Physical, Cyber, Social, or Sexual Harassment), where it happened (like the hallway, canteen, or Messenger GC), and how often it happens (once, a few times, or ongoing).',
      whyWeBuiltIt:
        'Philippine laws (RA 10627 Anti-Bullying Act and RA 11313 Safe Spaces Act) require schools to classify incidents properly. Collecting location and frequency also lets counselors see campus hotspots and spot repeated bullying immediately.',
      sayOutLoud:
        '"In Step 2, Module 1.4 guides the student to pick the exact type of incident based on RA 10627 and the Safe Spaces Act—Verbal, Physical, Cyber, Social, or Sexual Harassment—along with the campus location and how often it happens. Even if a student isn’t sure which category to pick, our AI in Module 2 will double-check their story automatically."',
    },
    qaAnswer: 'What if a student picks the wrong category? Module 2’s AI reads their actual story and recommends the exact legal classification to the counselor.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStudentLogin('23804800');
      bridge.navigate('report');
      dispatchTourEvent({ action: 'wizard-step', step: 2, showLegalModal: false });
    },
  },
  {
    id: 'lj-5',
    owner: 'Lordjay',
    accent: 'sky',
    tag: 'Mod 1.2 • Interview',
    title: 'AI-Guided Trauma-Informed Prompts',
    targetSelector: '[data-tour="wizard-step-3"]',
    preferredDock: 'bottom-right',
    doThis: 'Show how the 5 gentle prompts auto-compile into the narrative below.',
    facts: [
      { label: 'Design', text: '5 structured prompts help distressed students articulate harm' },
      { label: 'Languages', text: 'Supports English, Tagalog & Cebuano/Bisaya inputs' },
      { label: 'Control', text: 'Editable live narrative or 1-click Freeform switch' },
    ],
    script: {
      howItWorks:
        'Instead of forcing a stressed student to stare at a big empty text box, clicking "AI-Guided Interview" breaks the story into 5 short, easy questions: How did it start? Where & who was there? What happened? Are you safe now? How can we help? As they type, the page automatically combines their answers into a clean report below.',
      whyWeBuiltIt:
        'When someone just experienced bullying, they panic and forget important details like where it happened or whether they feel safe right now. Guiding them gently produces clearer reports that counselors can act on faster.',
      sayOutLoud:
        '"When a student is upset, staring at a blank text box can be overwhelming. That’s why Module 1.2 includes this Trauma-Informed Guided Interview—five gentle questions that automatically assemble into a clear, structured story below. It works in English, Tagalog, or Cebuano, and students can still edit every word or switch to normal freeform typing."',
    },
    qaAnswer: 'Can students write in Bisaya or Tagalog? Yes — both the guided narrative and our AI triage engine understand English, Tagalog, and Cebuano.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStudentLogin('23804800');
      bridge.navigate('report');
      dispatchTourEvent({ action: 'wizard-step', step: 3, aiGuided: true, sampleNarrative: true, showLegalModal: false });
    },
  },
  {
    id: 'lj-6',
    owner: 'Lordjay',
    accent: 'sky',
    tag: 'Mod 1.3 • Evidence',
    title: 'EXIF Scrubbing & Legal Deterrent',
    targetSelector: '[data-tour="wizard-step-4"]',
    preferredDock: 'bottom-right',
    doThis: 'Explain Pillow EXIF scrubbing, then click below to show Legal Warning.',
    facts: [
      { label: 'EXIF Purge', text: 'Python Pillow strips GPS & camera serials in RAM' },
      { label: 'Deterrent', text: 'Sworn Legal Penalty Gate warns of expulsion & perjury' },
      { label: 'Zero Trace', text: 'No student IP or device fingerprint stored with report' },
    ],
    script: {
      howItWorks:
        'Think of EXIF metadata like an invisible digital receipt hidden inside every phone photo—it contains your GPS location, exact phone model, and camera info. When a student uploads a screenshot or photo, our Python Pillow backend rebuilds a clean copy of just the pixels so that hidden data is 100% erased. Then, before submitting, a red Sworn Warning pops up requiring them to confirm the report is truthful.',
      whyWeBuiltIt:
        'Two protections at once: EXIF stripping protects real victims from accidentally exposing their location or phone, while the Legal Warning scares away pranksters who think anonymity lets them frame classmates.',
      sayOutLoud:
        '"In Step 4, Module 1.3 lets students attach screenshots or photos. The moment an image is uploaded, our backend uses Python Pillow to wipe 100% of hidden EXIF data—like GPS coordinates and phone serial numbers—so the student cannot be traced. And before submitting, they must pass this Sworn Legal Penalty Warning reminding them that false accusations carry school expulsion and legal liability."',
    },
    qaAnswer: 'Does stripping EXIF ruin the photo quality? No — the visible screenshot stays completely sharp for counselors and OCR; only the invisible metadata tags are wiped.',
    quickAction: {
      label: 'Preview Sworn Legal Warning',
      run: () => dispatchTourEvent({ action: 'wizard-step', step: 4, sampleNarrative: true, showLegalModal: true }, [0]),
    },
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStudentLogin('23804800');
      bridge.navigate('report');
      dispatchTourEvent({ action: 'wizard-step', step: 4, sampleNarrative: true, showLegalModal: false });
    },
  },
  {
    id: 'lj-7',
    owner: 'Lordjay',
    accent: 'sky',
    tag: 'Mod 1.5 & 1.6 • Tracker',
    title: 'Token Progress, Reveal & 2-Way Chat',
    targetSelector: '[data-tour="tracker-progress"]',
    preferredDock: 'bottom-left',
    doThis: 'Show the 5-step tracker; scroll slightly for Reveal Identity & Chat.',
    facts: [
      { label: 'Token', text: 'Unique key (BSA-2026-X8K92) tracks all 5 RJ stages' },
      { label: 'Reveal', text: 'Optional Discreet 3-Student Call-Slip under RA 10173' },
      { label: 'Chat', text: 'Protected 2-way channel with counselor & AI companion' },
    ],
    script: {
      howItWorks:
        'Once submitted, the student gets a unique ticket code like BSA-2026-X8K92 (just like tracking a Shopee or LBC parcel!). Typing that token here shows 5 live progress stages, a private 2-way chat with their counselor or AI support companion, and an optional "Reveal Identity" button where they can choose a Discreet Call-Slip (the office calls 3 classmates at once so nobody knows who actually reported).',
      whyWeBuiltIt:
        'Traditional drop-boxes feel like a black hole—students never know if anyone read their letter. This live tracker builds trust and lets counselors ask follow-up questions while keeping the victim safe.',
      sayOutLoud:
        '"After submitting, Module 1.5 gives the student a unique code like BSA-2026-X8K92. Here in Module 1.6, they can track all five stages of their case just like a live parcel tracker, chat privately with their counselor without sharing their phone number, and—only when they feel ready—click Reveal Identity using safe options like a discreet 3-student call-slip so peers never suspect who reported."',
    },
    qaAnswer: 'Why call 3 students on a Discreet Call-Slip? Calling 3 random classmates together prevents bullies from guessing who reported them.',
    quickAction: {
      label: 'Preview Reveal Identity Modal',
      run: () => dispatchTourEvent({ action: 'tracker-reveal-modal', open: true }, [0]),
    },
    setup: async (bridge) => {
      closeAllTourModals();
      bridge.ensurePublicStudent();
      bridge.navigate('tracker', 'BSA-2026-X8K92');
      dispatchTourEvent({ action: 'tracker-load', token: 'BSA-2026-X8K92', openReveal: false });
    },
  },
  {
    id: 'lj-8',
    owner: 'Lordjay',
    accent: 'sky',
    tag: 'Mod 5.1–5.3 • PDF',
    title: 'DepEd RA 10627 & OSA PDF Export',
    targetSelector: '[data-tour="compliance-modal"]',
    preferredDock: 'bottom-left',
    doThis: 'Click "Generate Report PDF" inside the modal to demo 1-click export.',
    facts: [
      { label: 'Templates', text: 'Official DepEd Annex A (K-12) & College OSA PDFs' },
      { label: 'Engine', text: 'Automated server-side ReportLab PDF compilation' },
      { label: 'Privacy', text: 'Exports anonymized tokens & aggregate KPIs only' },
    ],
    script: {
      howItWorks:
        'Schools are legally required to submit regular bullying reports to DepEd and university administration. Normally counselors spend hours typing these in Word or Excel. Here, clicking "Generate Report PDF" uses Python ReportLab on the server to automatically build a formatted DepEd RA 10627 or College OSA PDF complete with case counts, resolution status, and signatory lines—using only anonymous tokens.',
      whyWeBuiltIt:
        'Saves guidance counselors hours of manual paperwork every quarter while guaranteeing zero human typos and 100% Data Privacy Act compliance.',
      sayOutLoud:
        '"Finally, for Module 5, instead of counselors manually typing quarterly reports in Word, our system compiles official DepEd RA 10627 and College OSA compliance PDFs in one click using ReportLab. Every PDF uses anonymized case tokens and aggregate metrics, so student privacy stays protected even in formal paperwork. That wraps up Modules 1 and 5—I’ll now pass the floor to Christian."',
    },
    qaAnswer: 'Are student names ever printed in the PDF? Never — only anonymous tracking tokens, case summaries, and aggregate campus statistics.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStaffLogin('admin@bravespace.edu', 'AdminPass123!', 'Admin');
      bridge.navigate('analytics');
      dispatchTourEvent({ action: 'compliance-modal', open: true }, [180, 480]);
    },
  },
];

// ============================================================================
// 2. CHRISTIAN — Modules 2 & 6 (AI Triage, Forensics, Quarantine & Admin)
// ============================================================================
const CHRISTIAN_STEPS: TourStep[] = [
  {
    id: 'cm-1',
    owner: 'Christian',
    accent: 'indigo',
    tag: 'Mod 2.5 • Routing',
    title: 'Statutory Auto-Route (K-12 vs. OSA)',
    targetSelector: '[data-tour="case-queue-header"]',
    preferredDock: 'bottom-right',
    doThis: 'Point to "College Office of Student Affairs" — K-12 cases are hidden.',
    facts: [
      { label: 'Isolation', text: 'College OSA sees tertiary only; K-12 stays in CPC' },
      { label: 'Security', text: 'Enforced in FastAPI SQL queries via signed JWT claims' },
      { label: 'Statute', text: 'Prevents unauthorized cross-department viewing (RA 10173)' },
    ],
    script: {
      howItWorks:
        'When a staff member logs in, the server gives them a digital ID pass (called a JWT token) that stores their exact department. Here we are logged in as a College OSA officer—so the backend database ONLY returns College cases. K-12 cases are completely hidden at the server level.',
      whyWeBuiltIt:
        'By law, K-12 minor cases belong strictly to the DepEd Child Protection Committee, while college conduct belongs to OSA. Keeping them separated protects minor privacy under the Data Privacy Act.',
      sayOutLoud:
        '"Good day, panelists. I’m Christian Reeve Manto, presenting Modules 2 and 6. Starting with Module 2.5, our system automatically routes cases to the right office and locks visibility. Because we’re logged in as College OSA right now, only tertiary cases appear—K-12 minor cases are strictly isolated on the backend so unauthorized staff can never view them."',
    },
    qaAnswer: 'Can someone bypass this by changing the URL? No — FastAPI checks the user’s signed JWT department inside every database query.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStaffLogin('counselor.osa@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'docket', closeModal: true, resetFilters: true });
    },
  },
  {
    id: 'cm-2',
    owner: 'Christian',
    accent: 'indigo',
    tag: 'New • Quarantine',
    title: 'AI Spam Quarantine (<30% Credibility)',
    targetSelector: '[data-tour="quarantine-tab"]',
    preferredDock: 'bottom-right',
    doThis: 'Point to the Amber Quarantine tab, banner & 1-click Restore flow.',
    facts: [
      { label: 'Threshold', text: 'Credibility < 30% (trolls/gibberish) auto-quarantines' },
      { label: 'Safety Net', text: 'Never hard-deleted — 1-click Restore returns valid cases' },
      { label: 'Audit', text: 'Excluded from KPI noise yet kept for DepEd Order 40 audit' },
    ],
    script: {
      howItWorks:
        'Think of this like Gmail’s Spam Folder for school counselors. Our AI gives every incoming report a 0 to 100% Credibility Score. If someone submits keyboard-mash nonsense or obvious memes (below 30%), it automatically lands here instead of triggering emergency alerts. Nothing is deleted—if the AI ever makes a mistake, a counselor clicks "Restore" to move it back.',
      whyWeBuiltIt:
        'Counselors have limited time. Filtering low-credibility noise out of the main inbox stops pranksters from distracting staff during real emergencies, while keeping a human in charge of the final decision.',
      sayOutLoud:
        '"To keep counselors focused on genuine victims, we built an Automated AI Spam Quarantine—similar to a smart spam folder. Any report scoring under 30% credibility, like keyboard-mash nonsense or prank text, is diverted here out of active alerts. We never auto-delete submissions so we stay audit-compliant, and counselors have a one-click Restore button if a genuine student wrote briefly while panicking."',
    },
    qaAnswer: 'Why quarantine instead of auto-delete? DepEd Order 40 requires keeping an auditable record, and a real victim in panic might type a very short message that deserves human review.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStaffLogin('counselor.osa@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'quarantine', closeModal: true, resetFilters: true });
    },
  },
  {
    id: 'cm-3',
    owner: 'Christian',
    accent: 'indigo',
    tag: 'Mod 2.1, 2.3 & 2.4 • NLP',
    title: 'Multimodal Threat, Credibility & Law',
    targetSelector: '[data-tour="dossier-ai-summary"]',
    preferredDock: 'bottom-left',
    doThis: 'Point to the 3 score gauges (Threat, Credibility, Tone) & Legal Match.',
    facts: [
      { label: 'Bilingual', text: 'Gemini NLP analyzes English, Tagalog & Cebuano text' },
      { label: 'Metrics', text: 'Computes Threat (0–100), Credibility % & Emotional Tone' },
      { label: 'Resilience', text: 'Deterministic heuristic fallback ensures 100% uptime' },
    ],
    script: {
      howItWorks:
        'The moment a report is filed, our AI reads the student’s text (in English, Tagalog, or Cebuano) and gives the counselor a quick cheat-sheet: (1) Threat Score from 0 to 100 so life-threatening cases jump to the top, (2) Credibility % to flag pranks, (3) Emotional Distress tone, and (4) the exact Philippine law section + suggested next steps. If the Gemini cloud API ever goes offline, our built-in local keyword engine takes over automatically so the site never crashes.',
      whyWeBuiltIt:
        'Instead of reading 20 reports one by one in random order and discovering a physical threat 3 hours too late, counselors immediately see which student needs urgent protection first.',
      sayOutLoud:
        '"Opening a case’s AI Summary shows Modules 2.1, 2.3, and 2.4 in action. Google Gemini reads English, Tagalog, or Cebuano narratives to calculate a 0-to-100 Threat Score, an AI Credibility rating, and Emotional Distress level—then matches the exact RA 10627 legal provision and recommended counselor steps. And if the cloud API ever loses connection, our local bilingual fallback engine takes over immediately so triage never goes down."',
    },
    qaAnswer: 'Does AI replace the counselor? No — AI only speeds up sorting and gives suggestions; licensed human counselors always make every final decision.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStaffLogin('counselor.osa@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'docket', openFirstCase: true, dossierTab: 'analysis' }, [160, 440]);
    },
  },
  {
    id: 'cm-4',
    owner: 'Christian',
    accent: 'indigo',
    tag: 'Mod 2.2 & 2.6 • Vision',
    title: 'Image Forensics, EXIF & Google Lens',
    targetSelector: '[data-tour="dossier-forensics"]',
    preferredDock: 'bottom-left',
    doThis: 'Point to the highlighted Evidence Forensics & Google Lens bar at the bottom!',
    facts: [
      { label: 'Vision AI', text: 'Flags Authentic Capture vs. Stock Photo / Fake Chat' },
      { label: 'Reverse Search', text: '1-click Google Lens check verifies internet origins' },
      { label: 'EXIF (2.6)', text: 'Confirms all uploaded images are 100% metadata-scrubbed' },
    ],
    script: {
      howItWorks:
        'When a report includes a photo or chat screenshot, we protect BOTH sides using 3 checks: First, Pillow wipes the uploader’s GPS/camera EXIF (Module 2.6). Second, Gemini Vision scans the image to read abusive chat text and check for fake chat generators or stock-photo watermarks (Module 2.2). Third, the counselor gets a 1-click Google Lens button to check if someone just grabbed a bruise photo off Google Images.',
      whyWeBuiltIt:
        'In cyberbullying cases, students sometimes submit screenshots—or pranksters try to frame classmates using downloaded internet photos. Checking image authenticity protects innocent students from fake evidence.',
      sayOutLoud:
        '"At the bottom of AI Summary, Modules 2.2 and 2.6 handle visual evidence. After Pillow strips hidden EXIF data, Gemini Vision inspects attached screenshots for harassment cues, stock-photo watermarks, or fake chat generators—and gives the counselor a one-click Google Lens reverse search button to double-check whether an image was copied from the internet."',
    },
    qaAnswer: 'Can Google Lens search a local file? In cloud hosting (Render), it sends the image URL directly to Google Lens; on localhost, it opens Google Lens so the counselor can drop the file in.',
    setup: async (bridge) => {
      await bridge.ensureStaffLogin('counselor.osa@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'docket', openFirstCase: true, dossierTab: 'analysis' }, [100, 360]);
    },
  },
  {
    id: 'cm-5',
    owner: 'Christian',
    accent: 'indigo',
    tag: 'Mod 6.1–6.4 • RBAC',
    title: 'Student Roster (LMS CSV) & Staff RBAC',
    targetSelector: '[data-tour="admin-staff"]',
    preferredDock: 'bottom-right',
    doThis: 'Show "+ Add Student", "Import CSV" & the "Staff & Counselors" tab.',
    facts: [
      { label: 'Add Student', text: 'Admin adds ID, Name, Age, Year & Course (no password needed)' },
      { label: 'Bulk CSV', text: '1-click Registrar CSV import enrolls batches for first-time login' },
      { label: 'Staff RBAC', text: 'Manages K-12 CPC & College OSA counselors with bcrypt + JWT' },
    ],
    script: {
      howItWorks:
        'Inside Users & Roster, the School Admin manages two tabs: (1) Student Roster—where they can add a UC Main student one-by-one (ID, Name, Age, Year & Course) OR bulk-import an entire Registrar CSV file so those students simply enter their School ID and set their password on first login; and (2) Staff & Counselors—where Admins provision counselor logins secured with bcrypt hashing and JWT tokens.',
      whyWeBuiltIt:
        'Mirrors how real university LMS platforms sync with the Registrar database, so panelists can even add a brand-new student ID live right now and watch them activate on first login.',
      sayOutLoud:
        '"In Modules 6.1 to 6.4, our Users & Roster panel lets admins add UC Main students one-by-one—with their School ID, Name, Age, Year, and Course—or bulk-import a Registrar CSV file so new students set their password on first login just like our LMS. On the second tab, admins also manage guidance counselors and roles secured with bcrypt and JWT."',
    },
    qaAnswer: 'Why deactivate instead of deleting a counselor account? Deleting would break historical records showing who handled older cases; deactivation locks them out immediately while keeping records intact.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStaffLogin('admin@bravespace.edu', 'AdminPass123!', 'Admin');
      bridge.navigate('staff');
    },
  },
  {
    id: 'cm-6',
    owner: 'Christian',
    accent: 'indigo',
    tag: 'Mod 6.5 • Audit',
    title: 'Immutable RA 10173 Audit Trail',
    targetSelector: '[data-tour="admin-audit"]',
    preferredDock: 'bottom-right',
    doThis: 'Click filter pills ("Cases", "Restorative", "Auth") to inspect events.',
    facts: [
      { label: 'Append-Only', text: 'Zero Edit/Delete controls — tamper-evident ledger' },
      { label: 'Captured', text: 'Actor, action type, module, IP address & UTC timestamp' },
      { label: 'Compliance', text: 'Satisfies RA 10173 Data Privacy Act accountability' },
    ],
    script: {
      howItWorks:
        'Think of the Audit Log like a CCTV camera for the database. Every single important action—someone logging in, accepting a case, dismissing a prank, updating mediation, or exporting a PDF—automatically writes a permanent line here showing WHO did it, WHAT they did, WHEN, and from WHICH IP address. Notice there are no Edit or Delete buttons anywhere.',
      whyWeBuiltIt:
        'Under the Philippine Data Privacy Act (RA 10173), schools must prove that sensitive student records weren’t tampered with or misused by insiders.',
      sayOutLoud:
        '"Module 6.5 is our immutable Audit Log, acting like a security camera for the whole system. Every login, case update, dismissal, and PDF export is automatically recorded with the staff member’s identity, IP address, and timestamp—with zero edit or delete buttons so records stay tamper-evident under RA 10173."',
    },
    qaAnswer: 'Can even an Admin delete an audit log row? Not from the application—it is strictly append-only.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStaffLogin('admin@bravespace.edu', 'AdminPass123!', 'Admin');
      bridge.navigate('audit');
    },
  },
  {
    id: 'cm-7',
    owner: 'Christian',
    accent: 'indigo',
    tag: 'Mod 6.6 • Settings',
    title: 'Academic Calendar & 4-Hr SLA Config',
    targetSelector: '[data-tour="admin-settings"]',
    preferredDock: 'bottom-right',
    doThis: 'Point to Academic Year, 4-Hour Critical SLA & Routing Tags.',
    facts: [
      { label: 'SLA', text: 'Configurable 4-hour critical incident response threshold' },
      { label: 'Relays', text: 'Toggles critical banner, email alerts & SMS hotline relay' },
      { label: 'Dynamic', text: 'Updates DB live & logs changes to Module 6.5' },
    ],
    script: {
      howItWorks:
        'System Settings lets the school update rules like the current School Year (SY 2025-2026), how fast counselors must answer critical cases (4-hour SLA goal), notification switches, and department tags—all from a simple form saved to the database.',
      whyWeBuiltIt:
        'Schools shouldn’t have to hire a programmer every semester just to change the Academic Year or adjust alert thresholds.',
      sayOutLoud:
        '"Finally, Module 6.6 lets university admins adjust the active Academic Year, our 4-hour Critical response SLA target, notification relays, and department routing tags right from the dashboard without touching any code. That covers Modules 2 and 6—passing it over to Kylle."',
    },
    qaAnswer: 'Are setting changes tracked? Yes — saving new settings automatically writes an entry into the Module 6.5 Audit Log.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStaffLogin('admin@bravespace.edu', 'AdminPass123!', 'Admin');
      bridge.navigate('settings');
    },
  },
];

// ============================================================================
// 3. KYLLE — Module 3 (Case Management Dashboard)
// ============================================================================
const KYLLE_STEPS: TourStep[] = [
  {
    id: 'ks-1',
    owner: 'Kylle',
    accent: 'teal',
    tag: 'Mod 3.1 • Docket',
    title: 'K-12 CPC Counselor Case Docket',
    targetSelector: '[data-tour="case-queue-kpis"]',
    preferredDock: 'bottom-right',
    doThis: 'Point to the 4 live KPI cards & severity strips on K-12 cases below.',
    facts: [
      { label: 'Scope', text: 'Role-isolated K-12 Basic Education Child Protection queue' },
      { label: 'KPIs', text: 'Total, High Priority, Active Restorative & Resolved counts' },
      { label: 'Clean Data', text: 'Quarantined spam strictly excluded from active KPIs' },
    ],
    script: {
      howItWorks:
        'This is the main home screen a K-12 guidance counselor sees every morning. The 4 cards at the top summarize their exact workload (Total, High Priority, Active Restorative, and Resolved), and each case row below has a colored bar on the left (red = critical, orange = high, blue = moderate) so urgent cases stand out instantly.',
      whyWeBuiltIt:
        'Replaces messy logbooks and scattered spreadsheets with one organized live inbox—and excludes quarantined spam so the numbers always reflect real students.',
      sayOutLoud:
        '"Good day, panelists. I’m Kylle Vincent Subrian, presenting Module 3: the Case Management Dashboard. Logged in here as a K-12 Child Protection Committee counselor, Module 3.1 immediately shows our exact workload across four live summary cards and color-coded case rows, with quarantined spam automatically filtered out."',
    },
    qaAnswer: 'Why are there colored strips on the left of each case? They visually separate Critical (red) and High (orange) incidents so counselors spot emergencies in under a second.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStaffLogin('counselor.k12@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'docket', closeModal: true, resetFilters: true });
    },
  },
  {
    id: 'ks-2',
    owner: 'Kylle',
    accent: 'teal',
    tag: 'Mod 3.6 • Alerts',
    title: 'Real-Time Critical Priority Banner',
    targetSelector: '[data-tour="priority-banner"]',
    preferredDock: 'bottom-right',
    doThis: 'Point to the rose "Priority Incident Awaiting Review" banner (Threat 92/100)!',
    facts: [
      { label: 'Trigger', text: 'Auto-alerts when active case has Threat Score ≥ 80' },
      { label: 'Action', text: '1-click "Open File" launches immediate RA 10627 intake' },
      { label: 'Calm UI', text: 'High-contrast yet non-intrusive to prevent alert fatigue' },
    ],
    script: {
      howItWorks:
        'Whenever any active case gets an AI Threat Score of 80 or higher (like physical extortion or weapon threats—here BSA-2026-C9V33 is 92/100), this red alert bar automatically pins to the very top of the page with a one-click "Open File" button.',
      whyWeBuiltIt:
        'Ensures a life-safety emergency never gets buried at the bottom of a long list of minor teasing reports.',
      sayOutLoud:
        '"Module 3.6 handles real-time priority alerts. Whenever an active case hits a Threat Score of 80 or above—like BSA-2026-C9V33 right here at 92 out of 100—this high-priority banner automatically appears at the top with a one-click Open File button for immediate safety intervention."',
    },
    qaAnswer: 'Why did we switch to the University Admin view for this step? Because the seeded 92/100 Critical incident is a College case, so showing the university-wide queue lets panelists see a live critical alert.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStaffLogin('admin@bravespace.edu', 'AdminPass123!', 'Admin');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'docket', closeModal: true, resetFilters: true });
    },
  },
  {
    id: 'ks-3',
    owner: 'Kylle',
    accent: 'teal',
    tag: 'Mod 3.2 • Filters',
    title: 'Search, Filters & Quick Dismiss',
    targetSelector: '[data-tour="case-filters"]',
    preferredDock: 'bottom-right',
    doThis: 'Show live search, locked K-12 department pill, Status & Severity filters.',
    facts: [
      { label: 'Search', text: 'Instant filtering by token, bullying type or keyword' },
      { label: 'Filters', text: 'Status pipeline stage & AI severity tier dropdowns' },
      { label: 'Dismiss', text: 'Quick Dismiss archives low-credibility claims with reason' },
    ],
    script: {
      howItWorks:
        'Counselors can type any tracking token (like BSA-2026-X8K92) or keyword into the search bar, or filter by case stage (Submitted, Mediation, Resolved) and Severity level. For suspicious low-credibility reports, a Quick Dismiss button archives them cleanly after requiring a written reason.',
      whyWeBuiltIt:
        'During a busy school year with dozens of cases, counselors need to find any specific student’s token in 2 seconds instead of flipping through folders.',
      sayOutLoud:
        '"Module 3.2 lets counselors search instantly by token or keyword and filter by restorative stage or severity level. Notice the department badge stays locked to DepEd K-12 for this counselor, and any unsubstantiated low-credibility report can be archived cleanly with mandatory dismissal notes."',
    },
    qaAnswer: 'Can counselors filter across other departments? No — only System Admins get the "All Departments" dropdown.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStaffLogin('counselor.k12@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'docket', closeModal: true });
    },
  },
  {
    id: 'ks-4',
    owner: 'Kylle',
    accent: 'teal',
    tag: 'Mod 3.3 & 3.4 • Dossier',
    title: 'Case Dossier, Custody & CSU Escort',
    targetSelector: '[data-tour="dossier-custody-bar"]',
    preferredDock: 'bottom-left',
    doThis: 'Point to "Accept Custody", "Dispatch CSU Escort" & the narrative card below.',
    facts: [
      { label: 'Custody', text: 'Formal pledge updates student tracker & logs timestamp' },
      { label: 'CSU Escort', text: 'Dispatches campus security patrol to physical hotspots' },
      { label: 'Evidence', text: 'EXIF-purged attachments & reverse-lens check built in' },
    ],
    script: {
      howItWorks:
        'Clicking any case opens this complete Case Dossier. At the top bar, the counselor has three real-world actions: (1) "Accept Custody" to formally take charge and reassure the student, (2) "Dispatch CSU Escort" to alert UC Campus Security to watch physical hotspots like stairwells or gates, and (3) "Dismiss Report" if verified false. Below that is the AI summary, student story, and EXIF-cleaned images.',
      whyWeBuiltIt:
        'Digital reports must turn into real physical safety on campus. Dispatching Campus Security (CSU) bridges the gap between an online report and real-world hallway protection.',
      sayOutLoud:
        '"Clicking a case opens Module 3.3’s full Case Dossier. Through Module 3.4 at the top bar, the counselor formally pledges Custody—which reassures the student on their tracker—and can dispatch a UC Campus Security (CSU) Escort to watch physical hotspots like stairwells or gates while reviewing the sanitized evidence below."',
    },
    qaAnswer: 'Notice the student tag says "Anonymous Student (RA 10173 Protected)" — their real name only appears here if the student voluntarily clicks Reveal Identity on their tracker.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStaffLogin('counselor.k12@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'docket', openFirstCase: true, preferUnresolved: true, dossierTab: 'overview' }, [160, 440]);
    },
  },
  {
    id: 'ks-5',
    owner: 'Kylle',
    accent: 'teal',
    tag: 'Mod 3.3 • Live Chat',
    title: 'AI First Aid & Counselor Takeover',
    targetSelector: '[data-tour="dossier-chat"]',
    preferredDock: 'bottom-left',
    doThis: 'Point to "Take Over Thread" button & trauma-informed quick replies.',
    facts: [
      { label: '24/7 AI', text: 'Gemini provides immediate grounding after school hours' },
      { label: 'Handover', text: '1-click Take Over pauses AI for direct human chat' },
      { label: 'Channel', text: 'Delivers directly to student’s anonymous Token Tracker' },
    ],
    script: {
      howItWorks:
        'If a bullied student reports at 11 PM when guidance offices are closed, BraveSpace AI responds with gentle emotional grounding so they don’t feel alone. The next morning, the counselor opens this Chat tab, clicks "Take Over Thread" to pause the AI, and messages the student directly—or taps one of the quick-reply chips below.',
      whyWeBuiltIt:
        'Gives 24/7 emotional support without ever letting AI take over from real licensed counselors once staff are online.',
      sayOutLoud:
        '"In the Chat tab, our AI Companion offers immediate emotional first aid if a student reports after school hours. As soon as a human counselor is ready, they click Take Over Thread to pause the AI and talk directly to the anonymous student—all through the tracking token, with zero phone numbers exchanged."',
    },
    qaAnswer: 'How does the student see the reply? Right inside their Token Tracker page under the Confidential Guidance Feed.',
    setup: async (bridge) => {
      await bridge.ensureStaffLogin('counselor.k12@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'docket', openFirstCase: true, preferUnresolved: true, dossierTab: 'chat' }, [100, 360]);
    },
  },
  {
    id: 'ks-6',
    owner: 'Kylle',
    accent: 'teal',
    tag: 'Mod 3.5 • Notes',
    title: 'Confidential Counselor Notes Ledger',
    targetSelector: '[data-tour="dossier-notes"]',
    preferredDock: 'bottom-left',
    doThis: 'Point to timestamped entries & "+ Parent Conference" quick-tag chips.',
    facts: [
      { label: 'Staff-Only', text: 'Strictly hidden from public student token lookups' },
      { label: 'Chronology', text: 'Auto-stamps ISO date/time on every appended log entry' },
      { label: 'Templates', text: '1-click Counseling, Parent Conference & Safety Check tags' },
    ],
    script: {
      howItWorks:
        'This tab is the counselor’s private clinical notebook. They can tap quick tags like "+ Counseling Session" or "+ Parent Conference", type what happened during an in-person meeting, and save it with an automatic date/time stamp. Students CANNOT see these internal notes.',
      whyWeBuiltIt:
        'Counselors need a private place to document sensitive observations, guardian talks, and follow-ups so another committee member can pick up the case seamlessly if needed.',
      sayOutLoud:
        '"Module 3.5 is our private Counselor Notes log. Staff can document parent conferences, classroom observations, and safety check-ins with automatic timestamps—completely hidden from the public token tracker so clinical notes remain confidential."',
    },
    qaAnswer: 'Are these notes included in the student’s Token Tracker API response? Never — the public tracker endpoint strictly strips out `case_notes`.',
    setup: async (bridge) => {
      await bridge.ensureStaffLogin('counselor.k12@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'docket', openFirstCase: true, preferUnresolved: true, dossierTab: 'notes' }, [100, 360]);
    },
  },
  {
    id: 'ks-7',
    owner: 'Kylle',
    accent: 'teal',
    tag: 'Mod 3.7 • Analytics',
    title: 'Executive Safety Telemetry Overview',
    targetSelector: '[data-tour="analytics-kpis"]',
    preferredDock: 'bottom-right',
    doThis: 'Point to the 5 macro KPIs (96.5% RJ Rate, 3.4h SLA) & live charts below.',
    facts: [
      { label: 'KPIs', text: 'Total Reports, RJ Success Rate, Active Circles & Avg SLA' },
      { label: 'Visuals', text: 'Interactive Recharts monthly trends, severity & typology' },
      { label: 'Filter', text: 'Toggle All Campuses, DepEd K-12, or College OSA live' },
    ],
    script: {
      howItWorks:
        'Instead of just looking at one case at a time, this Analytics dashboard zooms out to show the whole campus picture: how many reports arrived, our Restorative Justice success rate, average response speed (3.4 hours vs. the 4-hour goal), and charts showing which bullying types happen most often.',
      whyWeBuiltIt:
        'Helps school leaders spot trends early—for example, if cyberbullying spikes before exams, UC can run a targeted digital citizenship seminar.',
      sayOutLoud:
        '"Finally, Module 3.7 zooms out to campus-wide safety analytics—tracking total reports, our Restorative Justice success rate, average response time against our 4-hour SLA, and interactive severity and category charts so school leadership can prevent bullying proactively. Next, Ryan will explain Module 4."',
    },
    qaAnswer: 'Are these charts hardcoded? No — they aggregate live database records and dynamically recalculate when you switch between All Campuses, K-12, and College OSA.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStaffLogin('counselor.k12@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('analytics');
    },
  },
];

// ============================================================================
// 4. RYAN — Module 4 (Restorative Justice Workflow)
// ============================================================================
const RYAN_STEPS: TourStep[] = [
  {
    id: 'rl-1',
    owner: 'Ryan',
    accent: 'emerald',
    tag: 'Mod 4 • Pipeline',
    title: '3-Stage Restorative Justice Stepper',
    targetSelector: '[data-tour="rj-stepper"]',
    preferredDock: 'bottom-left',
    doThis: 'Point to "01 Pre-Conference", "02 Peace Circle" & "03 Repair Compact".',
    facts: [
      { label: 'Philosophy', text: 'Non-punitive healing mandated by DepEd Order No. 40' },
      { label: '3 Stages', text: 'Pre-Conference → Peace Circle → Behavioral Compact' },
      { label: 'Live Sync', text: 'Each milestone updates the student’s 5-step tracker' },
    ],
    script: {
      howItWorks:
        'What is Restorative Justice? Instead of just suspending a bully (which often makes them angrier and leads to revenge outside the gate), Restorative Justice focuses on repairing the harm and changing behavior safely. We turned that philosophy into 3 clear digital steps right inside the case: (01) Pre-Conference check, (02) Peace Circle dialogue, and (03) Repair Compact.',
      whyWeBuiltIt:
        'DepEd Order No. 40 specifically mandates non-punitive, child-sensitive interventions for bullying—and every step completed here automatically updates the student’s live progress bar.',
      sayOutLoud:
        '"Good day, panelists. I’m Ryan Bryle Lim, presenting Module 4: our Restorative Justice Workflow. Simply suspending a bully often causes anger and retaliation. Following DepEd Order No. 40, we built a structured three-stage healing pipeline right inside each dossier: Pre-Conference, Peace Circle, and Behavioral Repair Compact—each synced live to the student’s tracker."',
    },
    qaAnswer: 'What if a case is too severe for mediation (like a weapon)? The counselor can record escalation in Pre-Conference or Peace Circle and escalate to formal disciplinary action.',
    setup: async (bridge) => {
      closeAllTourModals();
      await bridge.ensureStaffLogin('counselor.k12@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'docket', openFirstCase: true, preferUnresolved: true, dossierTab: 'restorative', subTab: 'preconf' }, [160, 440]);
    },
  },
  {
    id: 'rl-2',
    owner: 'Ryan',
    accent: 'emerald',
    tag: 'Mod 4.1 • Pre-Conf',
    title: 'Readiness & Power-Imbalance Gates',
    targetSelector: '[data-tour="rj-preconf"]',
    preferredDock: 'bottom-left',
    doThis: 'Point to 1–5 Readiness scales, Power Imbalance & Voluntary Consent.',
    facts: [
      { label: 'Scoring', text: '1–5 Victim Emotional Readiness & Offender Accountability' },
      { label: 'Safety Gate', text: 'Power Imbalance & Voluntary Consent checks prevent trauma' },
      { label: 'Outcome', text: 'Unsafe cases bypass mediation for protective intervention' },
    ],
    script: {
      howItWorks:
        'Before putting two students in the same room, the counselor meets them SEPARATELY first and fills out this safety check: Is the victim emotionally ready (1 to 5)? Does the offender actually admit their mistake (1 to 5)? Did BOTH voluntarily agree? And is there a dangerous power imbalance (like a gang intimidating one student)?',
      whyWeBuiltIt:
        'Forcing a terrified victim to sit across from an unremorseful bully causes even more trauma. This safety gate makes sure Peace Circles only happen when it is genuinely safe.',
      sayOutLoud:
        '"In Module 4.1, counselors never rush students straight into the same room. First, they complete a Pre-Conference Assessment—scoring Victim Readiness and Offender Accountability from 1 to 5, verifying voluntary consent, and checking for power imbalances so we never re-traumatize a student."',
    },
    qaAnswer: 'What happens if the victim refuses consent? Mediation is not forced; the counselor provides protective support and handles discipline administratively.',
    setup: async (bridge) => {
      await bridge.ensureStaffLogin('counselor.k12@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'docket', openFirstCase: true, preferUnresolved: true, dossierTab: 'restorative', subTab: 'preconf' }, [100, 360]);
    },
  },
  {
    id: 'rl-3',
    owner: 'Ryan',
    accent: 'emerald',
    tag: 'Mod 4.2 & 4.3 • Circle',
    title: 'Peace Circle Schedule & Outcome',
    targetSelector: '[data-tour="rj-mediation"]',
    preferredDock: 'bottom-left',
    doThis: 'Show the session scheduler (date, room, participants) & outcome log.',
    facts: [
      { label: 'Schedule (4.2)', text: 'Books date, safe venue & participating guardians/advisers' },
      { label: 'Outcome (4.3)', text: 'Logs Agreement Reached, Follow-Up, or Escalated' },
      { label: 'Facilitator', text: 'Led by trained CPC counselors or OSA officers' },
    ],
    script: {
      howItWorks:
        'Once cleared by Pre-Conference, Step 2 schedules the guided Peace Circle—recording the date, private guidance room, and who attended (such as parents, advisers, or counselors). After the dialogue finishes, the counselor logs the official outcome: Agreement Reached, Needs Follow-Up, or Escalated to Discipline.',
      whyWeBuiltIt:
        'Creates a clear, official paper trail of every mediation session so nothing relies on memory or loose notes.',
      sayOutLoud:
        '"Once cleared, Modules 4.2 and 4.3 schedule the facilitated Peace Circle—logging the private venue, date, and attending guardians or advisers—and record the dialogue outcome, whether both sides reached mutual agreement or the case needs escalation."',
    },
    qaAnswer: 'Who facilitates the Peace Circle? Trained UC Guidance Counselors, CPC members, or OSA officers—never students alone.',
    setup: async (bridge) => {
      await bridge.ensureStaffLogin('counselor.k12@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'docket', openFirstCase: true, preferUnresolved: true, dossierTab: 'restorative', subTab: 'mediation' }, [100, 360]);
    },
  },
  {
    id: 'rl-4',
    owner: 'Ryan',
    accent: 'emerald',
    tag: 'Mod 4.4 • Compact',
    title: 'Behavioral Repair Compact & Check-Ins',
    targetSelector: '[data-tour="rj-agreement"]',
    preferredDock: 'bottom-left',
    doThis: 'Point to Repair Terms, Follow-Up Date & Compliance status pills.',
    facts: [
      { label: 'Terms', text: 'Codifies sincere apology, boundaries & counseling steps' },
      { label: 'Monitoring', text: 'Scheduled check-in log verifies zero campus retaliation' },
      { label: 'Enforcement', text: 'Breach flips status to Violated → formal escalation' },
    ],
    script: {
      howItWorks:
        'A verbal "sorry" isn’t enough if the bullying starts again next week. Step 3 records a written Behavioral Repair Compact listing concrete promises (like deleting mean posts, respecting personal space, and attending counseling) plus a Follow-Up Date where the counselor checks back in to verify the promise is actually being kept.',
      whyWeBuiltIt:
        'Turns apologies into measurable accountability and stops repeat bullying before it happens again.',
      sayOutLoud:
        '"To make sure behavior truly changes, Module 4.4 documents the Behavioral Repair Compact—listing concrete commitments like boundary pledges and counseling sessions—and schedules follow-up check-ins so counselors confirm zero retaliation weeks later. If a student breaks the pact, status flips to Violated for formal escalation."',
    },
    qaAnswer: 'What happens if the offender breaks the agreement during monitoring? The counselor marks it Violated and escalates the case to formal disciplinary sanctions.',
    setup: async (bridge) => {
      await bridge.ensureStaffLogin('counselor.k12@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'docket', openFirstCase: true, preferUnresolved: true, dossierTab: 'restorative', subTab: 'agreement' }, [100, 360]);
    },
  },
  {
    id: 'rl-5',
    owner: 'Ryan',
    accent: 'emerald',
    tag: 'Mod 4.5 • Sign-Off',
    title: 'Closure Gatekeeper & DepEd Sign-Off',
    targetSelector: '[data-tour="dossier-signoff"]',
    preferredDock: 'bottom-left',
    doThis: 'Point to the 3 readiness cards, summary templates & DepEd PDF export.',
    facts: [
      { label: 'Gatekeeper', text: 'Verifies Pre-Conf, Circle & Compact before closure' },
      { label: 'Summary', text: 'Requires formal reconciliation findings under Order 40' },
      { label: 'Archive', text: '1-click Preview & Download Official DepEd Case PDF' },
    ],
    script: {
      howItWorks:
        'This final tab acts like a checklist lock. Before a counselor can mark a case "Resolved", the screen shows whether Pre-Conference, Peace Circle, and Repair Compact are completed and requires a final Reconciliation Summary. Once signed off, the case is archived and ready for 1-click DepEd PDF export.',
      whyWeBuiltIt:
        'Stops cases from being rushed or swept under the rug—every "Resolved" case in BraveSpace AI has documented proof that the student is actually safe.',
      sayOutLoud:
        '"Finally, Module 4.5 acts as our Closure Gatekeeper. Counselors verify all three restorative milestones—Pre-Conference, Peace Circle, and Repair Compact—and write a formal reconciliation summary before closing the case and exporting the official DepEd Order 40 PDF. That completes our live system walkthrough—thank you, panelists, we are now ready for your questions!"',
    },
    qaAnswer: 'Does the backend also check completion? Yes — the FastAPI close endpoint verifies restorative records server-side before setting status to RESOLVED.',
    setup: async (bridge) => {
      await bridge.ensureStaffLogin('counselor.k12@bravespace.edu', 'CounselorPass123!', 'Counselor');
      bridge.navigate('cases');
      dispatchTourEvent({ action: 'queue-state', tab: 'docket', openFirstCase: true, preferUnresolved: true, dossierTab: 'close' }, [100, 360]);
    },
  },
];

const TOURS: Record<PresenterId, { label: string; short: string; steps: TourStep[]; pillGradient: string }> = {
  lordjay: { label: 'Lordjay', short: 'LJ', steps: LORDJAY_STEPS, pillGradient: 'from-sky-500 to-blue-600' },
  christian: { label: 'Christian', short: 'CM', steps: CHRISTIAN_STEPS, pillGradient: 'from-indigo-500 to-violet-600' },
  kylle: { label: 'Kylle', short: 'KS', steps: KYLLE_STEPS, pillGradient: 'from-cyan-500 to-teal-600' },
  ryan: { label: 'Ryan', short: 'RL', steps: RYAN_STEPS, pillGradient: 'from-emerald-500 to-green-600' },
  team: {
    label: 'Full Team',
    short: 'All',
    steps: [...LORDJAY_STEPS, ...CHRISTIAN_STEPS, ...KYLLE_STEPS, ...RYAN_STEPS],
    pillGradient: 'from-amber-500 to-orange-600',
  },
};

const ACCENT: Record<TourStep['accent'], { hex: string; dot: string; btn: string; badge: string; labelText: string }> = {
  sky: {
    hex: '#0ea5e9',
    dot: 'bg-sky-500',
    btn: 'bg-sky-600 hover:bg-sky-500',
    badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    labelText: 'text-sky-700 dark:text-sky-400',
  },
  indigo: {
    hex: '#6366f1',
    dot: 'bg-indigo-500',
    btn: 'bg-indigo-600 hover:bg-indigo-500',
    badge: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    labelText: 'text-indigo-700 dark:text-indigo-400',
  },
  teal: {
    hex: '#14b8a6',
    dot: 'bg-teal-500',
    btn: 'bg-teal-600 hover:bg-teal-500',
    badge: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
    labelText: 'text-teal-700 dark:text-teal-400',
  },
  emerald: {
    hex: '#10b981',
    dot: 'bg-emerald-500',
    btn: 'bg-emerald-600 hover:bg-emerald-500',
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    labelText: 'text-emerald-700 dark:text-emerald-400',
  },
};

export const DefenseTutorialOverlay: React.FC<{ bridge: TourControllerBridge }> = ({ bridge }) => {
  const [activePresenter, setActivePresenter] = useState<PresenterId | null>(null);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [barCollapsed, setBarCollapsed] = useState<boolean>(false);
  const [cardMinimized, setCardMinimized] = useState<boolean>(false);
  const [dockSide, setDockSide] = useState<'bottom-right' | 'bottom-left'>('bottom-right');
  const [dockOverridden, setDockOverridden] = useState<boolean>(false);
  const [extraDrawer, setExtraDrawer] = useState<'none' | 'script' | 'qa'>('none');
  const [transitioning, setTransitioning] = useState<boolean>(false);

  // Draggable offset for Coach HUD
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const dragStartRef = useRef<{ mx: number; my: number; ex: number; ey: number } | null>(null);
  const hudRef = useRef<HTMLDivElement | null>(null);

  const bridgeRef = useRef(bridge);
  bridgeRef.current = bridge;

  const currentTour = activePresenter ? TOURS[activePresenter] : null;
  const currentStep = currentTour ? currentTour.steps[stepIndex] : null;
  const accent = currentStep ? ACCENT[currentStep.accent] : ACCENT.sky;

  const runStep = useCallback(async (presenter: PresenterId, idx: number, resetOverride = false) => {
    const tour = TOURS[presenter];
    if (!tour || !tour.steps[idx]) return;
    const step = tour.steps[idx];
    setTransitioning(true);
    setActivePresenter(presenter);
    setStepIndex(idx);
    setCardMinimized(false);
    if (resetOverride || !dockOverridden) {
      setDockSide(step.preferredDock || 'bottom-right');
      setDragPos(null);
    }
    try {
      await step.setup(bridgeRef.current);
    } catch (err) {
      console.error('Tour step setup error:', err);
    } finally {
      setTimeout(() => setTransitioning(false), 240);
    }
  }, [dockOverridden]);

  const startPresenterTour = (presenter: PresenterId) => {
    setDockOverridden(false);
    setDragPos(null);
    runStep(presenter, 0, true);
  };

  const stopTour = () => {
    closeAllTourModals();
    setActivePresenter(null);
    setDragPos(null);
  };

  const handleNext = () => {
    if (!activePresenter || !currentTour) return;
    if (stepIndex < currentTour.steps.length - 1) {
      runStep(activePresenter, stepIndex + 1);
    } else {
      stopTour();
    }
  };

  const handlePrev = () => {
    if (!activePresenter || !currentTour) return;
    if (stepIndex > 0) {
      runStep(activePresenter, stepIndex - 1);
    }
  };

  // Alt + Left / Right keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!activePresenter) return;
      if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Pointer drag handlers for moving the Coach Card freely
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragStartRef.current || !hudRef.current) return;
      const dx = e.clientX - dragStartRef.current.mx;
      const dy = e.clientY - dragStartRef.current.my;
      const w = hudRef.current.offsetWidth;
      const h = hudRef.current.offsetHeight;
      const nx = Math.max(8, Math.min(window.innerWidth - w - 8, dragStartRef.current.ex + dx));
      const ny = Math.max(8, Math.min(window.innerHeight - h - 8, dragStartRef.current.ey + dy));
      setDragPos({ x: nx, y: ny });
    };
    const onUp = () => {
      dragStartRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleDragStart = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    if (!hudRef.current) return;
    const r = hudRef.current.getBoundingClientRect();
    dragStartRef.current = { mx: e.clientX, my: e.clientY, ex: r.left, ey: r.top };
    setDockOverridden(true);
  };

  // ZERO-DRIFT DOM CLASS HIGHLIGHT: applies crisp outline directly on the element itself!
  useEffect(() => {
    const clearHighlights = () => {
      document.querySelectorAll('.bs-tour-highlight').forEach((node) => {
        node.classList.remove('bs-tour-highlight');
        (node as HTMLElement).style.removeProperty('--bs-tour-color');
      });
    };

    clearHighlights();
    if (!currentStep) return;

    let highlightedEl: HTMLElement | null = null;
    let attempts = 0;

    const tryAttach = () => {
      const el = document.querySelector(currentStep.targetSelector) as HTMLElement | null;
      if (el && el.offsetWidth > 0 && el.offsetHeight > 0) {
        if (highlightedEl !== el) {
          clearHighlights();
          highlightedEl = el;
          el.style.setProperty('--bs-tour-color', accent.hex);
          el.classList.add('bs-tour-highlight');
          el.scrollIntoView({ behavior: 'smooth', block: el.closest('.fixed') ? 'center' : 'nearest' });
        }
        return true;
      }
      return false;
    };

    tryAttach();
    const interval = setInterval(() => {
      attempts += 1;
      if (tryAttach() && attempts > 4) {
        clearInterval(interval);
      } else if (attempts > 20) {
        clearInterval(interval);
      }
    }, 140);

    return () => {
      clearInterval(interval);
      clearHighlights();
    };
  }, [currentStep?.id, currentStep?.targetSelector, accent.hex]);

  const prevOwner =
    activePresenter === 'team' && stepIndex > 0 && currentTour
      ? currentTour.steps[stepIndex - 1]?.owner
      : null;
  const isHandoff = activePresenter === 'team' && currentStep && prevOwner && prevOwner !== currentStep.owner;

  return (
    <>
      {/* Scoped CSS for Zero-Drift Element Highlight & Safe Scroll Margin */}
      <style>{`
        .bs-tour-highlight {
          outline: 2.5px solid var(--bs-tour-color, #0ea5e9) !important;
          outline-offset: 4px !important;
          box-shadow: 0 0 0 6px color-mix(in srgb, var(--bs-tour-color, #0ea5e9) 16%, transparent) !important;
          scroll-margin-top: 108px !important;
          scroll-margin-bottom: 24px !important;
        }
      `}</style>

      {/* SLIM TOP PRESENTER BAR (Hidden while active tour is running so it never clips under navbar or modals) */}
      {!activePresenter && !barCollapsed && (
        <div className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 pt-2.5">
          <div className="rounded-2xl liquid-glass px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
              <GraduationCap className="w-4 h-4 text-sky-500 shrink-0" />
              <span>Interactive Defense Walkthrough:</span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(['lordjay', 'christian', 'kylle', 'ryan', 'team'] as PresenterId[]).map((pid) => {
                const info = TOURS[pid];
                return (
                  <button
                    key={pid}
                    type="button"
                    data-tour-launcher={pid}
                    onClick={() => startPresenterTour(pid)}
                    className="px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 btn-tactile neu-pill text-slate-700 dark:text-slate-200 hover:text-sky-600 dark:hover:text-sky-300"
                  >
                    {pid === 'team' ? (
                      <Users className="w-3 h-3 shrink-0 text-amber-500" />
                    ) : (
                      <Play className="w-2.5 h-2.5 shrink-0 fill-current text-sky-500" />
                    )}
                    <span>{info.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setBarCollapsed(true)}
                className="px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                title="Hide bar"
              >
                Hide
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RE-OPEN PILL WHEN TOP BAR IS COLLAPSED & NO TOUR ACTIVE */}
      {barCollapsed && !activePresenter && typeof document !== 'undefined' && createPortal(
        <button
          type="button"
          onClick={() => setBarCollapsed(false)}
          className="fixed bottom-4 right-4 z-[10020] px-3.5 py-2 rounded-full bg-slate-900 dark:bg-sky-600 text-white font-bold text-xs shadow-xl flex items-center gap-1.5 btn-tactile"
        >
          <GraduationCap className="w-3.5 h-3.5" />
          <span>Walkthroughs</span>
        </button>,
        document.body
      )}

      {/* COMPACT, SOLID, DRAGGABLE PRESENTER COACH HUD (Always above z-[9999] modals!) */}
      {activePresenter && currentTour && currentStep && typeof document !== 'undefined' && createPortal(
        cardMinimized ? (
          <div
            className={`fixed bottom-4 ${dockSide === 'bottom-left' ? 'left-4' : 'right-4'} z-[10020] flex items-center gap-1.5 p-1.5 rounded-2xl bg-slate-900 text-white border border-slate-700 shadow-2xl`}
          >
            <button
              type="button"
              onClick={() => setCardMinimized(false)}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold flex items-center gap-1.5"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>{currentStep.owner} ({stepIndex + 1}/{currentTour.steps.length})</span>
            </button>
            <button type="button" onClick={handlePrev} disabled={stepIndex === 0} className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button type="button" onClick={handleNext} className="p-1.5 rounded-lg hover:bg-white/10">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div
            ref={hudRef}
            data-tour="coach-hud"
            style={
              dragPos
                ? { left: `${dragPos.x}px`, top: `${dragPos.y}px`, bottom: 'auto', right: 'auto' }
                : undefined
            }
            className={`fixed ${
              dragPos
                ? ''
                : `bottom-3 ${dockSide === 'bottom-left' ? 'left-3' : 'right-3'}`
            } z-[10020] w-[calc(100vw-1.5rem)] sm:w-[345px] max-h-[85dvh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-[0_24px_64px_-12px_rgba(15,23,42,0.55)] text-slate-900 dark:text-slate-100 overflow-hidden select-none`}
          >
            {/* Speaker Handoff Strip (Full Team mode only) */}
            {isHandoff && (
              <div className="px-3 py-1 bg-amber-500 text-white text-[11px] font-extrabold text-center shrink-0">
                Pass mic → {currentStep.owner}
              </div>
            )}

            {/* Row 1: Draggable Presenter Switcher Strip (Works even when modals are open!) */}
            <div
              onPointerDown={handleDragStart}
              className="px-2 py-1.5 bg-slate-900 text-white flex items-center justify-between gap-1 cursor-grab active:cursor-grabbing shrink-0"
              title="Drag to move card anywhere"
            >
              <div className="flex items-center gap-0.5">
                <GripHorizontal className="w-3 h-3 text-slate-400 shrink-0 mr-0.5" />
                {(['lordjay', 'christian', 'kylle', 'ryan', 'team'] as PresenterId[]).map((pid) => {
                  const info = TOURS[pid];
                  const isSel = activePresenter === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      data-tour-launcher={pid}
                      onClick={() => startPresenterTour(pid)}
                      className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-bold transition-all whitespace-nowrap ${
                        isSel
                          ? `bg-gradient-to-r ${info.pillGradient} text-white shadow-sm`
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {pid === 'team' ? 'All' : info.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-0.5 shrink-0 text-slate-400">
                <button
                  type="button"
                  onClick={() => {
                    setDockOverridden(true);
                    setDragPos(null);
                    setDockSide((d) => (d === 'bottom-right' ? 'bottom-left' : 'bottom-right'));
                  }}
                  className="p-1 rounded-md hover:text-white hover:bg-white/10"
                  title="Snap Left / Right corner"
                >
                  {dockSide === 'bottom-right' ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelRightClose className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setCardMinimized(true)}
                  className="p-1 rounded-md hover:text-white hover:bg-white/10"
                  title="Minimize"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={stopTour}
                  className="p-1 rounded-md hover:text-rose-400 hover:bg-white/10"
                  title="Exit walkthrough"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Thin Clickable Step Progress Segments */}
            <div className="px-3.5 pt-2.5 flex items-center gap-1 shrink-0">
              {currentTour.steps.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => runStep(activePresenter, idx)}
                  title={`${idx + 1}. ${s.title}`}
                  className={`h-1 rounded-full flex-1 transition-all ${
                    idx === stepIndex
                      ? accent.dot
                      : idx < stepIndex
                      ? 'bg-emerald-500/70'
                      : 'bg-slate-200 dark:bg-slate-700 hover:bg-slate-300'
                  }`}
                />
              ))}
            </div>

            {/* Compact & Informative Body */}
            <div className="px-3.5 py-2.5 space-y-2 text-xs select-text overflow-y-auto flex-1 min-h-0">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md ${accent.badge}`}>
                  {currentStep.tag}
                </span>
                <span className="text-[10px] font-mono font-bold text-slate-400">
                  Step {stepIndex + 1} / {currentTour.steps.length}
                </span>
              </div>

              <h4 className="font-extrabold text-[13.5px] text-slate-900 dark:text-white leading-snug">
                {currentStep.title}
              </h4>

              {/* 1-Line Live Demo Cue */}
              <p className={`text-[11.5px] font-semibold leading-snug ${accent.labelText}`}>
                → {currentStep.doThis}
              </p>

              {/* Structured Informative Facts (Bold Label + Concise Fact) */}
              <div className="space-y-1.5 pt-0.5">
                {currentStep.facts.map((f, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-[11.5px] leading-snug">
                    <span className={`w-1.5 h-1.5 rounded-full ${accent.dot} mt-1.5 shrink-0`} />
                    <span className="text-slate-700 dark:text-slate-300">
                      <strong className="font-bold text-slate-900 dark:text-white">{f.label}:</strong> {f.text}
                    </span>
                  </div>
                ))}
              </div>

              {/* Optional 1-Click Demo Action */}
              {currentStep.quickAction && (
                <button
                  type="button"
                  onClick={() => currentStep.quickAction?.run(bridgeRef.current)}
                  className={`w-full py-1.5 px-3 rounded-xl ${accent.btn} text-white font-bold text-[11.5px] flex items-center justify-center gap-1.5 shadow-sm btn-tactile mt-1`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{currentStep.quickAction.label}</span>
                </button>
              )}

              {/* Student-Friendly Deep Script Guide (How it works + Why + Spoken Script) */}
              {extraDrawer === 'script' && (
                <div className="mt-1.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 space-y-2.5 text-[11.5px] leading-relaxed">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-400 block mb-0.5">
                      1. How It Works (Simple Version)
                    </span>
                    <p className="text-slate-700 dark:text-slate-200">
                      {currentStep.script.howItWorks}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 block mb-0.5">
                      2. Why We Built It
                    </span>
                    <p className="text-slate-700 dark:text-slate-200">
                      {currentStep.script.whyWeBuiltIt}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 block mb-0.5">
                      3. What You Can Say to the Panel
                    </span>
                    <p className="text-slate-800 dark:text-slate-100 italic font-medium">
                      {currentStep.script.sayOutLoud}
                    </p>
                  </div>
                </div>
              )}

              {extraDrawer === 'qa' && (
                <div className="mt-1.5 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11.5px] text-emerald-900 dark:text-emerald-200 leading-relaxed">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block mb-0.5">
                    Likely Panel Question &amp; Simple Answer
                  </span>
                  <p>{currentStep.qaAnswer}</p>
                </div>
              )}
            </div>

            {/* Unified Clean Footer: Script/Q&A Chips + Back/Next */}
            <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setExtraDrawer((d) => (d === 'script' ? 'none' : 'script'))}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors ${
                    extraDrawer === 'script'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <MessageSquareQuote className="w-3 h-3" />
                  <span>Script</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExtraDrawer((d) => (d === 'qa' ? 'none' : 'qa'))}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors ${
                    extraDrawer === 'qa'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <HelpCircle className="w-3 h-3" />
                  <span>Q&amp;A</span>
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={stepIndex === 0 || transitioning}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-35 flex items-center"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={transitioning}
                  className={`px-3 py-1.5 rounded-lg ${accent.btn} text-white text-xs font-bold shadow-sm flex items-center gap-0.5 btn-tactile`}
                >
                  {stepIndex < currentTour.steps.length - 1 ? (
                    <>
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Done</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ),
        document.body
      )}
    </>
  );
};
