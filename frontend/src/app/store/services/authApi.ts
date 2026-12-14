import { api } from "./api";
import type { AuthResponse, Me } from "../types";

export type SignupBody = {
  username: string;
  email: string;
  password: string;
  dateOfBirth: string; // YYYY-MM-DD
  name?: string;
};

export const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // POST /auth/signup
    signup: builder.mutation<AuthResponse, SignupBody>({
      query: (body) => ({ url: "/auth/signup", method: "POST", body }),
    }),
    // POST /auth/login
    login: builder.mutation<AuthResponse, { email: string; password: string }>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
    }),
    // GET /auth/check-username?username=
    checkUsername: builder.query<
      { username: string; available: boolean; message: string },
      string
    >({
      query: (username) => ({ url: "/auth/check-username", params: { username } }),
    }),
    // GET /auth/me
    getMe: builder.query<{ user: Me }, void>({
      query: () => "/auth/me",
      providesTags: ["Me"],
    }),
  }),
});

export const {
  useSignupMutation,
  useLoginMutation,
  useLazyCheckUsernameQuery,
  useGetMeQuery,
  useLazyGetMeQuery,
} = authApi;
