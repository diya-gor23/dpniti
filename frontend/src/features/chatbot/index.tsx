import { useEffect, useRef, useState } from 'react';
import { useAuthStore } from '../auth/authStore';
import '../../../dpniti-widget.css';
import '../../../dpniti-edit.css';

declare global {
  interface Window {
    CONFIG?: {
      BACKEND_URL?: string;
      PYTHON_API_URL?: string;
      CHATBOT_URL?: string;
    };
  }
}

type ChatMessage = {
  id: string;
  text: string;
  who: 'user' | 'bot';
  timestamp: string;
  traceId?: string;
  voiceUrl?: string;
  isTyping?: boolean;
};

type EditMenu = 'menu' | 'loading' | 'lectures' | 'profile' | 'form' | 'confirm' | 'done';
type EditData = {
  faculty: Record<string, string>;
  faculty_fields: string[];
  timetable: Array<Record<string, string | number>>;
  timetable_fields: string[];
};

const CHAT_STORAGE_KEY = 'dpniti_chat_messages';
const SESSION_ID = 'dpniti_' + Math.random().toString(36).slice(2);

const config = window.CONFIG;
const PYTHON_API_URL = config?.PYTHON_API_URL ?? '';
const BACKEND = config?.BACKEND_URL ?? '';
const CHATBOT = config?.CHATBOT_URL || config?.PYTHON_API_URL || '';
const EDIT_API = CHATBOT + '/chat/faculty-edit';

const LABELS: Record<string, string> = {
  name: 'Name', email: 'Email', phone: 'Phone', cabin: 'Cabin', designation: 'Designation',
  qualification: 'Qualification', phd_subject: 'PhD subject', college: 'College',
  research_interest: 'Research interest', day_of_week: 'Day', start_time: 'Start time',
  end_time: 'End time', subject: 'Subject', division: 'Division', group_name: 'Group',
  classroom: 'Room', semester: 'Semester',
};

function formatISTTime(timestamp: string) {
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata',
  }).format(new Date(timestamp));
}

function apiErrorMessage(data: unknown, status: number) {
  if (data && typeof data === 'object') {
    const value = data as Record<string, unknown>;
    const detail = value.detail !== undefined ? value.detail : value.message;
    if (typeof detail === 'string' && detail.trim()) return detail;
    if (Array.isArray(detail)) {
      const messages = detail.map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object' && typeof (item as Record<string, unknown>).msg === 'string') {
          return (item as Record<string, string>).msg;
        }
        return '';
      }).filter(Boolean);
      if (messages.length) return messages.join(' ');
    }
  }
  return `Request failed (${status}).`;
}

async function api(path: string, options: RequestInit = {}) {
  const response = await fetch(path, { credentials: 'include', ...options });
  let data: unknown = {};
  try { data = await response.json(); } catch { /* non-JSON error */ }
  if (!response.ok) throw new Error(apiErrorMessage(data, response.status));
  return data as Record<string, unknown>;
}

function MicrophoneIcon({ stop = false }: { stop?: boolean }) {
  if (stop) return <span aria-hidden="true">⏹</span>;
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
      <line x1="8" y1="23" x2="16" y2="23" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.1-3.8v7.6a4.5 4.5 0 0 0 2.1-3.8zm0-8.5v2.1a8 8 0 0 1 0 12.8v2.1a10 10 0 0 0 0-17z" />
    </svg>
  );
}

function ThumbsIcon({ down = false }: { down?: boolean }) {
  if (down) {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14V4H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h3zm2-10h8.6a2 2 0 0 1 1.9 1.4l2.1 6.3A2 2 0 0 1 19.7 14H15l.7 4.2a3.2 3.2 0 0 1-3.1 3.8L9 14V4z" /></svg>;
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v10H4a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2h3zm2 10h8.6a2 2 0 0 0 1.9-1.4l2.1-6.3A2 2 0 0 0 19.7 10H15l.7-4.2A3.2 3.2 0 0 0 12.6 2L9 10v10z" /></svg>;
}

function loadConversation(): ChatMessage[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(CHAT_STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item: Record<string, unknown>, index: number) => ({
      id: `saved-${index}`,
      text: String(item.text || ''),
      who: item.who === 'bot' ? 'bot' : 'user',
      timestamp: String(item.timestamp || new Date().toISOString()),
      traceId: String(item.traceId || ''),
    }));
  } catch {
    return [];
  }
}

export default function DpnitiChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = loadConversation();
    if (saved.length) return saved;
    return [{
      id: 'welcome',
      text: 'Hii i am DPniti! Ask me anything about students, faculty, timetables or subjects.',
      who: 'bot',
      timestamp: new Date().toISOString(),
    }];
  });
  const [editOpen, setEditOpen] = useState(false);
  const [editScreen, setEditScreen] = useState<EditMenu>('menu');
  const [editData, setEditData] = useState<EditData | null>(null);
  const [editError, setEditError] = useState('');
  const [formTarget, setFormTarget] = useState<'faculty' | 'timetable'>('faculty');
  const [formRowId, setFormRowId] = useState<string | null>(null);
  const [formFields, setFormFields] = useState<string[]>([]);
  const [formOriginal, setFormOriginal] = useState<Record<string, string>>({});
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [changes, setChanges] = useState<Record<string, string>>({});
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const activeRequestRef = useRef<{ controller: AbortController; requestId: string } | null>(null);
  const pendingCancellationRef = useRef<Promise<unknown> | null>(null);
  const conversationVersionRef = useRef(0);
  const speakingRef = useRef<{ buttonId: string; utterance: SpeechSynthesisUtterance } | null>(null);
  const [speechState, setSpeechState] = useState<Partial<Record<string, 'speaking' | 'paused'>>>({});
  const [copiedId, setCopiedId] = useState('');
  const [ratingMenuId, setRatingMenuId] = useState('');
  const [ratings, setRatings] = useState<Record<string, 'good' | 'bad'>>({});
  const [playingVoiceId, setPlayingVoiceId] = useState('');

  useEffect(() => {
    const persistable = messages
      .filter((message) => !message.isTyping)
      .map(({ text, who, timestamp, traceId }) => ({ text, who, timestamp, traceId: traceId || '' }));
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(persistable));
  }, [messages]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function makeId(prefix: string) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  async function cancelActiveRequest() {
    const request = activeRequestRef.current;
    if (!request) return;
    conversationVersionRef.current += 1;
    pendingCancellationRef.current = fetch(PYTHON_API_URL + '/cancel', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: SESSION_ID, request_id: request.requestId }),
      keepalive: true,
    }).catch(() => {});
    request.controller.abort();
    activeRequestRef.current = null;
    setGenerating(false);
    setMessages((current) => current.filter((message) => !message.isTyping));
  }

  async function botReply(text: string) {
    if (pendingCancellationRef.current) {
      await pendingCancellationRef.current;
      pendingCancellationRef.current = null;
    }
    const replyVersion = conversationVersionRef.current;
    const controller = new AbortController();
    const requestId = typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2);
    activeRequestRef.current = { controller, requestId };
    setGenerating(true);
    setMessages((current) => [...current, {
      id: makeId('typing'), text: 'DPniti is thinking...', who: 'bot', timestamp: new Date().toISOString(), isTyping: true,
    }]);
    try {
      const response = await fetch(PYTHON_API_URL + '/chat', {
        method: 'POST',
        credentials: 'include',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          session_id: SESSION_ID,
          request_id: requestId,
          user_name: localStorage.getItem('userName') || null,
          role: localStorage.getItem('role') || null,
          batch: localStorage.getItem('batch') || null,
          allowed_sem: localStorage.getItem('allowedSem') ? Number(localStorage.getItem('allowedSem')) : null,
        }),
      });
      const data = await response.json();
      if (replyVersion !== conversationVersionRef.current || controller.signal.aborted) return;
      setMessages((current) => [
        ...current.filter((message) => !message.isTyping),
        { id: makeId('bot'), text: data.reply, who: 'bot', timestamp: new Date().toISOString(), traceId: data.trace_id || '' },
      ]);
    } catch {
      if (replyVersion !== conversationVersionRef.current || controller.signal.aborted) return;
      setMessages((current) => [
        ...current.filter((message) => !message.isTyping),
        { id: makeId('bot'), text: 'Could not reach AI server. Make sure chatbot_api.py is running on port 5001.', who: 'bot', timestamp: new Date().toISOString() },
      ]);
    } finally {
      if (activeRequestRef.current?.controller === controller) {
        activeRequestRef.current = null;
        setGenerating(false);
      }
    }
  }

  async function sendMessage() {
    const text = input.trim();
    if (!text) return;
    if (pendingCancellationRef.current) {
      await pendingCancellationRef.current;
      pendingCancellationRef.current = null;
    }
    setInput('');
    setMessages((current) => [...current, {
      id: makeId('user'), text, who: 'user', timestamp: new Date().toISOString(),
    }]);
    await botReply(text);
  }

  async function resetChat() {
    conversationVersionRef.current += 1;
    if (activeRequestRef.current) await cancelActiveRequest();
    if (pendingCancellationRef.current) {
      await pendingCancellationRef.current;
      pendingCancellationRef.current = null;
    }
    await fetch(PYTHON_API_URL + '/reset', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: SESSION_ID }),
    }).catch(() => {});
    setMessages([{ id: makeId('bot'), text: 'Chat reset! How can I help you?', who: 'bot', timestamp: new Date().toISOString() }]);
  }

  async function toggleRecording() {
    if (!isRecording) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        audioChunksRef.current = [];
        const recorder = new MediaRecorder(stream);
        recorderRef.current = recorder;
        recorder.ondataavailable = (event) => audioChunksRef.current.push(event.data);
        recorder.onstop = handleRecordingStop;
        recorder.start();
        setIsRecording(true);
      } catch {
        window.alert('Microphone access denied or unavailable.');
      }
    } else {
      recorderRef.current?.stop();
      setIsRecording(false);
    }
  }

  async function handleRecordingStop() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
    const audioUrl = URL.createObjectURL(blob);
    const id = makeId('voice');
    setMessages((current) => [...current, {
      id, text: 'Transcribing…', who: 'user', timestamp: new Date().toISOString(), voiceUrl: audioUrl,
    }]);
    try {
      const form = new FormData();
      form.append('audio', blob, 'voice.webm');
      const response = await fetch(PYTHON_API_URL + '/transcribe', {
        method: 'POST', credentials: 'include', body: form,
      });
      const data = await response.json();
      setMessages((current) => current.map((message) => message.id === id
        ? { ...message, text: data.text }
        : message));
      await botReply(data.text);
    } catch {
      setMessages((current) => current.map((message) => message.id === id
        ? { ...message, text: 'Could not transcribe. Try again.' }
        : message));
    }
  }

  async function copyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((current) => current === id ? '' : current), 1200);
    } catch {
      // Preserve existing copy-failure behavior without disrupting the widget.
    }
  }

  function toggleSpeech(id: string, text: string) {
    const active = speakingRef.current;
    if (active && active.buttonId !== id) {
      speechSynthesis.cancel();
      setSpeechState((current) => ({ ...current, [active.buttonId]: undefined }));
    }
    if (!active || active.buttonId !== id) {
      const utterance = new SpeechSynthesisUtterance(text);
      speakingRef.current = { buttonId: id, utterance };
      utterance.onend = () => {
        speakingRef.current = null;
        setSpeechState((current) => ({ ...current, [id]: undefined }));
      };
      speechSynthesis.speak(utterance);
      setSpeechState((current) => ({ ...current, [id]: 'speaking' }));
    } else if (speechSynthesis.speaking && !speechSynthesis.paused) {
      speechSynthesis.pause();
      setSpeechState((current) => ({ ...current, [id]: 'paused' }));
    } else if (speechSynthesis.paused) {
      speechSynthesis.resume();
      setSpeechState((current) => ({ ...current, [id]: 'speaking' }));
    }
  }

  async function submitRating(message: ChatMessage, rating: 'good' | 'bad') {
    setRatings((current) => ({ ...current, [message.id]: rating }));
    setRatingMenuId('');
    if (message.traceId) {
      await fetch(PYTHON_API_URL + '/feedback', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trace_id: message.traceId, rating }),
      }).catch(() => {});
    }
  }

  async function openEditMenu() {
    setEditOpen(true);
    setEditScreen('loading');
    setEditError('');
    try {
      const data = await api(EDIT_API + '/me');
      setEditData(data as unknown as EditData);
      setEditScreen('menu');
    } catch (error) {
      setEditError(error instanceof Error ? error.message : 'Could not load edit data.');
      setEditScreen('menu');
    }
  }

  function openProfileForm() {
    if (!editData) return;
    openForm('faculty', null, editData.faculty_fields, editData.faculty);
  }

  function openForm(
    target: 'faculty' | 'timetable',
    rowId: string | null,
    fields: string[],
    original: Record<string, string | number>,
  ) {
    const normalized = Object.fromEntries(fields.map((field) => [field, String(original[field] ?? '')]));
    setFormTarget(target);
    setFormRowId(rowId);
    setFormFields(fields);
    setFormOriginal(normalized);
    setFormValues(normalized);
    setChanges({});
    setPassword('');
    setEditError('');
    setEditScreen('form');
  }

  function reviewChanges() {
    const nextChanges: Record<string, string> = {};
    formFields.forEach((field) => {
      const value = (formValues[field] || '').trim();
      if (value !== (formOriginal[field] || '')) nextChanges[field] = value;
    });
    if (!Object.keys(nextChanges).length) {
      setEditError('Nothing changed.');
      return;
    }
    if (Object.values(nextChanges).some((value) => !value)) {
      setEditError('Fields cannot be empty.');
      return;
    }
    setChanges(nextChanges);
    setPassword('');
    setEditError('');
    setEditScreen('confirm');
  }

  async function saveChanges() {
    if (!password) {
      setEditError('Password is required.');
      return;
    }
    setSaving(true);
    setEditError('');
    try {
      const confirmation = await api(BACKEND + '/api/auth/confirm-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      await api(EDIT_API + '/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Edit-Token': String(confirmation.editToken || ''),
        },
        body: JSON.stringify({
          target: formTarget,
          row_id: formRowId,
          changes,
        }),
      });
      setPassword('');
      setEditScreen('done');
    } catch (error) {
      setEditError(error instanceof Error ? error.message : 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  }

  const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});

  function toggleVoicePlayback(id: string) {
    const audio = audioRefs.current[id];
    if (!audio) return;
    if (audio.paused) {
      Object.entries(audioRefs.current).forEach(([otherId, other]) => {
        if (otherId !== id && other && !other.paused) other.pause();
      });
      void audio.play();
      setPlayingVoiceId(id);
    } else {
      audio.pause();
      setPlayingVoiceId('');
    }
  }

  const isFaculty = useAuthStore((state) => state.user?.role === 'faculty');

  return (
    <div className="dpniti-widget-root">
      <div className="dpniti-fab-wrap" style={{ display: open ? 'none' : 'flex' }} onClick={() => setOpen(true)}>
        <div className="dpniti-prompt">Hii i am DPniti how may i help you ?</div>
        <button className="dpniti-fab" type="button" aria-label="Open DPniti assistant">
          <img src="/images/extra/dp.jpeg" alt="DPniti assistant" />
        </button>
      </div>

      <section className={`dpniti-chat-panel${open ? ' open' : ''}`}>
        <div className="dpniti-chat-header">
          <img className="dpniti-header-avatar" src="/images/extra/dp.jpeg" alt="DPniti" />
          <div className="dpniti-header-info">
            <div className="dpniti-chat-title">DPniti</div>
            <div className="dpniti-header-status">● Online</div>
          </div>
          <div className="dpniti-header-btns">
            {isFaculty && (
              <button
                type="button"
                className="dpniti-edit-open"
                title="Edit my data"
                aria-label="Edit my data"
                onClick={() => void openEditMenu()}
              >
                ✎
              </button>
            )}
            <button type="button" className="dpniti-reset-btn" title="Reset chat" onClick={() => void resetChat()}>↺</button>
            <button type="button" className="dpniti-minimize" aria-label="Minimize chat" onClick={() => setOpen(false)}>×</button>
          </div>
        </div>

        <div className="dpniti-chat-body" ref={bodyRef}>
          {messages.map((message) => (
            message.voiceUrl ? (
              <div className={`dpniti-msg dpniti-voice-msg ${message.who}`} key={message.id}>
                <button
                  type="button"
                  className="dpniti-play-btn"
                  aria-label="Play voice message"
                  onClick={() => toggleVoicePlayback(message.id)}
                >
                  {playingVoiceId === message.id ? '⏸' : '▶'}
                </button>
                <div className="dpniti-waveform">
                  {Array.from({ length: 24 }, (_, index) => (
                    <span key={index} style={{ height: `${6 + ((index * 7) % 15)}px` }} />
                  ))}
                </div>
                <audio
                  ref={(element) => { audioRefs.current[message.id] = element; }}
                  src={message.voiceUrl}
                  style={{ display: 'none' }}
                  onEnded={() => setPlayingVoiceId('')}
                />
                <div className="dpniti-msg-transcript">{message.text}</div>
                <span className="dpniti-msg-time">{formatISTTime(message.timestamp)}</span>
              </div>
            ) : (
              <div className={`dpniti-msg ${message.who}${message.isTyping ? ' typing' : ''}`} key={message.id}>
                <span className="dpniti-msg-content">{message.text}</span>
                {!message.isTyping && <span className="dpniti-msg-time">{formatISTTime(message.timestamp)}</span>}
                {message.who === 'user' && !message.isTyping && (
                  <div className="dpniti-user-actions">
                    <button
                      type="button"
                      className={`dpniti-action-btn${copiedId === message.id ? ' selected' : ''}`}
                      aria-label="Copy question"
                      title={copiedId === message.id ? 'Copied' : 'Copy'}
                      onClick={() => void copyText(message.id, message.text)}
                    >
                      {copiedId === message.id ? '✓' : '⧉'}
                    </button>
                  </div>
                )}
                {message.who === 'bot' && !message.isTyping && (
                  <div className="dpniti-response-actions">
                    <button
                      type="button"
                      className={`dpniti-action-btn${copiedId === message.id ? ' selected' : ''}`}
                      aria-label="Copy answer"
                      title={copiedId === message.id ? 'Copied' : 'Copy'}
                      onClick={() => void copyText(message.id, message.text)}
                    >
                      {copiedId === message.id ? '✓' : '⧉'}
                    </button>
                    <div className="dpniti-rating-wrap">
                      <button
                        type="button"
                        className={`dpniti-action-btn${ratings[message.id] ? ' selected' : ''}`}
                        aria-label={ratings[message.id] === 'good' ? 'Good response' : ratings[message.id] === 'bad' ? 'Bad response' : 'Rate answer'}
                        title={ratings[message.id] === 'good' ? 'Good response' : ratings[message.id] === 'bad' ? 'Bad response' : 'Rate answer'}
                        onClick={(event) => {
                          event.stopPropagation();
                          setRatingMenuId((current) => current === message.id ? '' : message.id);
                        }}
                      >
                        {ratings[message.id] === 'good' ? '👍' : ratings[message.id] === 'bad' ? '👎' : <ThumbsIcon />}
                      </button>
                      {ratingMenuId === message.id && (
                        <div className="dpniti-rating-menu open">
                          <button type="button" className="dpniti-rating-option" onClick={() => void submitRating(message, 'good')}>
                            <ThumbsIcon /><span>Good response</span>
                          </button>
                          <button type="button" className="dpniti-rating-option" onClick={() => void submitRating(message, 'bad')}>
                            <ThumbsIcon down /><span>Bad response</span>
                          </button>
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className={`dpniti-action-btn dpniti-speak-btn${speechState[message.id] ? ` ${speechState[message.id]}` : ''}`}
                      aria-label="Play answer as speech"
                      title={speechState[message.id] === 'paused' ? 'Resume' : 'Speaker'}
                      onClick={() => toggleSpeech(message.id, message.text)}
                    >
                      {speechState[message.id] === 'paused' ? '▶' : speechState[message.id] === 'speaking' ? '⏸' : <SpeakerIcon />}
                    </button>
                  </div>
                )}
              </div>
            )
          ))}
        </div>

        <div className="dpniti-disclaimer">DPniti can make mistakes. Check important info.</div>
        <div className="dpniti-chat-input">
          <input
            ref={inputRef}
            type="text"
            placeholder="Type your message..."
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void sendMessage();
            }}
          />
          <button
            type="button"
            className={`dpniti-mic-btn${isRecording ? ' recording' : ''}`}
            aria-label="Record voice message"
            title="Microphone"
            onClick={() => void toggleRecording()}
          >
            <MicrophoneIcon stop={isRecording} />
          </button>
          <button
            type="button"
            className={`dpniti-send-btn${generating ? ' generating' : ''}`}
            aria-label={generating ? 'Stop generating response' : 'Send message'}
            title={generating ? 'Stop generating response' : 'Send'}
            onClick={() => generating ? void cancelActiveRequest() : void sendMessage()}
          >
            <span aria-hidden="true">{generating ? '■' : '➤'}</span>
          </button>
        </div>

        {editOpen && (
          <div className="dpniti-edit-view">
            {editScreen === 'menu' && (
              <>
                <div className="dpniti-edit-bar">
                  <div className="dpniti-edit-title">What do you want to change?</div>
                  <button type="button" className="dpniti-edit-back dpniti-edit-btn" aria-label="Close edit" onClick={() => setEditOpen(false)}>×</button>
                </div>
                <div className="dpniti-edit-content">
                  {editError ? (
                    <div className="dpniti-edit-msg error">{editError}</div>
                  ) : (
                    <>
                      <div className="dpniti-edit-msg">You can only edit your own details and your own timetable.</div>
                      {editData && (
                        <>
                          <button type="button" className="dpniti-edit-btn primary" onClick={openProfileForm}>My profile details</button>
                          <button
                            type="button"
                            className="dpniti-edit-btn primary"
                            onClick={() => setEditScreen('lectures')}
                          >
                            My timetable ({editData.timetable.length} lectures)
                          </button>
                        </>
                      )}
                      <button type="button" className="dpniti-edit-btn" onClick={() => setEditOpen(false)}>Cancel</button>
                    </>
                  )}
                </div>
              </>
            )}

            {editScreen === 'loading' && (
              <>
                <div className="dpniti-edit-bar"><div className="dpniti-edit-title">What do you want to change?</div></div>
                <div className="dpniti-edit-content"><div className="dpniti-edit-msg">Loading…</div></div>
              </>
            )}

            {editScreen === 'lectures' && editData && (
              <>
                <div className="dpniti-edit-bar">
                  <button type="button" className="dpniti-edit-btn dpniti-edit-back" onClick={() => setEditScreen('menu')}>←</button>
                  <div className="dpniti-edit-title">Which lecture?</div>
                  <button type="button" className="dpniti-edit-back dpniti-edit-btn" aria-label="Close edit" onClick={() => setEditOpen(false)}>×</button>
                </div>
                <div className="dpniti-edit-content">
                  {!editData.timetable.length && <div className="dpniti-edit-msg">No lectures found in your timetable.</div>}
                  {editData.timetable.map((row) => (
                    <button
                      type="button"
                      className="dpniti-edit-card"
                      key={String(row.id)}
                      onClick={() => openForm('timetable', String(row.id), editData.timetable_fields, row)}
                    >
                      <strong>{String(row.day_of_week || '')} · {String(row.start_time || '')}–{String(row.end_time || '')}</strong>
                      <span>{[row.subject, row.division, row.group_name, row.classroom].filter(Boolean).join(' · ')}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {editScreen === 'form' && (
              <>
                <div className="dpniti-edit-bar">
                  <button
                    type="button"
                    className="dpniti-edit-btn dpniti-edit-back"
                    onClick={() => setEditScreen(formTarget === 'faculty' ? 'menu' : 'lectures')}
                  >
                    ←
                  </button>
                  <div className="dpniti-edit-title">{formTarget === 'faculty' ? 'Edit profile' : 'Edit lecture'}</div>
                  <button type="button" className="dpniti-edit-back dpniti-edit-btn" aria-label="Close edit" onClick={() => setEditOpen(false)}>×</button>
                </div>
                <div className="dpniti-edit-content">
                  <div className="dpniti-edit-msg">Change only what you need. Everything else stays as is.</div>
                  {formFields.map((field) => (
                    <label className="dpniti-edit-field" key={field}>
                      <span>{LABELS[field] || field}</span>
                      <input
                        type="text"
                        maxLength={255}
                        placeholder={field === 'start_time' || field === 'end_time' ? 'HH:MM' : undefined}
                        value={formValues[field] || ''}
                        onChange={(event) => setFormValues((current) => ({ ...current, [field]: event.target.value }))}
                      />
                    </label>
                  ))}
                  {editError && <div className="dpniti-edit-msg error">{editError}</div>}
                  <button type="button" className="dpniti-edit-btn primary" onClick={reviewChanges}>Review changes</button>
                </div>
              </>
            )}

            {editScreen === 'confirm' && (
              <>
                <div className="dpniti-edit-bar">
                  <button type="button" className="dpniti-edit-btn dpniti-edit-back" onClick={() => setEditScreen('form')}>←</button>
                  <div className="dpniti-edit-title">Confirm changes</div>
                  <button type="button" className="dpniti-edit-back dpniti-edit-btn" aria-label="Close edit" onClick={() => setEditOpen(false)}>×</button>
                </div>
                <div className="dpniti-edit-content">
                  {Object.entries(changes).map(([field, value]) => (
                    <div className="dpniti-edit-diff" key={field}>
                      <span className="k">{LABELS[field] || field}</span>
                      <span className="old">{formOriginal[field] || '—'}</span>
                      <span className="arrow">→</span>
                      <span className="new">{value}</span>
                    </div>
                  ))}
                  <label className="dpniti-edit-field">
                    <span>Enter your login password to save</span>
                    <input
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                  </label>
                  {editError && <div className="dpniti-edit-msg error">{editError}</div>}
                  <button type="button" className="dpniti-edit-btn primary" disabled={saving} onClick={() => void saveChanges()}>
                    {saving ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              </>
            )}

            {editScreen === 'done' && (
              <>
                <div className="dpniti-edit-bar">
                  <div className="dpniti-edit-title">Saved</div>
                  <button type="button" className="dpniti-edit-back dpniti-edit-btn" aria-label="Close edit" onClick={() => setEditOpen(false)}>×</button>
                </div>
                <div className="dpniti-edit-content">
                  <div className="dpniti-edit-msg ok">Updated. DPniti will now answer using the new data.</div>
                  <button type="button" className="dpniti-edit-btn primary" onClick={() => setEditScreen('menu')}>Edit something else</button>
                  <button type="button" className="dpniti-edit-btn" onClick={() => setEditOpen(false)}>Back to chat</button>
                </div>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
