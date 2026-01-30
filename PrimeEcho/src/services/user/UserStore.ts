/**
 * User Store
 * Global state management for user data using Zustand
 */

import { create } from 'zustand';
import { User, UserPreferences, UserStats } from './UserService';

interface UserState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  stats: UserStats | null;
  preferences: UserPreferences | null;
  
  // Actions
  setUser: (user: User | null) => void;
  setAuthenticated: (isAuthenticated: boolean) => void;
  setLoading: (isLoading: boolean) => void;
  setStats: (stats: UserStats) => void;
  setPreferences: (preferences: UserPreferences) => void;
  updateUser: (updates: Partial<User>) => void;
  logout: () => void;
}

export const useUserStore = create<UserState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  stats: null,
  preferences: null,

  setUser: (user) => set({ user }),
  setAuthenticated: (isAuthenticated) => set({ isAuthenticated }),
  setLoading: (isLoading) => set({ isLoading }),
  setStats: (stats) => set({ stats }),
  setPreferences: (preferences) => set({ preferences }),
  
  updateUser: (updates) =>
    set((state) => ({
      user: state.user ? { ...state.user, ...updates } : null,
    })),
  
  logout: () =>
    set({
      user: null,
      isAuthenticated: false,
      stats: null,
      preferences: null,
    }),
}));

