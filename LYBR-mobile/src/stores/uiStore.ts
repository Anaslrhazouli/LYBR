import { create } from 'zustand';

interface ToastMessage {
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
}

interface UIState {
  isOffline: boolean;
  toast: ToastMessage | null;

  // Actions
  setOffline: (offline: boolean) => void;
  showToast: (toast: ToastMessage) => void;
  hideToast: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  isOffline: false,
  toast: null,

  setOffline: (offline: boolean) => set({ isOffline: offline }),

  showToast: (toast: ToastMessage) => {
    set({ toast });
    // Auto-hide after duration
    const duration = toast.duration ?? 3000;
    setTimeout(() => {
      set((state) => (state.toast === toast ? { toast: null } : state));
    }, duration);
  },

  hideToast: () => set({ toast: null }),
}));
