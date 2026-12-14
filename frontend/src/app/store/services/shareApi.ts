import { api } from "./api";
import type { Cursor, InboxShare, Page, SentShare } from "../types";

export const shareApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // POST /posts/:postId/share   { username, message? }
    sharePost: builder.mutation<
      { message: string },
      { postId: string; username: string; message?: string }
    >({
      query: ({ postId, username, message }) => ({
        url: `/posts/${postId}/share`,
        method: "POST",
        body: { username, message },
      }),
      invalidatesTags: ["Sent"],
    }),

    // GET /shares/inbox?limit=&cursor=
    getInbox: builder.infiniteQuery<{ shares: InboxShare[] } & Page, void, Cursor>({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      },
      query: ({ pageParam }) => ({
        url: "/shares/inbox",
        params: { limit: 15, cursor: pageParam ?? undefined },
      }),
      providesTags: ["Inbox"],
    }),

    // GET /shares/sent?limit=&cursor=
    getSent: builder.infiniteQuery<{ shares: SentShare[] } & Page, void, Cursor>({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      },
      query: ({ pageParam }) => ({
        url: "/shares/sent",
        params: { limit: 15, cursor: pageParam ?? undefined },
      }),
      providesTags: ["Sent"],
    }),

    // DELETE /shares/:shareId   (unsend)
    deleteShare: builder.mutation<{ message: string }, string>({
      query: (shareId) => ({ url: `/shares/${shareId}`, method: "DELETE" }),
      invalidatesTags: ["Sent", "Inbox"],
    }),
  }),
});

export const {
  useSharePostMutation,
  useGetInboxInfiniteQuery,
  useGetSentInfiniteQuery,
  useDeleteShareMutation,
} = shareApi;
