// Helpers to change one post in EVERY cached list at once
// (feed pages, profile grids, the single post page) without refetching.
import type { ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";
import { api } from "./api";
import type { Post } from "../types";
import type { RootState } from "../index";

type Dispatch = ThunkDispatch<RootState, unknown, UnknownAction>;

/* eslint-disable @typescript-eslint/no-explicit-any */
export function patchPostEverywhere(
  dispatch: Dispatch,
  getState: () => RootState,
  postId: string,
  change: (post: Post) => void,
) {
  const undos: { undo: () => void }[] = [];
  const state = getState();
  const util = api.util as any;

  // home feed
  for (const arg of util.selectCachedArgsForQuery(state, "getFeed")) {
    undos.push(
      dispatch(
        util.updateQueryData("getFeed", arg, (draft: any) => {
          for (const page of draft.pages) for (const p of page.posts) if (p.id === postId) change(p);
        }),
      ),
    );
  }
  // profile grids
  for (const arg of util.selectCachedArgsForQuery(state, "getUserPosts")) {
    undos.push(
      dispatch(
        util.updateQueryData("getUserPosts", arg, (draft: any) => {
          for (const page of draft.pages) for (const p of page.posts) if (p.id === postId) change(p);
        }),
      ),
    );
  }
  // single post page: cached by the URL value (shortCode or uuid), so check the post's real id
  for (const arg of util.selectCachedArgsForQuery(state, "getPost")) {
    undos.push(
      dispatch(
        util.updateQueryData("getPost", arg, (draft: any) => {
          if (draft?.post?.id === postId) change(draft.post);
        }),
      ),
    );
  }
  return () => undos.forEach((u) => u.undo());
}
