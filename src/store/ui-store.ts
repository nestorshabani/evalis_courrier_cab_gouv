// src/store/ui-store.ts

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UIState {
  // Sidebar
  sidebarCollapsed: boolean;

  // Theme
  darkMode: boolean;

  // Language
  language: "fr" | "sw" | "en";

  // Notifications
  notifications: Notification[];
  unreadCount: number;

  // Actions
  toggleSidebar: () => void;
  toggleDarkMode: () => void;
  setLanguage: (lang: "fr" | "sw" | "en") => void;
  addNotification: (
    notification: Omit<Notification, "id" | "timestamp" | "read">
  ) => void;
  markAsRead: (id: string) => void;
  clearAllNotifications: () => void;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "error";
  timestamp: Date;
  read: boolean;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      // État initial
      sidebarCollapsed: false,
      darkMode: false,
      language: "fr",
      notifications: [],
      unreadCount: 0,

      // Actions
      toggleSidebar: () =>
        set((state) => ({
          sidebarCollapsed: !state.sidebarCollapsed,
        })),

      toggleDarkMode: () =>
        set((state) => ({
          darkMode: !state.darkMode,
        })),

      setLanguage: (language) => set({ language }),

      addNotification: (notification) => {
        const newNotification: Notification = {
          ...notification,
          id: Math.random().toString(36).substr(2, 9),
          timestamp: new Date(),
          read: false,
        };

        set((state) => ({
          notifications: [newNotification, ...state.notifications].slice(0, 50), // Limite à 50
          unreadCount: state.unreadCount + 1,
        }));
      },

      markAsRead: (id) =>
        set((state) => {
          const updatedNotifications = state.notifications.map((notif) =>
            notif.id === id ? { ...notif, read: true } : notif
          );

          const unreadCount = updatedNotifications.filter(
            (n) => !n.read
          ).length;

          return {
            notifications: updatedNotifications,
            unreadCount,
          };
        }),

      clearAllNotifications: () =>
        set({
          notifications: [],
          unreadCount: 0,
        }),
    }),
    {
      name: "ui-storage",
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        darkMode: state.darkMode,
        language: state.language,
      }),
    }
  )
);
