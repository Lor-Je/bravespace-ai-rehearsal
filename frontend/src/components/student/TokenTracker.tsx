import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../api/client';
import { PublicReportStatus, CaseMessage } from '../../types';
import {
  Search, Lock, CheckCircle2, MessageSquare, Send,
  AlertCircle, RefreshCw, UserPlus, X, ShieldCheck, Bot, Sparkles
} from 'lucide-react';
import { TypingIndicator } from '../common/TypingIndicator';
import { FormattedChatMessage } from '../common/FormattedChatMessage';

interface TokenTrackerProps {
  initialToken?: string;
  onNavigateToReport: () => void;
}

export const TokenTracker: React.FC<TokenTrackerProps> = ({
  initialToken = '',
}) => {
  const [tokenInput, setTokenInput] = useState(initialToken);
  const [statusData, setStatusData] = useState<PublicReportStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Chat message & typing states
  const [newMessage, setNewMessage] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [animatingMessageId, setAnimatingMessageId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Voluntary identity disclosure state
  const [showRevealModal, setShowRevealModal] = useState(false);
  const [revealName, setRevealName] = useState('');
  const [revealGradeSection, setRevealGradeSection] = useState('');
  const [revealContact, setRevealContact] = useState('');
  const [revealProtocol, setRevealProtocol] = useState('DISCREET_CALL_SLIP');
  const [revealNotes, setRevealNotes] = useState('');
  const [revealing, setRevealing] = useState(false);

  const handleRevealIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusData || !revealName.trim() || !revealGradeSection.trim()) return;
    setRevealing(true);
    try {
      await api.revealIdentity(statusData.anonymous_token, {
        revealed_name: revealName.trim(),
        revealed_grade_section: revealGradeSection.trim(),
        revealed_contact: revealContact.trim() || undefined,
        preferred_contact_method: revealProtocol,
        revealed_notes: revealNotes.trim() || undefined,
      });
      setShowRevealModal(false);
      await fetchStatus(statusData.anonymous_token);
      alert('Your identity has been safely disclosed to your guidance counselor under Data Privacy Act protection.');
    } catch (err: any) {
      alert(err.message || 'Failed to disclose identity.');
    } finally {
      setRevealing(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchStatus = async (token: string) => {
    if (!token.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getPublicStatus(token.trim());
      setStatusData(data);
    } catch (err: any) {
      setError(err.message || 'Tracking token not found. Please verify your token.');
      setStatusData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialToken) {
      setTokenInput(initialToken);
      fetchStatus(initialToken);
    }
  }, [initialToken]);

  useEffect(() => {
    const onTourCmd = (ev: Event) => {
      const detail = (ev as CustomEvent).detail || {};
      if (detail.action === 'tracker-load' && detail.token) {
        setTokenInput(detail.token);
        fetchStatus(detail.token);
        setShowRevealModal(!!detail.openReveal);
      } else if (detail.action === 'tracker-reveal-modal') {
        setShowRevealModal(!!detail.open);
      }
    };
    window.addEventListener('bravespace:tour-cmd', onTourCmd);
    return () => window.removeEventListener('bravespace:tour-cmd', onTourCmd);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchStatus(tokenInput);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !statusData) return;

    const outgoingText = newMessage.trim();
    const isAiActive = statusData.ai_chat_active !== false;

    const tempStudentMsg: CaseMessage = {
      message_id: Date.now(),
      sender_type: 'STUDENT',
      sender_name: 'You (Anonymous Student)',
      message_text: outgoingText,
      created_at: new Date().toISOString(),
    };

    setStatusData((prev) =>
      prev ? { ...prev, messages: [...prev.messages, tempStudentMsg] } : null
    );

    setNewMessage('');
    setSendingMsg(true);
    if (isAiActive) setIsAiThinking(true);
    setTimeout(scrollToBottom, 50);

    try {
      await api.sendStudentMessage(statusData.anonymous_token, outgoingText);
      const updatedData = await api.getPublicStatus(statusData.anonymous_token);
      if (updatedData && updatedData.messages.length > 0) {
        const lastMsg = updatedData.messages[updatedData.messages.length - 1];
        if (lastMsg.sender_type === 'AI') {
          setAnimatingMessageId(lastMsg.message_id);
        }
      }
      setStatusData(updatedData);
    } catch (err: any) {
      alert(err.message || 'Failed to send message.');
    } finally {
      setSendingMsg(false);
      setIsAiThinking(false);
      setTimeout(scrollToBottom, 100);
    }
  };

  const steps = [
    { key: 'REPORT_LODGED', label: 'Intake Lodged', desc: 'Secure & EXIF Purged' },
    { key: 'AI_TRIAGED', label: 'AI Triage', desc: 'Classification Done' },
    { key: 'PRE_CONFERENCE', label: 'Pre-Conference', desc: 'Safety Check' },
    { key: 'MEDIATION', label: 'Peace Circle', desc: 'Guided Dialogue' },
    { key: 'AGREEMENT_RESOLVED', label: 'Resolution', desc: 'Repair Compact' },
  ];

  const getStepStatus = (stepKey: string, currentStatus: string) => {
    const order = ['REPORT_LODGED', 'AI_TRIAGED', 'PRE_CONFERENCE', 'MEDIATION', 'AGREEMENT_RESOLVED'];
    const statusMap: Record<string, number> = {
      PENDING: 0,
      TRIAGED: 1,
      ASSIGNED: 1,
      ACTIVE: 1,
      PRE_CONFERENCE: 2,
      MEDIATION: 3,
      AGREEMENT_MONITORING: 3,
      RESOLVED: 4,
      CLOSED: 4,
    };
    const targetIdx = order.indexOf(stepKey);
    const currentIdx = statusMap[currentStatus] !== undefined ? statusMap[currentStatus] : 0;
    if (currentIdx > targetIdx) return 'completed';
    if (currentIdx === targetIdx) return 'current';
    return 'upcoming';
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5 sm:space-y-6 animate-fade-in pb-8">
      {/* Liquid Glass Token Lookup Card */}
      <div data-tour="tracker-search" className="relative overflow-hidden rounded-3xl liquid-glass p-6 sm:p-8 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-72 h-40 rounded-full bg-gradient-to-r from-sky-400/20 via-indigo-400/15 to-cyan-400/20 blur-3xl"
        />

        <div className="relative z-10">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center mx-auto mb-3.5 shadow-lg shadow-sky-500/25">
            <Search className="w-5 h-5" />
          </div>
          <h2 className="font-extrabold text-xl sm:text-2xl text-slate-900 dark:text-white tracking-tight">
            Anonymous Case Tracker
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1.5 leading-relaxed">
            Enter your tracking token to follow restorative progress and chat privately with your guidance counselor.
          </p>

          {/* Search Pill Bar */}
          <form onSubmit={handleSearch} className="mt-5 max-w-md mx-auto flex items-center gap-2 p-1.5 rounded-2xl neu-inset">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="e.g. BSA-2026-X8K92"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-transparent font-mono font-bold text-xs uppercase focus:outline-none text-slate-900 dark:text-white placeholder-slate-400"
              />
              <Lock className="w-3.5 h-3.5 text-sky-500 absolute left-3 top-3" />
            </div>

            <button
              type="submit"
              disabled={loading || !tokenInput.trim()}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs transition-all flex items-center gap-1.5 disabled:opacity-40 shadow-md shadow-sky-500/25 btn-tactile"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Track
            </button>
          </form>

          {/* Demo Tokens Quick Select */}
          <div className="mt-5 pt-4 border-t border-white/40 dark:border-white/10 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400 text-[11px] font-semibold">Quick Demo Cases:</span>
            {['BSA-2026-X8K92', 'BSA-2026-R4M17', 'BSA-2026-C9V33', 'BSA-2026-P2L88'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTokenInput(t);
                  fetchStatus(t);
                }}
                className="px-2.5 py-1 rounded-full neu-pill text-sky-700 dark:text-sky-300 font-mono font-bold text-[11px] transition-all btn-tactile"
              >
                {t}
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-4 max-w-md mx-auto p-3.5 rounded-2xl liquid-glass border-rose-400/60 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2 text-left">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* CASE STATUS DETAILS */}
      {statusData && (
        <div className="space-y-5 animate-fade-in">
          {/* Main Case Status Card */}
          <div data-tour="tracker-progress" className="rounded-3xl liquid-glass p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-white/40 dark:border-white/10 gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-full neu-pill text-sky-700 dark:text-sky-300">
                    {statusData.anonymous_token}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Lodged {new Date(statusData.created_at).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white leading-tight">
                  {statusData.bullying_type} Bullying Incident • {statusData.location}
                </h3>
              </div>

              <span
                className={`self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold border shrink-0 ${
                  statusData.status === 'RESOLVED'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                    : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/40'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusData.status === 'RESOLVED' ? 'bg-emerald-500' : 'bg-sky-500 animate-pulse'}`} />
                {statusData.status.replace(/_/g, ' ')}
              </span>
            </div>

            {/* Metadata Summary Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl neu-card">
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Institution</span>
                <span className="font-bold text-slate-900 dark:text-white mt-1 block truncate">
                  {statusData.school_name}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl neu-card">
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Typology</span>
                <span className="font-bold text-sky-600 dark:text-sky-400 mt-1 block">
                  {statusData.bullying_type}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl neu-card">
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Location</span>
                <span className="font-bold text-slate-900 dark:text-white mt-1 block truncate">
                  {statusData.location}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl neu-card">
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Counselor</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 mt-1 block truncate">
                  {statusData.assigned_counselor_name || 'Guidance Desk'}
                </span>
              </div>
            </div>

            {/* Restorative Justice Pipeline Stepper */}
            <div className="pt-3 border-t border-white/40 dark:border-white/10 space-y-3">
              <span className="text-[11px] font-extrabold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
                Restorative Justice Progress
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
                {steps.map((s, idx) => {
                  const state = getStepStatus(s.key, statusData.status);
                  return (
                    <div
                      key={s.key}
                      className={`p-3 rounded-2xl transition-all ${
                        state === 'completed'
                          ? 'liquid-glass border-emerald-400/50 text-emerald-800 dark:text-emerald-200'
                          : state === 'current'
                          ? 'liquid-glass border-sky-400/60 text-sky-800 dark:text-sky-200 font-bold'
                          : 'neu-inset text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-0.5">
                        {state === 'completed' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        ) : state === 'current' ? (
                          <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse shrink-0" />
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600 shrink-0" />
                        )}
                        <span className="font-bold truncate text-[11px]">
                          {idx + 1}. {s.label}
                        </span>
                      </div>
                      <p className="text-[10px] opacity-80 leading-snug">
                        {s.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Voluntary Identity Disclosure Card */}
          <div data-tour="tracker-reveal" className="rounded-3xl liquid-glass p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-md">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                  {statusData.is_identity_revealed
                    ? 'Identity Confidentially Disclosed'
                    : 'Voluntary Identity Disclosure'}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {statusData.is_identity_revealed
                    ? `Your counselor received your details under '${statusData.preferred_contact_method || 'Discreet Call-Slip'}' protocol.`
                    : 'Stay 100% anonymous, or voluntarily share your details with your counselor when ready.'}
                </p>
              </div>
            </div>

            {!statusData.is_identity_revealed && (
              <button
                type="button"
                onClick={() => setShowRevealModal(true)}
                className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-bold text-xs transition-all shrink-0 self-start sm:self-center shadow-md shadow-indigo-500/25 btn-tactile"
              >
                Reveal Identity
              </button>
            )}
          </div>

          {/* 2-Way Encrypted Confidential Guidance Feed */}
          <div data-tour="tracker-chat" className="rounded-3xl liquid-glass p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/40 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                    Confidential Guidance Feed
                  </h4>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Direct 2-way support • Counselor &amp; AI Companion
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Protected Channel
              </span>
            </div>

            {/* Recessed Liquid Glass Message Stream */}
            <div className="p-4 rounded-2xl neu-inset space-y-3.5 max-h-96 overflow-y-auto">
              {statusData.messages.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <Sparkles className="w-5 h-5 text-sky-500 mx-auto" />
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    No messages yet. Send a confidential note below to connect with support.
                  </p>
                </div>
              ) : (
                statusData.messages.map((msg) => {
                  const isStudent = msg.sender_type === 'STUDENT';
                  const isAI = msg.sender_type === 'AI';

                  return (
                    <div
                      key={msg.message_id}
                      className={`flex flex-col ${isStudent ? 'items-end' : 'items-start'} animate-message-pop`}
                    >
                      <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-slate-500 dark:text-slate-400">
                        {isAI && <Bot className="w-3 h-3 text-emerald-500" />}
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                          {isStudent ? 'You' : isAI ? 'BraveSpace AI' : msg.sender_name}
                        </span>
                        <span>•</span>
                        <span className="font-mono text-[10px]">
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div
                        className={`p-3.5 rounded-2xl max-w-[85%] sm:max-w-lg text-xs leading-relaxed ${
                          isStudent
                            ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white rounded-tr-sm shadow-lg shadow-sky-500/20'
                            : isAI
                            ? 'liquid-glass border-emerald-400/50 text-slate-900 dark:text-slate-100 rounded-tl-sm'
                            : 'neu-card text-slate-900 dark:text-slate-100 rounded-tl-sm'
                        }`}
                      >
                        <FormattedChatMessage
                          text={msg.message_text}
                          isAI={isAI}
                          isStudent={isStudent}
                          isCounselor={false}
                          isTyping={animatingMessageId === msg.message_id}
                          onComplete={() => setAnimatingMessageId(null)}
                        />
                      </div>
                    </div>
                  );
                })
              )}
              {isAiThinking && (
                <div className="flex items-start">
                  <div className="px-3.5 py-2.5 rounded-2xl liquid-glass">
                    <TypingIndicator />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Floating Liquid Glass Reply Composer */}
            <form onSubmit={handleSendMessage} className="flex items-center gap-2 p-1.5 rounded-2xl neu-inset">
              <input
                type="text"
                placeholder="Type a confidential message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-transparent text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sendingMsg || !newMessage.trim()}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs transition-all flex items-center gap-1.5 disabled:opacity-40 shadow-md shadow-sky-500/25 btn-tactile"
              >
                {sendingMsg ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Portaled Liquid Glass Voluntary Identity Disclosure Modal */}
      {showRevealModal &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-950/60 backdrop-blur-lg flex items-center justify-center p-3 sm:p-4 animate-backdrop overflow-y-auto">
            <div className="relative w-full max-w-md my-auto rounded-3xl liquid-glass shadow-[0_32px_90px_-16px_rgba(15,23,42,0.45)] p-6 space-y-4 text-xs text-slate-900 dark:text-slate-100 animate-modal-pop">
              <div className="flex items-center justify-between pb-3 border-b border-white/50 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-md shrink-0">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-extrabold text-sm block leading-tight">Disclose Identity Confidentially</span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">RA 10173 protected • Counselor-only</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRevealModal(false)}
                  className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-500 hover:text-rose-600 transition-colors btn-tactile"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Only your assigned guidance counselor will view this. Peers and respondents are never informed.
              </p>

              <form onSubmit={handleRevealIdentity} className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Juan Dela Cruz"
                    value={revealName}
                    onChange={(e) => setRevealName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 focus:outline-none focus:ring-2 focus:ring-indigo-400/50"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Grade Level &amp; Section</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Grade 11 STEM - Curie"
                    value={revealGradeSection}
                    onChange={(e) => setRevealGradeSection(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/50 dark:bg-slate-900/50 focus:outline-none focus:ring-2 focus:ring-indigo-400/50"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Preferred Discreet Meeting Method</label>
                  <select
                    value={revealProtocol}
                    onChange={(e) => setRevealProtocol(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl neu-inset bg-white/60 dark:bg-slate-900/60 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-400/50"
                  >
                    <option value="DISCREET_CALL_SLIP">Discreet Call-Slip (3 peers called so no one suspects)</option>
                    <option value="PRIVATE_SIDE_ROOM">Private Annex Room (Side stairs entrance)</option>
                    <option value="DIRECT_COUNSELOR">Direct Guidance Office Meeting</option>
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-white/40 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setShowRevealModal(false)}
                    className="px-4 py-2 rounded-xl neu-pill text-slate-600 dark:text-slate-300 font-bold btn-tactile"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={revealing || !revealName.trim() || !revealGradeSection.trim()}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-bold shadow-md transition-all btn-tactile"
                  >
                    {revealing ? 'Disclosing...' : 'Confirm'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
