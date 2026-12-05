import type { ReactNode } from 'react';

export function DetailRow({ label, value }: { label: string; value?: ReactNode }) {
  if (!value) return null;
  return <div className="faculty-info-row"><strong>{label}</strong><span>{value}</span></div>;
}
