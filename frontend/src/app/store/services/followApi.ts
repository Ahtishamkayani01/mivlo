import { api } from "./api";
import type { Cursor, FollowUser, Page } from "../types";
import type { RootState } from "../index";

type FollowResponse = { message: string; following: boolean; followerCount: number };
type FollowListPage = { count: number; users: FollowUser[] } & Page;

/* eslint-disable @typescript-eslint/no-explicit-any */
// flip the Follow button everywhere the user is shown (profile header + search results)
function patchFollow(dispatch: any, getState: () => RootState, username: string, following: boolean, followerCount?: number) {
  const util = api.util as any;
  const undos: { undo: () => void }[] = [];
  undos.push(
    dispatch(
      util.updateQueryData("getProfile", username, (d: any) => {
        if (!d?.user) return;
        if (followerCount !== undefined) d.user.followerCount = followerCount;
        else if (d.user.isFollowing !== following) d.user.followerCount += following ? 1 : -1;
        d.user.isFollowing = following;
      }),
    ),
  );
  for (const q of util.selectCachedArgsForQuery(getState(), "searchUsers")) {
    undos.push(
      dispatch(
        util.updateQueryData("searchUsers", q, (d: any) => {
          for (const page of d.pages) for (const u of page.users) if (u.username === username) u.isFollowing = following;
        }),
      ),
    );
  }
  return () => undos.forEach((u) => u.undo());
}

export const followApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // POST /users/:username/follow
    followUser: builder.mutation<FollowResponse, string>({
      query: (username) => ({ url: `/users/${username}/follow`, method: "POST" }),
      async onQueryStarted(username, { dispatch, getState, queryFulfilled }) {
        const undo = patchFollow(dispatch, getState as () => RootState, username, true);
        try {
          const { data } = await queryFulfilled;
          patchFollow(dispatch, getState as () => RootState, username, true, data.followerCount);
        } catch {
          undo();
        }
      },
      // their posts now belong in my feed; my "following" count changed
      invalidatesTags: ["Feed", "FollowList", "Profile"],
    }),

    // DELETE /users/:username/follow
    unfollowUser: builder.mutation<FollowResponse, string>({
      query: (username) => ({ url: `/users/${username}/follow`, method: "DELETE" }),
      async onQueryStarted(username, { dispatch, getState, queryFulfilled }) {
        const undo = patchFollow(dispatch, getState as () => RootState, username, false);
        try {
          const { data } = await queryFulfilled;
          patchFollow(dispatch, getState as () => RootState, username, false, data.followerCount);
        } catch {
          undo();
        }
      },
      invalidatesTags: ["Feed", "FollowList", "Profile"],
    }),

    // GET /users/:username/followers?limit=&cursor=
    getFollowers: builder.infiniteQuery<FollowListPage, string, Cursor>({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      },
      query: ({ queryArg, pageParam }) => ({
        url: `/users/${queryArg}/followers`,
        params: { limit: 20, cursor: pageParam ?? undefined },
      }),
      providesTags: ["FollowList"],
    }),

    // GET /users/:username/following?limit=&cursor=
    getFollowing: builder.infiniteQuery<FollowListPage, string, Cursor>({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      },
      query: ({ queryArg, pageParam }) => ({
        url: `/users/${queryArg}/following`,
        params: { limit: 20, cursor: pageParam ?? undefined },
      }),
      providesTags: ["FollowList"],
    }),
  }),
});

export const {
  useFollowUserMutation,
  useUnfollowUserMutation,
  useGetFollowersInfiniteQuery,
  useGetFollowingInfiniteQuery,
} = followApi;
