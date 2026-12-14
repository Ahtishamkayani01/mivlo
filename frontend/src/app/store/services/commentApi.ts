import { api } from "./api";
import type { Comment, Cursor, Page } from "../types";
import { patchPostEverywhere } from "./postCache";
import type { RootState } from "../index";

export const commentApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // GET /posts/:postId/comments?limit=&cursor=   (oldest first)
    getComments: builder.infiniteQuery<{ count: number; comments: Comment[] } & Page, string, Cursor>({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      },
      query: ({ queryArg, pageParam }) => ({
        url: `/posts/${queryArg}/comments`,
        params: { limit: 20, cursor: pageParam ?? undefined },
      }),
      providesTags: (_r, _e, postId) => [{ type: "Comments", id: postId }],
    }),

    // POST /posts/:postId/comments   { content }
    createComment: builder.mutation<
      { message: string; comment: Comment },
      { postId: string; content: string }
    >({
      query: ({ postId, content }) => ({
        url: `/posts/${postId}/comments`,
        method: "POST",
        body: { content },
      }),
      async onQueryStarted({ postId }, { dispatch, getState, queryFulfilled }) {
        try {
          await queryFulfilled;
          patchPostEverywhere(dispatch, getState as () => RootState, postId, (p) => {
            if (typeof p.commentCount === "number") p.commentCount += 1;
          });
        } catch {}
      },
      invalidatesTags: (_r, _e, { postId }) => [{ type: "Comments", id: postId }],
    }),

    // PATCH /comments/:commentId   { content }
    updateComment: builder.mutation<
      { message: string; comment: Comment },
      { commentId: string; postId: string; content: string }
    >({
      query: ({ commentId, content }) => ({
        url: `/comments/${commentId}`,
        method: "PATCH",
        body: { content },
      }),
      invalidatesTags: (_r, _e, { postId }) => [{ type: "Comments", id: postId }],
    }),

    // DELETE /comments/:commentId
    deleteComment: builder.mutation<{ message: string }, { commentId: string; postId: string }>({
      query: ({ commentId }) => ({ url: `/comments/${commentId}`, method: "DELETE" }),
      async onQueryStarted({ postId }, { dispatch, getState, queryFulfilled }) {
        try {
          await queryFulfilled;
          patchPostEverywhere(dispatch, getState as () => RootState, postId, (p) => {
            if (typeof p.commentCount === "number") p.commentCount = Math.max(p.commentCount - 1, 0);
          });
        } catch {}
      },
      invalidatesTags: (_r, _e, { postId }) => [{ type: "Comments", id: postId }],
    }),
  }),
});

export const {
  useGetCommentsInfiniteQuery,
  useCreateCommentMutation,
  useUpdateCommentMutation,
  useDeleteCommentMutation,
} = commentApi;
