"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { authClient } from "@/lib/auth-client";

type AuthMode = "login" | "register";

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const requestedCallback = searchParams.get("callbackURL");

  const callbackURL =
    requestedCallback?.startsWith("/") &&
    !requestedCallback.startsWith("//") &&
    !requestedCallback.includes("\\")
      ? requestedCallback
      : "/dashboard";

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const debug = process.env.NODE_ENV === "development";

  useEffect(() => {
    if (debug) {
      console.log("[AUTH DEBUG] AuthForm mounted");
    }
  }, [debug]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (debug) {
      console.log("[AUTH DEBUG] Form submit handler entered");
    }

    setBusy(true);
    setError("");

    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");

    if (debug) {
      console.log("[AUTH DEBUG] Form data collected");
      console.log("[AUTH DEBUG] Calling authentication method");
    }

    try {
      const result =
        mode === "register"
          ? await authClient.signUp.email({
              name: String(data.get("name") ?? "").trim(),
              email,
              password,
              callbackURL,
            })
          : await authClient.signIn.email({
              email,
              password,
              callbackURL,
            });

      if (debug) {
        console.log("[AUTH DEBUG] Authentication response received");
        console.log("[AUTH DEBUG] Has error:", Boolean(result.error));
      }

      if (result.error) {
        throw new Error(
          result.error.message || "We could not complete your request."
        );
      }

      if (debug) {
        console.log("[AUTH DEBUG] Authentication successful");
        console.log("[AUTH DEBUG] Redirecting to:", callbackURL);
      }

      router.replace(callbackURL);
      router.refresh();
    } catch (cause) {
      if (debug) {
        console.error("[AUTH DEBUG] Authentication failed:", cause);
      }

      setError(
        cause instanceof Error
          ? cause.message
          : "We could not complete your request."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="mt-8 space-y-5"
      onSubmit={submit}
      onInvalidCapture={(event) => {
        if (debug) {
          const target = event.target;

          if (target instanceof HTMLInputElement) {
            console.warn("[AUTH DEBUG] Browser validation failed:", {
              field: target.name,
              validity: target.validity.valid,
              valueMissing: target.validity.valueMissing,
              typeMismatch: target.validity.typeMismatch,
              tooShort: target.validity.tooShort,
            });
          }
        }
      }}
    >
      {mode === "register" && (
        <label className="block text-sm font-medium">
          Your name
          <input
            autoComplete="name"
            name="name"
            required
            maxLength={100}
            className="mt-2 h-12 w-full rounded-xl border border-border bg-white/75 px-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
      )}

      <label className="block text-sm font-medium">
        Email address
        <input
          autoComplete="email"
          type="email"
          name="email"
          required
          maxLength={254}
          className="mt-2 h-12 w-full rounded-xl border border-border bg-white/75 px-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>

      <div className="text-sm font-medium">
        <label htmlFor="auth-password">Password</label>

        <div className="relative mt-2">
          <input
            id="auth-password"
            autoComplete={
              mode === "register" ? "new-password" : "current-password"
            }
            type={showPassword ? "text" : "password"}
            name="password"
            required
            minLength={mode === "register" ? 8 : 1}
            maxLength={128}
            aria-describedby={
              mode === "register" ? "password-hint" : undefined
            }
            className="h-12 w-full rounded-xl border border-border bg-white/75 pl-4 pr-14 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />

          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((visible) => !visible)}
            className="absolute inset-y-0 right-1 my-auto grid size-10 place-items-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" className="size-5" />
            ) : (
              <Eye aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>

        {mode === "register" && (
          <span
            id="password-hint"
            className="mt-1 block text-xs text-muted-foreground"
          >
            Use at least 8 characters.
          </span>
        )}
      </div>

      {mode === "login" && (
        <div className="text-right">
          <Link
            className="text-sm text-primary underline-offset-4 hover:underline"
            href="/forgot-password"
          >
            Forgot password?
          </Link>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        onClick={() => {
          if (debug) {
            console.log("[AUTH DEBUG] Sign In button clicked");
          }
        }}
        className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground shadow-elegant transition hover:brightness-110 disabled:cursor-wait disabled:opacity-65"
      >
        {busy
          ? "Please wait…"
          : mode === "register"
            ? "Create your account"
            : "Sign in"}
      </button>

      <p className="text-center text-sm text-muted-foreground">
        {mode === "register"
          ? "Already have an account?"
          : "New to Everafter?"}{" "}
        <Link
          className="font-medium text-primary underline-offset-4 hover:underline"
          href={mode === "register" ? "/login" : "/register"}
        >
          {mode === "register" ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}