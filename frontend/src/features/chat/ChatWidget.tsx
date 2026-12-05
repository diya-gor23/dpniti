import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { chatbotUrl } from '../auth/auth-api';
import { useAuth } from '../auth/AuthProvider';
import { useChatStore, type ChatMessage } from './chat-store';
import { FacultyDataEditor } from './FacultyDataEditor';

interface ChatReply {
  reply: string;
  trace_id?: string;
}

function makeMessage(text: string, who: ChatMessage['who'], traceId?: string): ChatMessage {
  return {
    id: crypto.randomUUID(),
    text,
    who,
    timestamp: new Date().toISOString(),
    traceId,
  };
}

function timeLabel(value: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value));
}

export function ChatWidget() {
  const { user } = useAuth();
  const messages = useChatStore((state) => state.messages);
  const addMessage = useChatStore((state) => state.addMessage);
  const updateMessage = useChatStore((state) => state.updateMessage);
  const resetMessages = useChatStore((state) => state.resetMessages);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [recording, setRecording] = useState(false);
  const [actionError, setActionError] = useState('');
  const [editing, setEditing] = useState(false);
  const [ratingFor, setRatingFor] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speechPaused, setSpeechPaused] = useState(false);
  const [sessionId] = useState(() => `dpniti_${Math.random().toString(36).slice(2)}`);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audioUrlsRef = useRef<string[]>([]);

  const sendMutation = useMutation({
    mutationFn: async ({ text, controller, requestId }: {
      text: string;
      controller: AbortController;
      requestId: string;
    }) => {
      const response = await fetch(`${chatbotUrl()}/chat`, {
        method: 'POST',
        credentials: 'include',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          session_id: sessionId,
          request_id: requestId,
          user_name: user?.name ?? null,
          role: user?.role ?? null,
          batch: localStorage.getItem('batch'),
          allowed_sem: user?.allowed_sem ? Number(user.allowed_sem) : null,
        }),
      });
      const data = (await response.json()) as Partial<ChatReply> & { detail?: string };
      if (!response.ok || typeof data.reply !== 'string') {
        throw new Error(data.detail || 'Could not reach the DPniti assistant.');
      }
      return data;
    },
    onSuccess: (data) => {
      addMessage(makeMessage(data.reply!, 'bot', data.trace_id));
    },
    onError: (cause) => {
      if (cause instanceof DOMException && cause.name === 'AbortError') return;
      addMessage(makeMessage(
        cause instanceof Error ? cause.message : 'Could not reach the DPniti assistant.',
        'bot',
      ));
    },
    onSettled: () => {
      abortRef.current = null;
      requestIdRef.current = null;
    },
  });

  useEffect(() => {
    if (open && bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, open]);

  useEffect(() => () => {
    abortRef.current?.abort();
    if (utteranceRef.current) window.speechSynthesis?.cancel();
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
    audioUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function send(text: string, existingMessageId?: string): void {
    const trimmed = text.trim();
    if (!trimmed || sendMutation.isPending) return;
    if (existingMessageId) updateMessage(existingMessageId, { text: trimmed });
    else addMessage(makeMessage(trimmed, 'user'));
    setDraft('');
    const controller = new AbortController();
    const requestId = crypto.randomUUID();
    abortRef.current = controller;
    requestIdRef.current = requestId;
    sendMutation.mutate({ text: trimmed, controller, requestId });
  }

  function submitMessage(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    send(draft);
  }

  async function cancelResponse(): Promise<void> {
    const requestId = requestIdRef.current;
    abortRef.current?.abort();
    if (!requestId) return;
    try {
      await fetch(`${chatbotUrl()}/cancel`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId, request_id: requestId }),
        keepalive: true,
      });
    } catch (cause) {
      console.error('Unable to cancel chatbot generation.', cause);
    }
  }

  async function resetConversation(): Promise<void> {
    setActionError('');
    if (sendMutation.isPending) await cancelResponse();
    resetMessages(makeMessage('Chat reset! How can I help you?', 'bot'));
    try {
      const response = await fetch(`${chatbotUrl()}/reset`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId }),
      });
      if (!response.ok) throw new Error('Unable to reset the chat.');
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Unable to reset the chat.');
    }
  }

  async function rateResponse(message: ChatMessage, rating: 'good' | 'bad'): Promise<void> {
    if (!message.traceId) return;
    setRatingFor(message.id);
    try {
      const response = await fetch(`${chatbotUrl()}/feedback`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trace_id: message.traceId, rating }),
      });
      if (!response.ok) throw new Error('Unable to save feedback.');
      setRatingFor(null);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Unable to save feedback.');
      setRatingFor(null);
    }
  }

  function speak(message: ChatMessage): void {
    if (!('speechSynthesis' in window)) {
      setActionError('Speech playback is not supported by this browser.');
      return;
    }
    if (utteranceRef.current && speakingId === message.id) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        setSpeechPaused(false);
      } else {
        window.speechSynthesis.pause();
        setSpeechPaused(true);
      }
      return;
    }
    if (utteranceRef.current) {
      window.speechSynthesis.cancel();
      utteranceRef.current = null;
    }
    const utterance = new SpeechSynthesisUtterance(message.text);
    utterance.onend = () => {
      utteranceRef.current = null;
      setSpeakingId(null);
      setSpeechPaused(false);
    };
    utteranceRef.current = utterance;
    setSpeakingId(message.id);
    setSpeechPaused(false);
    window.speechSynthesis.speak(utterance);
  }

  async function copyText(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setActionError('');
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Unable to copy the message.');
    }
  }

  async function transcribeAudio(blob: Blob): Promise<void> {
    const audioUrl = URL.createObjectURL(blob);
    audioUrlsRef.current.push(audioUrl);
    const voiceMessage = { ...makeMessage('Transcribing voice message…', 'user'), audioUrl };
    addMessage(voiceMessage);
    try {
      const form = new FormData();
      form.append('audio', blob, 'voice.webm');
      const response = await fetch(`${chatbotUrl()}/transcribe`, {
        method: 'POST',
        credentials: 'include',
        body: form,
      });
      const data = (await response.json()) as { text?: string; detail?: string };
      if (!response.ok || !data.text) throw new Error(data.detail || 'Could not transcribe. Try again.');
      updateMessage(voiceMessage.id, { text: data.text });
      send(data.text, voiceMessage.id);
    } catch (cause) {
      updateMessage(voiceMessage.id, {
        text: cause instanceof Error ? cause.message : 'Could not transcribe. Try again.',
      });
    }
  }

  async function toggleRecording(): Promise<void> {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    setActionError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        void transcribeAudio(new Blob(chunksRef.current, { type: recorder.mimeType }));
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Microphone access denied or unavailable.');
    }
  }

  return (
    <div className="dpniti-widget-root">
      {!open && (
        <div className="dpniti-fab-wrap">
          <button className="dpniti-prompt" onClick={() => setOpen(true)} type="button">
            Hii i am DPniti how may i help you ?
          </button>
          <button
            aria-label="Open DPniti assistant"
            className="dpniti-fab"
            onClick={() => setOpen(true)}
            type="button"
          >
            <img src="/images/extra/dp.jpeg" alt="DPniti assistant" />
          </button>
        </div>
      )}
      <section aria-label="DPniti assistant" className={`dpniti-chat-panel${open ? ' open' : ''}`}>
        <header className="dpniti-chat-header">
          <img className="dpniti-header-avatar" src="/images/extra/dp.jpeg" alt="DPniti" />
          <div className="dpniti-header-info">
            <div className="dpniti-chat-title">DPniti</div>
            <div className="dpniti-header-status">● Online</div>
          </div>
          <div className="dpniti-header-btns">
            {user?.role === 'faculty' && (
              <button
                aria-label="Edit my data"
                className="dpniti-edit-open"
                onClick={() => setEditing(true)}
                title="Edit my data"
                type="button"
              >✎</button>
            )}
            <button className="dpniti-reset-btn" title="Reset chat" onClick={() => void resetConversation()} type="button">↺</button>
            <button aria-label="Minimize chat" className="dpniti-minimize" onClick={() => setOpen(false)} type="button">×</button>
          </div>
        </header>
        <div aria-live="polite" className="dpniti-chat-body" ref={bodyRef}>
          {messages.map((message) => (
            <div className={`dpniti-msg ${message.who}`} key={message.id}>
              <span className="dpniti-msg-content">{message.text}</span>
              <span className="dpniti-msg-time">{timeLabel(message.timestamp)}</span>
              {message.who === 'user' ? (
                <div className="dpniti-user-actions">
                  <button
                    aria-label="Copy question"
                    className="dpniti-action-btn"
                    onClick={() => void copyText(message.text)}
                    title="Copy"
                    type="button"
                  >⧉</button>
                </div>
              ) : (
                <div className="dpniti-response-actions">
                  <button
                    aria-label="Copy answer"
                    className="dpniti-action-btn"
                    onClick={() => void copyText(message.text)}
                    title="Copy"
                    type="button"
                  >⧉</button>
                  {message.traceId && (
                    <div className="dpniti-rating-wrap">
                      <button
                        aria-label="Rate answer"
                        className="dpniti-action-btn"
                        onClick={() => setRatingFor(ratingFor === message.id ? null : message.id)}
                        title="Rate answer"
                        type="button"
                      >👍</button>
                      {ratingFor === message.id && (
                        <div className="dpniti-rating-menu open">
                          <button className="dpniti-rating-option" onClick={() => void rateResponse(message, 'good')} type="button">Good response</button>
                          <button className="dpniti-rating-option" onClick={() => void rateResponse(message, 'bad')} type="button">Bad response</button>
                        </div>
                      )}
                    </div>
                  )}
                  <button
                    aria-label="Play answer as speech"
                    className="dpniti-action-btn dpniti-speak-btn"
                    onClick={() => speak(message)}
                    title="Speaker"
                    type="button"
                  >{speakingId === message.id && !speechPaused ? '⏸' : '◖))'}</button>
                </div>
              )}
              {message.audioUrl && <audio aria-label="Recorded voice message" controls src={message.audioUrl} />}
            </div>
          ))}
          {sendMutation.isPending && <div className="dpniti-msg bot typing">DPniti is thinking…</div>}
        </div>
        <div className="dpniti-disclaimer">DPniti can make mistakes. Check important info.</div>
        {actionError && <p className="chat-action-error" role="alert">{actionError}</p>}
        <form className="dpniti-chat-input" onSubmit={submitMessage}>
          <input
            aria-label="Type your message"
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Type your message..."
            ref={inputRef}
            value={draft}
          />
          <button
            aria-label={recording ? 'Stop recording' : 'Record voice message'}
            className={`dpniti-mic-btn${recording ? ' recording' : ''}`}
            onClick={() => void toggleRecording()}
            title="Microphone"
            type="button"
          >{recording ? '⏹' : '🎙'}</button>
          <button
            aria-label={sendMutation.isPending ? 'Stop generating response' : 'Send message'}
            className={`dpniti-send-btn${sendMutation.isPending ? ' generating' : ''}`}
            onClick={sendMutation.isPending ? () => void cancelResponse() : undefined}
            title={sendMutation.isPending ? 'Stop generating response' : 'Send'}
            type={sendMutation.isPending ? 'button' : 'submit'}
          >{sendMutation.isPending ? '■' : '➤'}</button>
        </form>
        {editing && <FacultyDataEditor onClose={() => setEditing(false)} />}
      </section>
    </div>
  );
}
