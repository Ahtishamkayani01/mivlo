import { api } from "./api";
import type { Cursor, Me, Page, SearchUser, UserLite, UserProfile } from "../types";

export const userApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // GET /users/:username   (profile header)
    getProfile: builder.query<{ user: UserProfile }, string>({
      query: (username) => `/users/${username}`,
      providesTags: (_r, _e, username) => [{ type: "Profile", id: username }, "Profile"],
    }),

    // PATCH /users/me   { name?, bio?, username? }
    updateMe: builder.mutation<
      { message: string; user: Partial<Me> },
      { name?: string; bio?: string; username?: string }
    >({
      query: (body) => ({ url: "/users/me", method: "PATCH", body }),
      invalidatesTags: ["Me", "Profile", "Feed", "UserPosts"],
    }),

    // PUT /users/me/avatar   (multipart: image)
    updateAvatar: builder.mutation<{ message: string; user: UserLite }, FormData>({
      query: (form) => ({ url: "/users/me/avatar", method: "PUT", body: form }),
      invalidatesTags: ["Me", "Profile", "Feed", "UserPosts"],
    }),

    // DELETE /users/me/avatar
    deleteAvatar: builder.mutation<{ message: string }, void>({
      query: () => ({ url: "/users/me/avatar", method: "DELETE" }),
      invalidatesTags: ["Me", "Profile", "Feed", "UserPosts"],
    }),

    // GET /users/search?q=&limit=&cursor=
    searchUsers: builder.infiniteQuery<{ users: SearchUser[] } & Page, string, Cursor>({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      },
      query: ({ queryArg, pageParam }) => ({
        url: "/users/search",
        params: { q: queryArg, limit: 20, cursor: pageParam ?? undefined },
      }),
      providesTags: ["Search"],
    }),
  }),
});

export const {
  useGetProfileQuery,
  useUpdateMeMutation,
  useUpdateAvatarMutation,
  useDeleteAvatarMutation,
  useSearchUsersInfiniteQuery,
} = userApi;
