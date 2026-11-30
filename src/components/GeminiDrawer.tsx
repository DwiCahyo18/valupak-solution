'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Sparkles,
  Send,
  Copy,
  Check,
  Trash2,
  Building2,
  Briefcase,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useGemini } from '@/context/GeminiContext';
import { useAppData } from '@/context/AppDataContext';
import { ChatMessage } from '@/types';

const QUICK_PROMPTS = [
  'Draft Procurement Outreach Email',
  'Identify Packaging Cost-Saving Angles',
  'Prepare Discovery Meeting Questions',
  'Summarize Account Strategy',
];

function renderMarkdownLite(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;

        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={i} className="font-bold text-slate-900 text-xs uppercase tracking-wide pt-2">
              {trimmed.slice(4)}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={i} className="font-bold text-slate-900 text-sm pt-2">
              {trimmed.slice(3)}
            </h3>
          );
        }

        const formatInline = (str: string) => {
          const parts = str.split(/(\*\*[^*]+\*\*)/g);
          return parts.map((part, idx) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return (
                <strong key={idx} className="font-semibold text-slate-900">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            return <React.Fragment key={idx}>{part}</React.Fragment>;
          });
        };

        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="text-emerald-600 font-bold shrink-0">•</span>
              <span>{formatInline(trimmed.slice(2))}</span>
            </div>
          );
        }

        return <p key={i}>{formatInline(trimmed)}</p>;
      })}
    </div>
  );
}

export function GeminiDrawer() {
  const {
    isOpen,
    closeDrawer,
    contextPayload,
    setContextPayload,
    messages,
    setMessages,
    pendingPrompt,
    clearPendingPrompt,
    clearChat,
  } = useGemini();
  const { accounts, projects } = useAppData();

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, isOpen]);

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setSending(true);

    try {
      // Keep the latest live version of selected account/project
      let freshContext = contextPayload;
      if (contextPayload.type === 'account' && contextPayload.id) {
        const latestAcc = accounts.find((a) => a.id === contextPayload.id);
        if (latestAcc) {
          freshContext = {
            type: 'account',
            id: latestAcc.id,
            label: latestAcc.companyName,
            account: latestAcc,
          };
        }
      } else if (contextPayload.type === 'project' && contextPayload.id) {
        const latestProj = projects.find((p) => p.id === contextPayload.id);
        if (latestProj) {
          freshContext = {
            type: 'project',
            id: latestProj.id,
            label: latestProj.projectName,
            project: latestProj,
          };
        }
      }

      const apiHistory = nextMessages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiHistory,
          context: freshContext,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: `⚠️ **Gemini API Notice:** ${data.error || 'Request failed.'}`,
            createdAt: new Date().toISOString(),
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            role: 'assistant',
            content: data.reply,
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            '⚠️ Unable to reach `/api/gemini`. Please verify the server is running and `GEMINI_API_KEY` is configured in `.env.local`.',
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (isOpen && pendingPrompt) {
      const p = pendingPrompt;
      clearPendingPrompt();
      sendMessage(p);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, pendingPrompt]);

  const handleContextChange = (value: string) => {
    if (value === 'none') {
      setContextPayload({ type: 'none' });
      return;
    }
    if (value.startsWith('account:')) {
      const id = value.replace('account:', '');
      const acc = accounts.find((a) => a.id === id);
      if (acc) {
        setContextPayload({ type: 'account', id: acc.id, label: acc.companyName, account: acc });
      }
      return;
    }
    if (value.startsWith('project:')) {
      const id = value.replace('project:', '');
      const proj = projects.find((p) => p.id === id);
      if (proj) {
        setContextPayload({ type: 'project', id: proj.id, label: proj.projectName, project: proj });
      }
    }
  };

  const selectedValue =
    contextPayload.type === 'account' && contextPayload.id
      ? `account:${contextPayload.id}`
      : contextPayload.type === 'project' && contextPayload.id
        ? `project:${contextPayload.id}`
        : 'none';

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Subtle backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px] transition-opacity"
        onClick={closeDrawer}
      />

      {/* Slide-over panel */}
      <aside className="relative z-10 w-full max-w-lg bg-white h-full shadow-drawer border-l border-slate-200 flex flex-col">
        {/* Top Navy Header */}
        <div className="bg-gradient-to-r from-[#0B162C] via-[#10203E] to-[#0B302C] text-white px-5 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-emerald-300" />
              </div>
              <div>
                <h2 className="text-sm font-bold tracking-tight flex items-center gap-2">
                  Gemini Packaging Intelligence
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 border border-emerald-400/30">
                    Valupak AI
                  </span>
                </h2>
                <p className="text-[11px] text-slate-300">
                  FMCG Value-Engineering &amp; B2B Commercial Strategist
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={clearChat}
                title="Clear conversation"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                onClick={closeDrawer}
                title="Close panel"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Context Injection Selector */}
          <div className="mt-3.5">
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-200/90 mb-1">
              Inject Context (Target Account or Solution Project)
            </label>
            <select
              value={selectedValue}
              onChange={(e) => handleContextChange(e.target.value)}
              className="w-full rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-400"
            >
              <option value="none" className="text-slate-900">
                General PT Valupak Packaging Strategy (No Specific Record)
              </option>
              <optgroup label="Target Accounts" className="text-slate-900">
                {accounts.map((a) => (
                  <option key={a.id} value={`account:${a.id}`} className="text-slate-900">
                    #{a.no} {a.companyName} — {a.industry}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Solution Projects" className="text-slate-900">
                {projects.map((p) => (
                  <option key={p.id} value={`project:${p.id}`} className="text-slate-900">
                    [Project] {p.projectName} ({p.clientCompanyName})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Active Context Pill */}
          {contextPayload.type !== 'none' && (
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg bg-emerald-500/15 border border-emerald-400/25 px-3 py-1.5 text-[11px] text-emerald-100">
              <div className="flex items-center gap-2 min-w-0">
                {contextPayload.type === 'account' ? (
                  <Building2 className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                ) : (
                  <Briefcase className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                )}
                <span className="truncate font-medium">
                  Context active: <strong>{contextPayload.label}</strong>
                </span>
              </div>
              <button
                onClick={() => setContextPayload({ type: 'none' })}
                className="text-emerald-200 hover:text-white text-[10px] underline shrink-0"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/70">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 shadow-xs ${
                    isUser
                      ? 'bg-slate-900 text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-slate-700 rounded-bl-sm'
                  }`}
                >
                  {isUser ? (
                    <p className="text-[13px] leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div>
                      {renderMarkdownLite(msg.content)}
                      {msg.id !== 'welcome' && (
                        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-[10px] text-slate-400">
                            PT Valupak AI Strategist
                          </span>
                          <button
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-emerald-700 transition"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex justify-start">
              <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-2.5 text-xs text-slate-600 shadow-xs">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                Analyzing packaging specs &amp; commercial context...
              </div>
            </div>
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* Quick-Prompt Chips & Input Bar */}
        <div className="border-t border-slate-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(chip)}
                className="text-[11px] font-medium px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100 hover:border-emerald-300 disabled:opacity-50 transition text-left"
              >
                {chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-end gap-2"
          >
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              placeholder={
                contextPayload.label
                  ? `Ask Gemini about ${contextPayload.label}...`
                  : 'Ask about BCT/ECT optimization, PET lightweighting, or outreach...'
              }
              className="flex-1 resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="h-11 w-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center hover:bg-emerald-700 disabled:opacity-50 transition shrink-0 shadow-sm"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>

          <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
            <AlertCircle className="h-3 w-3 shrink-0" />
            <span>
              Secured via server-side <code className="text-slate-500">/api/gemini</code> route. API
              key is never exposed to clients.
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
