"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { useLazyCheckUsernameQuery, useSignupMutation } from "@/app/store/services/authApi";
import { errorMessage } from "@/app/store/services/api";
import { useAppDispatch } from "@/app/store/hooks";
import { setCredentials } from "@/app/store/slices/userSlice";
import { Field, Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { useDebounce } from "@/lib/useDebounce";
import { cn, LIMITS } from "@/lib/utils";

// same password rules as backend/src/utils/validators.ts
const RULES = [
  { label: "8+ characters", test: (p: string) => p.length >= 8 && p.length <= 72 },
  { label: "lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { label: "uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "number", test: (p: string) => /[0-9]/.test(p) },
  { label: "special character", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

export default function SignupForm() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [signup, { isLoading }] = useSignupMutation();
  const [checkUsername, check] = useLazyCheckUsernameQuery();

  const [form, setForm] = useState({ username: "", email: "", password: "", name: "", dateOfBirth: "" });
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: k === "username" ? e.target.value.toLowerCase() : e.target.value }));

  // live "is this username free?" while typing (GET /auth/check-username)
  const username = useDebounce(form.username.trim());
  const usernameValid = LIMITS.USERNAME_REGEX.test(username);
  useEffect(() => {
    if (usernameValid) checkUsername(username);
  }, [username, usernameValid, checkUsername]);

  let usernameHint: React.ReactNode = "3–30 characters: a–z, 0–9, . or _";
  let usernameError: string | null = null;
  if (username && !usernameValid) usernameError = "Only a–z, 0–9, . and _ (3–30 characters)";
  else if (usernameValid && check.data?.username === username) {
    if (check.data.available) usernameHint = <span className="text-green-600 dark:text-green-400">✓ {username} is available</span>;
    else usernameError = check.data.message;
  }

  const passwordOk = RULES.every((r) => r.test(form.password));
  const today = new Date().toISOString().slice(0, 10);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await signup({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        dateOfBirth: form.dateOfBirth,
        name: form.name.trim() || undefined,
      }).unwrap();
      dispatch(setCredentials({ user: res.user, token: res.token }));
      router.replace("/");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="mt-1 text-sm text-muted">Sign up to share photos with your friends.</p>
      </div>
      <Field label="Username" hint={usernameHint} error={usernameError}>
        <Input required autoComplete="username" value={form.username} onChange={set("username")} placeholder="ahtisham" maxLength={30} />
      </Field>
      <Field label="Name (optional)">
        <Input autoComplete="name" value={form.name} onChange={set("name")} placeholder="Your name" maxLength={LIMITS.NAME_MAX} />
      </Field>
      <Field label="Email">
        <Input type="email" required autoComplete="email" value={form.email} onChange={set("email")} placeholder="you@example.com" />
      </Field>
      <Field label="Date of birth">
        <Input type="date" required max={today} value={form.dateOfBirth} onChange={set("dateOfBirth")} />
      </Field>
      <Field label="Password">
        <Input type="password" required autoComplete="new-password" value={form.password} onChange={set("password")} placeholder="••••••••" />
      </Field>
      {form.password && (
        <ul className="grid grid-cols-2 gap-1 text-xs">
          {RULES.map((r) => {
            const ok = r.test(form.password);
            return (
              <li key={r.label} className={cn("flex items-center gap-1", ok ? "text-green-600 dark:text-green-400" : "text-muted")}>
                {ok ? <Check className="size-3.5" /> : <X className="size-3.5" />} {r.label}
              </li>
            );
          })}
        </ul>
      )}
      {error && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
      <Button type="submit" className="w-full" loading={isLoading} disabled={!passwordOk || !!usernameError}>
        Sign up
      </Button>
      <p className="text-center text-sm text-muted">
        Have an account?{" "}
        <Link href="/login" className="font-semibold text-accent hover:text-accent-hover">Log in</Link>
      </p>
    </form>
  );
}
