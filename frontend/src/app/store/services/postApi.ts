import { api } from "./api";
import type { Cursor, Page, Post, PostDetail, UserLite } from "../types";
import { patchPostEverywhere } from "./postCache";
import type { RootState } from "../index";

type UserPostsPage = { user: UserLite; posts: Post[] } & Page;

export const postApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // POST /posts   (multipart: 1-10 "media" files in slide order + caption)
    createPost: builder.mutation<{ message: string; post: Post }, FormData>({
      query: (form) => ({ url: "/posts", method: "POST", body: form }),
      invalidatesTags: ["Feed", "UserPosts", "Profile"],
    }),

    // GET /posts/:postIdOrCode   (the /p/[postId] page passes the 8-char shortCode)
    getPost: builder.query<{ post: PostDetail }, string>({
      query: (postIdOrCode) => `/posts/${postIdOrCode}`,
      providesTags: (r, _e, arg) => [{ type: "Post", id: r?.post.id ?? arg }],
    }),

    // PATCH /posts/:postId   { caption }
    updatePost: builder.mutation<
      { message: string; post: Post },
      { postId: string; caption: string }
    >({
      query: ({ postId, caption }) => ({
        url: `/posts/${postId}`,
        method: "PATCH",
        body: { caption },
      }),
      async onQueryStarted({ postId, caption }, { dispatch, getState, queryFulfilled }) {
        const undo = patchPostEverywhere(dispatch, getState as () => RootState, postId, (p) => {
          p.caption = caption.trim() === "" ? null : caption.trim();
        });
        try {
          await queryFulfilled;
        } catch {
          undo();
        }
      },
    }),

    // DELETE /posts/:postId
    deletePost: builder.mutation<{ message: string }, string>({
      query: (postId) => ({ url: `/posts/${postId}`, method: "DELETE" }),
      invalidatesTags: ["Feed", "UserPosts", "Profile", "Inbox", "Sent"],
    }),

    // GET /users/:username/posts?limit=&cursor=   (profile grid)
    getUserPosts: builder.infiniteQuery<UserPostsPage, string, Cursor>({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      },
      query: ({ queryArg, pageParam }) => ({
        url: `/users/${queryArg}/posts`,
        params: { limit: 12, cursor: pageParam ?? undefined },
      }),
      providesTags: (_r, _e, username) => [{ type: "UserPosts", id: username }, "UserPosts"],
    }),
  }),
});

export const {
  useCreatePostMutation,
  useGetPostQuery,
  useUpdatePostMutation,
  useDeletePostMutation,
  useGetUserPostsInfiniteQuery,
} = postApi;
