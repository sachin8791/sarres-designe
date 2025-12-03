import { create } from 'zustand';
import { CustomerSession, VirtualTryOnResult } from '@/types';

interface SessionStore {
  sessions: CustomerSession[];
  activeSessionId: string | null;

  // Session management
  createSession: (name: string) => string;
  switchSession: (sessionId: string) => void;
  closeSession: (sessionId: string) => void;
  updateSessionName: (sessionId: string, name: string) => void;

  // Image management
  addModelImages: (sessionId: string, images: File[]) => void;
  removeModelImage: (sessionId: string, imageIndex: number) => void;
  addSareeImages: (sessionId: string, images: File[]) => void;
  removeSareeImage: (sessionId: string, imageIndex: number) => void;

  // Results management
  addResults: (sessionId: string, results: VirtualTryOnResult[]) => void;
  clearResults: (sessionId: string) => void;

  // Getters
  getActiveSession: () => CustomerSession | null;
  getSession: (sessionId: string) => CustomerSession | null;
}

export const useSessionStore = create<SessionStore>((set, get) => ({
  sessions: [],
  activeSessionId: null,

  createSession: (name: string) => {
    const id = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newSession: CustomerSession = {
      id,
      name,
      createdAt: new Date(),
      modelImages: [],
      sareeImages: [],
      results: [],
      isActive: true,
    };

    set((state) => ({
      sessions: [...state.sessions, newSession],
      activeSessionId: id,
    }));

    return id;
  },

  switchSession: (sessionId: string) => {
    set({ activeSessionId: sessionId });
  },

  closeSession: (sessionId: string) => {
    set((state) => ({
      sessions: state.sessions.filter(s => s.id !== sessionId),
      activeSessionId: state.activeSessionId === sessionId
        ? (state.sessions.find(s => s.id !== sessionId)?.id || null)
        : state.activeSessionId,
    }));
  },

  updateSessionName: (sessionId: string, name: string) => {
    set((state) => ({
      sessions: state.sessions.map(s =>
        s.id === sessionId ? { ...s, name } : s
      ),
    }));
  },

  addModelImages: (sessionId: string, images: File[]) => {
    set((state) => ({
      sessions: state.sessions.map(s =>
        s.id === sessionId
          ? { ...s, modelImages: [...s.modelImages, ...images].slice(0, 3) } // Max 3 model images
          : s
      ),
    }));
  },

  removeModelImage: (sessionId: string, imageIndex: number) => {
    set((state) => ({
      sessions: state.sessions.map(s =>
        s.id === sessionId
          ? { ...s, modelImages: s.modelImages.filter((_, i) => i !== imageIndex) }
          : s
      ),
    }));
  },

  addSareeImages: (sessionId: string, images: File[]) => {
    set((state) => ({
      sessions: state.sessions.map(s =>
        s.id === sessionId
          ? { ...s, sareeImages: [...s.sareeImages, ...images].slice(0, 10) } // Max 10 saree images
          : s
      ),
    }));
  },

  removeSareeImage: (sessionId: string, imageIndex: number) => {
    set((state) => ({
      sessions: state.sessions.map(s =>
        s.id === sessionId
          ? { ...s, sareeImages: s.sareeImages.filter((_, i) => i !== imageIndex) }
          : s
      ),
    }));
  },

  addResults: (sessionId: string, results: VirtualTryOnResult[]) => {
    set((state) => ({
      sessions: state.sessions.map(s =>
        s.id === sessionId
          ? { ...s, results: [...s.results, ...results] }
          : s
      ),
    }));
  },

  clearResults: (sessionId: string) => {
    set((state) => ({
      sessions: state.sessions.map(s =>
        s.id === sessionId
          ? { ...s, results: [] }
          : s
      ),
    }));
  },

  getActiveSession: () => {
    const { sessions, activeSessionId } = get();
    return sessions.find(s => s.id === activeSessionId) || null;
  },

  getSession: (sessionId: string) => {
    return get().sessions.find(s => s.id === sessionId) || null;
  },
}));
