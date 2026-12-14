import { createSlice, PayloadAction } from "@reduxjs/toolkit";

// One post being uploaded in the background (the user can keep browsing).
//  uploading  = bytes are going from the browser to our backend (progress 0-100)
//  processing = all bytes sent; the backend is pushing them to Cloudinary + saving
//  done/error = finished
export type UploadStatus = "uploading" | "processing" | "done" | "error";

export type UploadJob = {
  id: string;
  count: number; // how many files
  hasVideo: boolean;
  previewUrl: string | null; // small local preview (first image), null for a video-first post
  status: UploadStatus;
  progress: number; // 0-100, only meaningful while "uploading"
  shortCode: string | null; // new post's short code, set when done
  error: string | null; // set when failed
};

type UploadState = { jobs: UploadJob[] };
const initialState: UploadState = { jobs: [] };

const find = (s: UploadState, id: string) => s.jobs.find((j) => j.id === id);

const uploadSlice = createSlice({
  name: "upload",
  initialState,
  reducers: {
    uploadStarted: (s, a: PayloadAction<Omit<UploadJob, "status" | "progress" | "shortCode" | "error">>) => {
      s.jobs.push({ ...a.payload, status: "uploading", progress: 0, shortCode: null, error: null });
    },
    uploadRestarted: (s, a: PayloadAction<string>) => {
      const j = find(s, a.payload);
      if (j) Object.assign(j, { status: "uploading", progress: 0, error: null });
    },
    uploadProgress: (s, a: PayloadAction<{ id: string; progress: number }>) => {
      const j = find(s, a.payload.id);
      if (j && j.status === "uploading") j.progress = a.payload.progress;
    },
    uploadProcessing: (s, a: PayloadAction<string>) => {
      const j = find(s, a.payload);
      if (j) Object.assign(j, { status: "processing", progress: 100 });
    },
    uploadDone: (s, a: PayloadAction<{ id: string; shortCode: string }>) => {
      const j = find(s, a.payload.id);
      if (j) Object.assign(j, { status: "done", shortCode: a.payload.shortCode });
    },
    uploadFailed: (s, a: PayloadAction<{ id: string; error: string }>) => {
      const j = find(s, a.payload.id);
      if (j) Object.assign(j, { status: "error", error: a.payload.error });
    },
    uploadRemoved: (s, a: PayloadAction<string>) => {
      s.jobs = s.jobs.filter((j) => j.id !== a.payload);
    },
  },
});

export const {
  uploadStarted,
  uploadRestarted,
  uploadProgress,
  uploadProcessing,
  uploadDone,
  uploadFailed,
  uploadRemoved,
} = uploadSlice.actions;
export default uploadSlice.reducer;
