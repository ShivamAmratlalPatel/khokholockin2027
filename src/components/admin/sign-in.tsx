import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ADMIN_PASSWORD_MIN } from "@/lib/admin";
import { adminSignInFn } from "@/lib/admin.functions";
import { cn } from "@/lib/utils";
import { card, goldButton, heading, inputClass } from "./shared";

export function AdminSignIn() {
  const queryClient = useQueryClient();
  const signIn = useServerFn(adminSignInFn);
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: (input: { username: string; password: string }) => signIn({ data: input }),
    onSuccess: async (result) => {
      if (!result.ok) return setError(result.error);
      setPassword("");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: () => setError("Something went wrong. Please try again."),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (username.trim().length < 3 || !password) return setError("Enter your administrator name and password.");
    setError(null);
    mutation.mutate({ username, password });
  };
  return (
    <form onSubmit={submit} noValidate className={cn(card, "mx-auto max-w-xl")}>
      <h2 className={heading}>Administrator sign-in</h2>
      <p className="mt-2 text-sm text-muted-foreground">Participants log their activity on the Log page. This sign-in is separate and for organisers only.</p>
      <div className="mt-4 space-y-4">
        <div>
          <label htmlFor="admin-username" className="text-sm font-bold">Administrator name</label>
          <input id="admin-username" value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" autoCapitalize="none" maxLength={40} className={cn(inputClass, "mt-2")} />
        </div>
        <div>
          <label htmlFor="admin-password" className="text-sm font-bold">Password</label>
          <input id="admin-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" maxLength={200} className={cn(inputClass, "mt-2")} />
          <p className="mt-1 text-xs text-muted-foreground">At least {ADMIN_PASSWORD_MIN} characters.</p>
        </div>
      </div>
      {error ? <p role="alert" className="mt-3 text-sm font-semibold text-destructive">{error}</p> : null}
      <button type="submit" disabled={mutation.isPending} className={cn(goldButton, "mt-5 h-12 w-full")}>
        {mutation.isPending ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}
