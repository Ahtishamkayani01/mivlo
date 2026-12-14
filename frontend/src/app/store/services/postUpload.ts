// Background post upload with progress.
// RTK Query uses fetch(), and fetch() can't report UPLOAD progress, so this one request
// uses XMLHttpRequest instead. It runs outside any component: the user can leave the
// create page and keep browsing while it uploads (only a full page reload stops it).
import { api, API_URL } from "./api";
import { clearUserData } from "../slices/userSlice";
import {
  uploadDone,
  uploadFailed,
  uploadProcessing,
  uploadProgress,
  uploadRemoved,
  uploadRestarted,
  uploadStarted,
} from "../slices/uploadSlice";
import type { AppDispatch, RootState } from "../index";

type Thunk = (dispatch: AppDispatch, getState: () => RootState) => void;
type Payload = { files: File[]; caption: string; previewUrl: string | null };

// Files can't live in Redux (not serializable), so keep them here for "Retry".
const pending = new Map<string, Payload>();

export const startPostUpload =
  (files: File[], caption: string): Thunk =>
  (dispatch, getState) => {
    const id = crypto.randomUUID();
    const first = files[0];
    const previewUrl = first && first.type.startsWith("image/") ? URL.createObjectURL(first) : null;
    pending.set(id, { files, caption, previewUrl });
    dispatch(
      uploadStarted({
        id,
        count: files.length,
        hasVideo: files.some((f) => f.type.startsWith("video/")),
        previewUrl,
      }),
    );
    send(id, dispatch, getState);
  };

export const retryPostUpload =
  (id: string): Thunk =>
  (dispatch, getState) => {
    if (!pending.has(id)) return;
    dispatch(uploadRestarted(id));
    send(id, dispatch, getState);
  };

export const dismissPostUpload =
  (id: string): Thunk =>
  (dispatch) => {
    const job = pending.get(id);
    if (job?.previewUrl) URL.revokeObjectURL(job.previewUrl);
    pending.delete(id);
    dispatch(uploadRemoved(id));
  };

function send(id: string, dispatch: AppDispatch, getState: () => RootState) {
  const job = pending.get(id);
  if (!job) return;

  // same multipart body as before: every file in "media" (slide order) + "caption"
  const form = new FormData();
  job.files.forEach((f) => form.append("media", f));
  if (job.caption) form.append("caption", job.caption);

  const xhr = new XMLHttpRequest();
  xhr.open("POST", `${API_URL}/posts`);
  const token = getState().user.token;
  if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);

  let last = -1;
  xhr.upload.onprogress = (e) => {
    if (!e.lengthComputable) return;
    const pct = Math.min(99, Math.floor((e.loaded / e.total) * 100));
    if (pct !== last) {
      last = pct; // dispatch only when the whole number changes
      dispatch(uploadProgress({ id, progress: pct }));
    }
  };
  // all bytes reached our server; now it uploads to Cloudinary and saves the post
  xhr.upload.onload = () => dispatch(uploadProcessing(id));

  xhr.onload = () => {
    let body: { message?: string; post?: { id: string; shortCode: string } } = {};
    try {
      body = JSON.parse(xhr.responseText);
    } catch {}

    if (xhr.status === 201 && body.post) {
      dispatch(uploadDone({ id, shortCode: body.post.shortCode }));
      // refresh every list that should now show the new post
      dispatch(api.util.invalidateTags(["Feed", "UserPosts", "Profile"]));
      const p = pending.get(id);
      pending.set(id, { files: [], caption: "", previewUrl: p?.previewUrl ?? null }); // free the File objects
      return;
    }
    if (xhr.status === 401) dispatch(clearUserData()); // session expired, same as baseQueryWithReauth
    dispatch(uploadFailed({ id, error: body.message ?? "Upload failed" }));
  };
  xhr.onerror = () =>
    dispatch(uploadFailed({ id, error: "Cannot reach the server. Check your connection." }));

  xhr.send(form);
}
