export type GoogleAuthResult =
  | { ok: true; status: "connected" | "signed-in" | "already-connected" }
  | { ok: false; error: string };

export type GoogleUserLike = {
  app_metadata: Record<string, unknown>;
  identities?: { provider: string }[] | null;
};

/** Only a verified Google identity may be linked; an email/password auth user is not enough. */
export function isGoogleUser(user: GoogleUserLike): boolean {
  const metadata = user.app_metadata;
  if (metadata["provider"] === "google") return true;
  const providers = metadata["providers"];
  if (Array.isArray(providers) && providers.includes("google")) return true;
  return user.identities?.some((identity) => identity.provider === "google") ?? false;
}
