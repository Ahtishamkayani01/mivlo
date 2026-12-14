import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { Me } from "../types";

export const TOKEN_KEY = "mivlo_token";

// "loading" until we know if the saved token is still valid
type AuthStatus = "loading" | "authenticated" | "guest";

type UserState = {
  user: Me | null;
  token: string | null;
  status: AuthStatus;
};

const initialState: UserState = {
  user: null,
  token: null,
  status: "loading",
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    // after login / signup
    setCredentials: (state, action: PayloadAction<{ user: Me; token: string }>) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.status = "authenticated";
      localStorage.setItem(TOKEN_KEY, action.payload.token);
    },
    // app start: token found in localStorage, still need /auth/me
    setToken: (state, action: PayloadAction<string>) => {
      state.token = action.payload;
    },
    setUser: (state, action: PayloadAction<Me>) => {
      state.user = action.payload;
      state.status = "authenticated";
    },
    // after profile / avatar edits
    patchUser: (state, action: PayloadAction<Partial<Me>>) => {
      if (state.user) Object.assign(state.user, action.payload);
    },
    clearUserData: (state) => {
      state.user = null;
      state.token = null;
      state.status = "guest";
      localStorage.removeItem(TOKEN_KEY);
    },
  },
});

export const { setCredentials, setToken, setUser, patchUser, clearUserData } =
  userSlice.actions;

export default userSlice.reducer;
