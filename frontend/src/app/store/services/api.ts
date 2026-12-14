import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { clearUserData } from "../slices/userSlice";
import type { RootState } from "../index";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

const baseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  prepareHeaders: (headers, { getState }) => {
    // the JWT from login/signup, sent as "Authorization: Bearer <token>"
    const token = (getState() as RootState).user.token;
    if (token) headers.set("authorization", `Bearer ${token}`);
    return headers;
  },
});

// endpoints where 401 means "wrong input", not "your session expired"
const NO_LOGOUT_ON_401 = ["login"];

// Same idea as PLUMP: if the token is invalid/expired (401), log the user out
export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const result = await baseQuery(args, api, extraOptions);
  if (result.error?.status === 401 && !NO_LOGOUT_ON_401.includes(api.endpoint)) {
    api.dispatch(clearUserData());
  }
  return result;
};

// ONE api for the whole backend; every feature file adds its endpoints with
// api.injectEndpoints(). One api = one cache, so e.g. liking a post can update
// the feed, the profile grid and the post page at the same time.
export const api = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "Me",
    "Feed",
    "Post",
    "UserPosts",
    "Profile",
    "Comments",
    "Likes",
    "FollowList",
    "Search",
    "Inbox",
    "Sent",
  ],
  endpoints: () => ({}),
});

// read { message } from a failed request
export function errorMessage(err: unknown, fallback = "Something went wrong"): string {
  if (err && typeof err === "object" && "data" in err) {
    const data = (err as { data?: { message?: string; errors?: string[] } }).data;
    if (data?.errors?.length) return data.errors.join(". ");
    if (data?.message) return data.message;
  }
  if (err && typeof err === "object" && "status" in err && (err as { status: unknown }).status === "FETCH_ERROR") {
    return "Cannot reach the server. Is the backend running?";
  }
  return fallback;
}
