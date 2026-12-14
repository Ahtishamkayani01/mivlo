"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Moon, Sun } from "lucide-react";
import { useDeleteAvatarMutation, useUpdateAvatarMutation, useUpdateMeMutation } from "@/app/store/services/userApi";
import { errorMessage } from "@/app/store/services/api";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { patchUser } from "@/app/store/slices/userSlice";
import { setTheme, showToast } from "@/app/store/slices/uiSlice";
import { useLogout } from "@/components/layout/Sidebar";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Input";
import { cn, LIMITS } from "@/lib/utils";

function AvatarSection() {
  const dispatch = useAppDispatch();
  const me = useAppSelector((s) => s.user.user)!;
  const inputRef = useRef<HTMLInputElement>(null);
  const [upload, up] = useUpdateAvatarMutation();
  const [remove, rm] = useDeleteAvatarMutation();

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > LIMITS.IMAGE_MAX_MB * 1024 * 1024) return dispatch(showToast(`Image must be at most ${LIMITS.IMAGE_MAX_MB} MB`, "error"));
    const form = new FormData();
    form.append("image", f);
    try {
      const res = await upload(form).unwrap();
      dispatch(patchUser({ avatarUrl: res.user.avatarUrl }));
      dispatch(showToast("Profile photo updated"));
    } catch (e) {
      dispatch(showToast(errorMessage(e), "error"));
    }
  };

  const onRemove = async () => {
    try {
      await remove().unwrap();
      dispatch(patchUser({ avatarUrl: null }));
      dispatch(showToast("Profile photo removed"));
    } catch (e) {
      dispatch(showToast(errorMessage(e), "error"));
    }
  };

  return (
    <div className="flex items-center gap-4 rounded-2xl bg-surface p-4">
      <Avatar user={me} size={64} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{me.username}</p>
        <p className="truncate text-sm text-muted">{me.name}</p>
      </div>
      <div className="flex flex-col gap-1 sm:flex-row">
        <Button size="sm" onClick={() => inputRef.current?.click()} loading={up.isLoading}>Change photo</Button>
        {me.avatarUrl && <Button size="sm" variant="ghost" onClick={onRemove} loading={rm.isLoading} className="text-danger">Remove</Button>}
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}

function ProfileForm() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const me = useAppSelector((s) => s.user.user)!;
  const [form, setForm] = useState({ name: me.name ?? "", bio: me.bio ?? "", username: me.username });
  const [error, setError] = useState<string | null>(null);
  const [update, { isLoading }] = useUpdateMeMutation();

  // send only what changed (PATCH = partial update)
  const changes: Record<string, string> = {};
  if (form.name !== (me.name ?? "")) changes.name = form.name;
  if (form.bio !== (me.bio ?? "")) changes.bio = form.bio;
  if (form.username.trim().toLowerCase() !== me.username) changes.username = form.username.trim().toLowerCase();
  const dirty = Object.keys(changes).length > 0;
  const usernameError = changes.username !== undefined && !LIMITS.USERNAME_REGEX.test(changes.username) ? "3–30 characters: a–z, 0–9, . or _" : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await update(changes).unwrap();
      dispatch(patchUser(res.user));
      dispatch(showToast("Profile saved"));
      if (changes.username) router.replace(`/u/${res.user.username}`);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Name">
        <Input value={form.name} maxLength={LIMITS.NAME_MAX} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" />
      </Field>
      <Field label="Username" error={usernameError} hint="Your link: /u/your-username. Changing it keeps you logged in.">
        <Input value={form.username} maxLength={30} onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })} />
      </Field>
      <Field label="Bio" hint={`${form.bio.length}/${LIMITS.BIO_MAX}`}>
        <Textarea rows={3} value={form.bio} maxLength={LIMITS.BIO_MAX} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Tell people about yourself" />
      </Field>
      {error && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
      <Button type="submit" disabled={!dirty || !!usernameError} loading={isLoading}>Save changes</Button>
    </form>
  );
}

export default function SettingsView() {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((s) => s.ui.theme);
  const me = useAppSelector((s) => s.user.user)!;
  const logout = useLogout();

  const themeBtn = (t: "light" | "dark", Icon: typeof Sun, label: string) => (
    <button
      onClick={() => dispatch(setTheme(t))}
      className={cn("flex flex-1 items-center justify-center gap-2 rounded-xl border-2 p-4 text-sm font-semibold transition-colors", theme === t ? "border-accent bg-accent-soft text-accent" : "border-line hover:bg-surface")}
    >
      <Icon className="size-5" /> {label}
    </button>
  );

  return (
    <div className="w-full max-w-[600px] space-y-8 p-4 sm:py-8">
      <h1 className="text-2xl font-bold">Settings</h1>

      <section className="space-y-4">
        <h2 className="font-semibold">Edit profile</h2>
        <AvatarSection />
        <ProfileForm />
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Appearance</h2>
        <div className="flex gap-3">
          {themeBtn("light", Sun, "Light")}
          {themeBtn("dark", Moon, "Dark")}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Account</h2>
        <div className="rounded-2xl bg-surface p-4 text-sm">
          <p><span className="text-muted">Email:</span> {me.email}</p>
          <p className="mt-1"><span className="text-muted">Birthday:</span> {new Date(me.dateOfBirth).toLocaleDateString(undefined, { dateStyle: "long", timeZone: "UTC" })}</p>
        </div>
        <Button variant="secondary" onClick={logout} className="w-full text-danger">
          <LogOut className="size-4" /> Log out
        </Button>
      </section>
    </div>
  );
}
