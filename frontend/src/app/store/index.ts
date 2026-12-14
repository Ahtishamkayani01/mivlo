import { configureStore } from "@reduxjs/toolkit";
import { api } from "./services/api";
import ui from "./slices/uiSlice";
import upload from "./slices/uploadSlice";
import user from "./slices/userSlice";

export const makeStore = () =>
  configureStore({
    reducer: {
      [api.reducerPath]: api.reducer,
      ui,
      upload,
      user,
    },
    middleware: (gDM) => gDM().concat(api.middleware),
    devTools: process.env.NODE_ENV !== "production",
  });

// ***** Types for factory pattern *****
export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
export type RootState = ReturnType<AppStore["getState"]>;
