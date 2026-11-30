'use client';

import React, { createContext, useContext, useState } from 'react';
import { ChatMessage, GeminiContextPayload, SolutionProject, TargetAccount } from '@/types';

interface GeminiContextValue {
  isOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  contextPayload: GeminiContextPayload;
  setContextPayload: (payload: GeminiContextPayload) => void;
  askAboutAccount: (account: TargetAccount, initialPrompt?: string) => void;
  askAboutProject: (project: SolutionProject, initialPrompt?: string) => void;
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  pendingPrompt: string | null;
  clearPendingPrompt: () => void;
  clearChat: () => void;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Welcome to **Valupak Intelligence** — powered by Gemini. Select any **Target Account** or **Solution Project** in the header above to inject its full contact matrix, packaging opportunity, and next steps, or use one of the quick-prompt chips below.",
  createdAt: new Date().toISOString(),
};

const GeminiContext = createContext<GeminiContextValue | null>(null);

export function GeminiProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [contextPayload, setContextPayload] = useState<GeminiContextPayload>({ type: 'none' });
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const askAboutAccount = (account: TargetAccount, initialPrompt?: string) => {
    setContextPayload({
      type: 'account',
      id: account.id,
      label: account.companyName,
      account,
    });
    setIsOpen(true);
    if (initialPrompt) {
      setPendingPrompt(initialPrompt);
    }
  };

  const askAboutProject = (project: SolutionProject, initialPrompt?: string) => {
    setContextPayload({
      type: 'project',
      id: project.id,
      label: project.projectName,
      project,
    });
    setIsOpen(true);
    if (initialPrompt) {
      setPendingPrompt(initialPrompt);
    }
  };

  const clearChat = () => {
    setMessages([WELCOME_MESSAGE]);
  };

  return (
    <GeminiContext.Provider
      value={{
        isOpen,
        openDrawer: () => setIsOpen(true),
        closeDrawer: () => setIsOpen(false),
        toggleDrawer: () => setIsOpen((v) => !v),
        contextPayload,
        setContextPayload,
        askAboutAccount,
        askAboutProject,
        messages,
        setMessages,
        pendingPrompt,
        clearPendingPrompt: () => setPendingPrompt(null),
        clearChat,
      }}
    >
      {children}
    </GeminiContext.Provider>
  );
}

export function useGemini() {
  const ctx = useContext(GeminiContext);
  if (!ctx) throw new Error('useGemini must be used inside GeminiProvider');
  return ctx;
}
