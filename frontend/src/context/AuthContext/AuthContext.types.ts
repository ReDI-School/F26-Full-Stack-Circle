import type { ReactNode } from 'react';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  isAdmin: boolean;
  shop: { id: string; name: string; subline: string | null } | null;
}

export interface AuthResponse {
  user: User;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  /** Replaces the signed-in user with one the API just returned, without another request. */
  setUser: (user: User) => void;
}

export interface AuthProviderProps {
  children: ReactNode;
}
