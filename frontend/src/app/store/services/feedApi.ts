import { api } from "./api";
import type { Cursor, FeedPost, Page } from "../types";

export const feedApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // GET /feed?limit=&cursor=   (infinite scroll)
    getFeed: builder.infiniteQuery<{ posts: FeedPost[] } & Page, void, Cursor>({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      },
      query: ({ pageParam }) => ({
        url: "/feed",
        params: { limit: 10, cursor: pageParam ?? undefined },
      }),
      providesTags: ["Feed"],
    }),
  }),
});

export const { useGetFeedInfiniteQuery } = feedApi;
