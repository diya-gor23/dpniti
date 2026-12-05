import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ChatMessage {
  id: string;
  text: string;
  who: 'user' | 'bot';
  timestamp: string;
  traceId?: string;
  audioUrl?: string;
}

interface ChatState {
  messages: ChatMessage[];
  addMessage: (message: ChatMessage) => void;
  updateMessage: (id: string, changes: Partial<ChatMessage>) => void;
  resetMessages: (message: ChatMessage) => void;
}

const welcomeMessage: ChatMessage = {
  id: 'welcome',
  text: 'Hii i am DPniti! Ask me anything about students, faculty, timetables or subjects.',
  who: 'bot',
  timestamp: new Date().toISOString(),
};

const storageKey = 'dpniti_chat_messages';
const legacyConversation = localStorage.getItem(storageKey);
if (legacyConversation?.startsWith('[')) {
  try {
    const messages: unknown = JSON.parse(legacyConversation);
    if (Array.isArray(messages)) {
      localStorage.setItem(storageKey, JSON.stringify({ state: messages, version: 0 }));
    }
  } catch (cause) {
    console.error('Unable to migrate saved DPniti messages.', cause);
  }
}

export function clearChatHistory(): void {
  useChatStore.getState().resetMessages({
    ...welcomeMessage,
    timestamp: new Date().toISOString(),
    id: 'welcome',
  });
}

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      messages: [welcomeMessage],
      addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
      updateMessage: (id, changes) =>
        set((state) => ({
          messages: state.messages.map((message) =>
            message.id === id ? { ...message, ...changes } : message,
          ),
        })),
      resetMessages: (message) => set({ messages: [message] }),
    }),
    {
      name: storageKey,
      merge: (persisted, current) => {
        const migratedMessages = Array.isArray(persisted)
          ? persisted.flatMap((message: unknown) => {
            if (!message || typeof message !== 'object') return [];
            const value = message as Partial<ChatMessage>;
            if (typeof value.text !== 'string' || (value.who !== 'user' && value.who !== 'bot')) return [];
            return [{
              id: value.id || crypto.randomUUID(),
              text: value.text,
              who: value.who,
              timestamp: value.timestamp || new Date().toISOString(),
              traceId: value.traceId,
              audioUrl: undefined,
            }];
          })
          : undefined;
        const messages = migratedMessages ?? (persisted as Partial<ChatState> | undefined)?.messages;
        return {
          ...current,
          messages: Array.isArray(messages) ? messages : current.messages,
        };
      },
    },
  ),
);
