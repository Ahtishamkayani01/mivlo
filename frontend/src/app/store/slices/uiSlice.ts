import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export const THEME_KEY = "mivlo_theme";
export type Theme = "light" | "dark";

export type Toast = { id: number; text: string; kind: "success" | "error" };

type UIState = {
  theme: Theme;
  toasts: Toast[];
  sharePostId: string | null; // which post the "Send to" modal is open for
};

const initialState: UIState = {
  theme: "light",
  toasts: [],
  sharePostId: null,
};

let toastId = 0;

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setTheme: (s, a: PayloadAction<Theme>) => {
      s.theme = a.payload;
      localStorage.setItem(THEME_KEY, a.payload);
      document.documentElement.classList.toggle("dark", a.payload === "dark");
    },
    showToast: {
      reducer: (s, a: PayloadAction<Toast>) => {
        s.toasts.push(a.payload);
      },
      prepare: (text: string, kind: Toast["kind"] = "success") => ({
        payload: { id: ++toastId, text, kind },
      }),
    },
    hideToast: (s, a: PayloadAction<number>) => {
      s.toasts = s.toasts.filter((t) => t.id !== a.payload);
    },
    openShare: (s, a: PayloadAction<string>) => {
      s.sharePostId = a.payload;
    },
    closeShare: (s) => {
      s.sharePostId = null;
    },
  },
});

export const { setTheme, showToast, hideToast, openShare, closeShare } = uiSlice.actions;
export default uiSlice.reducer;
