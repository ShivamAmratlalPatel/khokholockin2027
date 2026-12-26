import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { completeGoogleAuthFn } from "@/lib/activity-log.functions";
import { cn } from "@/lib/utils";

type Mode = "sign-in" | "connect";
type Intent = { mode: Mode; at: number };
const INTENT_KEY = "kkli-google-intent";
const INTENT_TTL = 15 * 60 * 1000;

function writeIntent(mode: Mode) {
  try {
    window.sessionStorage.setItem(
      INTENT_KEY,
      JSON.stringify({ mode, at: Date.now() } satisfies Intent),
    );
  } catch {
    // The direct popup flow still works when browser storage is unavailable.
  }
}

function clearIntent() {
  try {
    window.sessionStorage.removeItem(INTENT_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}

function readIntent(): Intent | null {
  try {
    const raw = window.sessionStorage.getItem(INTENT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") throw new Error("Invalid intent");
    const value = parsed as Record<string, unknown>;
    const mode = value["mode"];
    const at = value["at"];
    if (
      (mode !== "sign-in" && mode !== "connect") ||
      typeof at !== "number" ||
      Date.now() - at > INTENT_TTL
    ) {
      clearIntent();
      return null;
    }
    return { mode, at };
  } catch {
    clearIntent();
    return null;
  }
}

function GoogleLogo() {
  return (
    <svg
      aria-hidden="true"
      className="size-[18px] shrink-0"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function GoogleButton({ mode }: { mode: Mode }) {
  const queryClient = useQueryClient();
  const complete = useServerFn(completeGoogleAuthFn);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: () => complete(),
    onSuccess: async (result) => {
      clearIntent();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ["log"] });
    },
    onError: () => {
      clearIntent();
      setError("Google sign-in couldn't be completed. Please try again.");
    },
  });

  const start = async () => {
    if (starting || mutation.isPending) return;
    setError(null);
    writeIntent(mode);
    setStarting(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/log`,
      });
      if (result.redirected) return;
      if (result.error) {
        clearIntent();
        setError("Google sign-in couldn't be started. Please try again.");
        return;
      }
      // The editor preview completes in a popup; full-page redirects are handled by GoogleAuthBridge.
      mutation.mutate(undefined);
    } catch {
      clearIntent();
      setError("Google sign-in couldn't be started. Please try again.");
    } finally {
      setStarting(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => void start()}
        disabled={starting || mutation.isPending}
        aria-label="Continue with Google"
        className="flex h-12 w-full items-center justify-center gap-2.5 rounded-sm border px-3 text-sm font-medium disabled:opacity-60"
        style={{ backgroundColor: "#131314", borderColor: "#8E918F", color: "#E3E3E3" }}
      >
        <GoogleLogo />
        {starting || mutation.isPending ? "Connecting…" : "Continue with Google"}
      </button>
      {error ? (
        <p role="alert" className="mt-2 text-sm font-semibold text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Completes a full-page Google return only when this browser started that flow. */
export function GoogleAuthBridge() {
  const queryClient = useQueryClient();
  const complete = useServerFn(completeGoogleAuthFn);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  const started = useRef(false);
  const mutation = useMutation({
    mutationFn: () => complete(),
    onSuccess: async (result) => {
      clearIntent();
      if (!result.ok) {
        setNotice({ text: result.error, error: true });
        return;
      }
      setNotice({
        text:
          result.status === "signed-in"
            ? "Google sign-in complete."
            : result.status === "connected"
              ? "Google is now connected to your participant account."
              : "Google is already connected.",
        error: false,
      });
      await queryClient.invalidateQueries({ queryKey: ["log"] });
    },
    onError: () => {
      clearIntent();
      setNotice({ text: "Google sign-in couldn't be completed. Please try again.", error: true });
    },
  });

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!readIntent()) return;
    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!data.session) {
          clearIntent();
          return;
        }
        mutation.mutate(undefined);
      })
      .catch(() => {
        clearIntent();
        setNotice({ text: "Google sign-in couldn't be completed. Please try again.", error: true });
      });
  }, [mutation]);

  if (!notice) return null;
  return (
    <p
      role={notice.error ? "alert" : "status"}
      className={cn(
        "mt-4 rounded-sm border px-4 py-3 text-sm font-semibold",
        notice.error ? "border-destructive/50 text-destructive" : "border-success/50 text-success",
      )}
    >
      {notice.text}
    </p>
  );
}

export function GoogleConnectPanel({ linked }: { linked: boolean }) {
  return (
    <section
      aria-labelledby="google-connect-heading"
      className="rounded-sm border border-border bg-card p-4 sm:p-5"
    >
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-glow">
        Optional shortcut
      </p>
      <h2
        id="google-connect-heading"
        className="mt-1 font-display text-2xl font-extrabold uppercase leading-none"
      >
        Faster sign-in
      </h2>
      {linked ? (
        <p role="status" className="mt-3 text-sm font-semibold text-success">
          Google is connected. Next time, choose Continue with Google instead of entering your
          passcode.
        </p>
      ) : (
        <>
          <p className="mt-2 text-sm text-muted-foreground">
            Connect your Google account now. Your personal passcode still works, and connecting is
            optional.
          </p>
          <div className="mt-4">
            <GoogleButton mode="connect" />
          </div>
        </>
      )}
    </section>
  );
}
