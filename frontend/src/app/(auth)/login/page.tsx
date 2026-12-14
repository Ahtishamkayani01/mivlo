import type { Metadata } from "next";
import LoginForm from "./LoginForm";

// Client-rendered page behind login: opt out of instant-navigation validation
export const instant = false;

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return <LoginForm />;
}
