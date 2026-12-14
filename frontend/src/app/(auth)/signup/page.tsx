import type { Metadata } from "next";
import SignupForm from "./SignupForm";

// Client-rendered page behind login: opt out of instant-navigation validation
export const instant = false;

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return <SignupForm />;
}
