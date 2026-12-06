import { create } from 'zustand';

export type User = {
  name: string;
  username: string;
  role: string;
  allowedSem: number | null;
};

type AuthState = {
  user: User | null;
  setUser: (user: User | null) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
}));

export function persistUser(user: User): void {
  localStorage.setItem('userName', user.name);
  localStorage.setItem('userEmail', user.username);
  localStorage.setItem('role', user.role);
  localStorage.setItem('allowedSem', user.allowedSem?.toString() || '');
}
