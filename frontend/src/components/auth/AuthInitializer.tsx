"use client";
import { useEffect } from "react";
import { useAppDispatch } from "@/app/store/hooks";
import { clearUserData, setToken, setUser, TOKEN_KEY } from "@/app/store/slices/userSlice";
import { useLazyGetMeQuery } from "@/app/store/services/authApi";

// On app start: is there a saved token? If yes, ask the backend who we are.
export default function AuthInitializer() {
  const dispatch = useAppDispatch();
  const [getMe] = useLazyGetMeQuery();

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      dispatch(clearUserData());
      return;
    }
    dispatch(setToken(token));
    getMe()
      .unwrap()
      .then((res) => dispatch(setUser(res.user)))
      .catch(() => dispatch(clearUserData()));
  }, [dispatch, getMe]);

  return null;
}
