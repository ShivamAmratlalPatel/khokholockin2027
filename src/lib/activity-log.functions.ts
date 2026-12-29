import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { changePasscodeSchema, parseEntrySubmission, signInSchema } from "./activity-log";
import {
  changePasscode,
  completeGoogleAuth,
  getMe,
  getMyEntries,
  listParticipants,
  saveEntry,
  signIn,
  signOut,
} from "./activity-log.server";

// Names are public so people can pick themselves. Everything else reads the signed-in person from the session.
export const listParticipantsFn = createServerFn({ method: "GET" }).handler(async () => listParticipants());

export const getMeFn = createServerFn({ method: "GET" }).handler(async () => getMe());

export const signInFn = createServerFn({ method: "POST" })
  .inputValidator((data) => signInSchema.parse(data))
  .handler(async ({ data }) => signIn(data.participantId, data.passcode));

export const completeGoogleAuthFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.auth.getUser();
    if (error || !data.user) return { ok: false, error: "Google sign-in couldn't be verified. Please try again." } as const;
    return completeGoogleAuth(data.user);
  });

export const changePasscodeFn = createServerFn({ method: "POST" })
  .inputValidator((data) => changePasscodeSchema.parse(data))
  .handler(async ({ data }) => changePasscode(data.current, data.next));

export const signOutFn = createServerFn({ method: "POST" }).handler(async () => {
  await signOut();
  return { ok: true };
});

export const getMyEntriesFn = createServerFn({ method: "GET" }).handler(async () => getMyEntries());

export const saveEntryFn = createServerFn({ method: "POST" })
  .inputValidator((data) => parseEntrySubmission(data))
  .handler(async ({ data }) => saveEntry(data.input, data.evidence));
