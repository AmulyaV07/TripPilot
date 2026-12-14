// Stores the developer details preference, persisting it locally.
import { create } from "zustand";
import { persist } from "zustand/middleware";

const STORAGE_KEY = "trippilot.developer-details";

export const useDeveloperDetails = create(
  persist(
    (set) => ({
      showDeveloperDetails: false,
      toggleDeveloperDetails: () =>
        set((state) => ({ showDeveloperDetails: !state.showDeveloperDetails })),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
    },
  ),
);
