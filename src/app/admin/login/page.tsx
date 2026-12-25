"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { PortalHeader } from "@/components/PortalHeader";
import { api } from "@/components/admin/api";
import { browserPasswordPicker, trialLoginValues } from "@/components/admin/trial-login";
import { PanelRoot } from "@/components/admin/PanelTheme";
import { MosqueLogo } from "@/components/MosqueLogo";
import { Button, FormError } from "@/components/admin/ui";
import { ROLE_LABELS, ROLES, type Role } from "@/lib/permissions";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Role | "manual" | null>(null);
  const [hint, setHint] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const signIn = async (name: string, secret: string) => {
    const { home } = await api<{ home: string }>("/api/auth/login", { method: "POST", body: { username: name, password: secret } });
    router.replace(home);
    router.refresh();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setPending("manual");
    setError("");
    setHint("");
    try {
      await signIn(username, password);
    } catch (err) {
      setError((err as Error).message);
      setPassword("");
    } finally {
      setPending(null);
    }
  };

  const quickLogin = async (role: Role) => {
    if (process.env.NODE_ENV !== "development" || pending || !formRef.current) return;
    const form = new FormData(formRef.current);
    setPending(role);
    setUsername(role);
    setPassword("");
    setError("");
    setHint("");
    try {
      const values = await trialLoginValues(role, form, browserPasswordPicker());
      if (values) {
        await signIn(values.username, values.password);
      } else {
        setHint(`Masukkan kata sandi untuk ${role}, atau gunakan isi otomatis dari peramban.`);
        passwordRef.current?.focus();
      }
    } catch (err) {
      if (err instanceof DOMException && (err.name === "NotAllowedError" || err.name === "AbortError")) {
        setHint(`Akun tersimpan tidak dipilih. Anda tetap bisa masuk sebagai ${role} dengan kata sandi.`);
      } else if (err instanceof DOMException && (err.name === "NotSupportedError" || err.name === "SecurityError")) {
        setHint(`Peramban tidak bisa mengambil sandi tersimpan. Masukkan kata sandi untuk ${role}.`);
      } else {
        setError(err instanceof Error ? err.message : "Gagal masuk cepat. Gunakan formulir login.");
      }
      passwordRef.current?.focus();
    } finally {
      setPending(null);
    }
  };

  return (
    <PanelRoot>
      <div className="main flex min-h-dvh flex-col px-4 pt-0 pb-10 sm:px-8">
        <PortalHeader />
        <main className="mx-auto my-auto w-full max-w-lg py-6 md:max-w-6xl md:py-10">
          <div className="grid overflow-hidden rounded-[24px] border-2 border-sand-strong bg-cream-2 text-ink md:grid-cols-[1.05fr_1fr]">
            <div className="relative isolate min-h-44 overflow-hidden bg-navy-dark sm:min-h-52 md:min-h-[30rem]">
              <Image
                src="/masjid/slide/gambar-masjid.jpg"
                alt="Fasad dan menara masjid kampus"
                fill
                sizes="(min-width: 1152px) 520px, (min-width: 768px) 48vw, (min-width: 576px) 512px, 100vw"
                loading="eager"
                className="-z-10 object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-navy-deep via-navy-deep/85 to-transparent px-6 pt-16 pb-6 text-white sm:px-8">
                <p className="max-w-[19ch] font-display text-2xl leading-tight font-semibold md:text-[32px]">
                  Masjid Subulussalam <span className="whitespace-nowrap">Al-Khoory</span>
                </p>
                <p className="mt-1 text-sm text-gold-light">Panel Pengelola TV</p>
              </div>
            </div>
            <form ref={formRef} method="post" onSubmit={submit} className="mx-auto flex w-full max-w-md flex-col self-center px-5 py-6 sm:px-8 sm:py-9">
              <MosqueLogo className="brand__logo mb-3 size-14" />
              <h1 className="font-display text-[28px] leading-tight font-semibold">Masuk ke panel pengurus</h1>
              <div className="rule mt-4" aria-hidden="true" />
              {process.env.NODE_ENV === "development" && (
                <fieldset disabled={pending !== null} className="mt-5">
                  <legend className="label mb-2">Masuk cepat (uji coba)</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {ROLES.map((role) => (
                      <Button key={role} variant="ghost" size="sm" loading={pending === role} onClick={() => quickLogin(role)}>
                        {ROLE_LABELS[role]}
                      </Button>
                    ))}
                  </div>
                </fieldset>
              )}
              <div className="mt-6 flex flex-col gap-4">
                <div className="field">
                  <label htmlFor="username" className="label">
                    Nama pengguna
                  </label>
                  <input
                    id="username"
                    name="username"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoFocus
                    readOnly={pending !== null}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="input"
                  />
                </div>
                <div className="field">
                  <label htmlFor="password" className="label">
                    Kata sandi
                  </label>
                  <input
                    type="password"
                    ref={passwordRef}
                    id="password"
                    name="password"
                    autoComplete="current-password"
                    aria-describedby={hint ? "petunjuk-masuk-uji" : undefined}
                    readOnly={pending !== null}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input"
                  />
                </div>
                {hint && (
                  <p id="petunjuk-masuk-uji" role="status" className="hint">
                    {hint}
                  </p>
                )}
                <FormError message={error} />
              </div>
              <Button type="submit" block loading={pending === "manual"} disabled={pending !== null || !username.trim() || !password} className="mt-6">
                Masuk
              </Button>
            </form>
          </div>
        </main>
      </div>
    </PanelRoot>
  );
}
