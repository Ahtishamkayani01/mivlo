import { api } from "./api";
import type { Cursor, LikeUser, Page } from "../types";
import { patchPostEverywhere } from "./postCache";
import type { RootState } from "../index";

type LikeResponse = { message: string; liked: boolean; likeCount: number };

export const likeApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // POST /posts/:postId/like
    likePost: builder.mutation<LikeResponse, string>({
      query: (postId) => ({ url: `/posts/${postId}/like`, method: "POST" }),
      // optimistic: fill the heart right away, undo if the request fails
      async onQueryStarted(postId, { dispatch, getState, queryFulfilled }) {
        const undo = patchPostEverywhere(dispatch, getState as () => RootState, postId, (p) => {
          if (!p.likedByMe) {
            p.likedByMe = true;
            p.likeCount = (p.likeCount ?? 0) + 1;
          }
        });
        try {
          const { data } = await queryFulfilled;
          patchPostEverywhere(dispatch, getState as () => RootState, postId, (p) => {
            p.likeCount = data.likeCount;
          });
        } catch {
          undo();
        }
      },
      invalidatesTags: (_r, _e, postId) => [{ type: "Likes", id: postId }],
    }),

    // DELETE /posts/:postId/like
    unlikePost: builder.mutation<LikeResponse, string>({
      query: (postId) => ({ url: `/posts/${postId}/like`, method: "DELETE" }),
      async onQueryStarted(postId, { dispatch, getState, queryFulfilled }) {
        const undo = patchPostEverywhere(dispatch, getState as () => RootState, postId, (p) => {
          if (p.likedByMe) {
            p.likedByMe = false;
            p.likeCount = Math.max((p.likeCount ?? 1) - 1, 0);
          }
        });
        try {
          const { data } = await queryFulfilled;
          patchPostEverywhere(dispatch, getState as () => RootState, postId, (p) => {
            p.likeCount = data.likeCount;
          });
        } catch {
          undo();
        }
      },
      invalidatesTags: (_r, _e, postId) => [{ type: "Likes", id: postId }],
    }),

    // GET /posts/:postId/likes?limit=&cursor=
    getPostLikes: builder.infiniteQuery<{ count: number; users: LikeUser[] } & Page, string, Cursor>({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      },
      query: ({ queryArg, pageParam }) => ({
        url: `/posts/${queryArg}/likes`,
        params: { limit: 20, cursor: pageParam ?? undefined },
      }),
      providesTags: (_r, _e, postId) => [{ type: "Likes", id: postId }],
    }),
  }),
});

export const { useLikePostMutation, useUnlikePostMutation, useGetPostLikesInfiniteQuery } = likeApi;
