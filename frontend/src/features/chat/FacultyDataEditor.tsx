import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { backendUrl, chatbotUrl } from '../auth/auth-api';

interface EditData {
  faculty: Record<string, string>;
  timetable: Array<Record<string, string | number>>;
  faculty_fields: string[];
  timetable_fields: string[];
}

interface EditTarget {
  target: 'faculty' | 'timetable';
  rowId: string | number | null;
  original: Record<string, string | number>;
  fields: string[];
}

const fieldLabels: Record<string, string> = {
  name: 'Name',
  email: 'Email',
  phone: 'Phone',
  cabin: 'Cabin',
  designation: 'Designation',
  qualification: 'Qualification',
  phd_subject: 'PhD subject',
  college: 'College',
  research_interest: 'Research interest',
  day_of_week: 'Day',
  start_time: 'Start time',
  end_time: 'End time',
  subject: 'Subject',
  division: 'Division',
  group_name: 'Group',
  classroom: 'Room',
  semester: 'Semester',
};

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...options, credentials: 'include' });
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    data = {};
  }
  if (!response.ok) {
    const body = data as { detail?: unknown; message?: string };
    const detail = body.detail ?? body.message;
    const message = typeof detail === 'string'
      ? detail
      : Array.isArray(detail)
        ? detail.map((item) => typeof item === 'string' ? item : (item as { msg?: string }).msg).filter(Boolean).join(' ')
        : `Request failed (${response.status}).`;
    throw new Error(message);
  }
  return data as T;
}

export function FacultyDataEditor({ onClose }: { onClose: () => void }) {
  const [target, setTarget] = useState<EditTarget | null>(null);
  const [changes, setChanges] = useState<Record<string, string>>({});
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [view, setView] = useState<'menu' | 'lectures' | 'fields' | 'confirm'>('menu');
  const data = useQuery({
    queryKey: ['faculty-edit-data'],
    queryFn: () => requestJson<EditData>(`${chatbotUrl()}/chat/faculty-edit/me`),
  });

  const update = useMutation({
    mutationFn: async () => {
      if (!target) throw new Error('Choose a profile or timetable entry first.');
      if (!password) throw new Error('Password is required.');
      const confirmation = await requestJson<{ editToken: string }>(`${backendUrl()}/api/auth/confirm-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      return requestJson(`${chatbotUrl()}/chat/faculty-edit/update`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Edit-Token': confirmation.editToken,
        },
        body: JSON.stringify({
          target: target.target,
          row_id: target.rowId == null ? null : String(target.rowId),
          changes,
        }),
      });
    },
    onSuccess: async () => {
      setSaved(true);
      setPassword('');
      setError('');
      await data.refetch();
    },
    onError: (cause) => setError(cause instanceof Error ? cause.message : 'Unable to save changes.'),
  });

  function editProfile(): void {
    if (!data.data) return;
    setTarget({
      target: 'faculty',
      rowId: null,
      original: data.data.faculty,
      fields: data.data.faculty_fields,
    });
    setChanges({});
    setError('');
    setSaved(false);
    setView('fields');
  }

  function editLecture(row: Record<string, string | number>): void {
    if (!data.data) return;
    setTarget({
      target: 'timetable',
      rowId: row.id ?? null,
      original: row,
      fields: data.data.timetable_fields,
    });
    setChanges({});
    setError('');
    setSaved(false);
    setView('fields');
  }

  const actualChanges = target
    ? Object.fromEntries(Object.entries(changes).filter(([key, value]) => value.trim() !== String(target.original[key] || '')))
    : {};

  return (
    <div aria-label="Faculty profile editor" className="dpniti-edit-view" role="dialog">
      <div className="dpniti-edit-bar">
        <button className="dpniti-edit-back" onClick={view === 'menu' ? onClose : () => setView('menu')} type="button">←</button>
        <div className="dpniti-edit-title">{saved ? 'Saved' : view === 'confirm' ? 'Confirm changes' : view === 'fields' ? 'Edit details' : view === 'lectures' ? 'Which lecture?' : 'What do you want to change?'}</div>
        <button aria-label="Close editor" className="dpniti-edit-back" onClick={onClose} type="button">×</button>
      </div>
      <div className="dpniti-edit-content">
        {data.isLoading && <div className="dpniti-edit-msg">Loading…</div>}
        {data.isError && <div className="dpniti-edit-msg error" role="alert">{data.error.message}</div>}
        {view === 'menu' && data.data && !saved && (
          <>
            <p>You can only edit your own details and your own timetable.</p>
            <button className="dpniti-edit-btn primary" onClick={editProfile} type="button">My profile details</button>
            <button className="dpniti-edit-btn primary" onClick={() => setView('lectures')} type="button">My timetable ({data.data.timetable.length} lectures)</button>
            <button className="dpniti-edit-btn" onClick={onClose} type="button">Cancel</button>
          </>
        )}
        {view === 'lectures' && data.data && data.data.timetable.map((row) => (
          <button className="dpniti-edit-card" key={String(row.id)} onClick={() => editLecture(row)} type="button">
            <strong>{row.day_of_week || ''} · {row.start_time || ''}–{row.end_time || ''}</strong>
            <span>{[row.subject, row.division, row.group_name, row.classroom].filter(Boolean).join(' · ')}</span>
          </button>
        ))}
        {view === 'fields' && target && !saved && (
          <>
            <p>Change only what you need. Everything else stays as is.</p>
            {target.fields.map((field) => (
              <label className="dpniti-edit-field" key={field}>
                <span>{fieldLabels[field] || field}</span>
                <input
                  maxLength={255}
                  onChange={(event) => setChanges((current) => ({ ...current, [field]: event.target.value }))}
                  placeholder={field === 'start_time' || field === 'end_time' ? 'HH:MM' : undefined}
                  value={changes[field] ?? String(target.original[field] || '')}
                />
              </label>
            ))}
            {error && <p className="dpniti-edit-msg error" role="alert">{error}</p>}
            <button
              className="dpniti-edit-btn primary"
              onClick={() => {
                if (!Object.keys(actualChanges).length) {
                  setError('Nothing changed.');
                  return;
                }
                if (Object.values(actualChanges).some((value) => !value.trim())) {
                  setError('Fields cannot be empty.');
                  return;
                }
                setChanges(actualChanges);
                setError('');
                setView('confirm');
              }}
              type="button"
            >Review changes</button>
          </>
        )}
        {view === 'confirm' && target && !saved && (
          <>
            {Object.entries(actualChanges).map(([field, value]) => (
              <div className="dpniti-edit-diff" key={field}>
                <span className="k">{fieldLabels[field] || field}</span>
                <span className="old">{target.original[field] || '—'}</span>
                <span className="arrow">→</span>
                <span className="new">{value}</span>
              </div>
            ))}
            <label className="dpniti-edit-field">
              <span>Enter your login password to save</span>
              <input autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} type="password" value={password} />
            </label>
            {error && <p className="dpniti-edit-msg error" role="alert">{error}</p>}
            <button className="dpniti-edit-btn primary" disabled={update.isPending} onClick={() => update.mutate()} type="button">
              {update.isPending ? 'Saving…' : 'Save changes'}
            </button>
          </>
        )}
        {saved && (
          <>
            <p className="dpniti-edit-msg ok">Updated. DPniti will now answer using the new data.</p>
            <button className="dpniti-edit-btn primary" onClick={() => {
              setSaved(false);
              setView('menu');
            }} type="button">Edit something else</button>
            <button className="dpniti-edit-btn" onClick={onClose} type="button">Back to chat</button>
          </>
        )}
      </div>
    </div>
  );
}
