import { createServerFn } from "@tanstack/react-start";
import { changePasscodeSchema, entryInputSchema, signInSchema } from "./activity-log";
import {
  changePasscode,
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

export const changePasscodeFn = createServerFn({ method: "POST" })
  .inputValidator((data) => changePasscodeSchema.parse(data))
  .handler(async ({ data }) => changePasscode(data.current, data.next));

export const signOutFn = createServerFn({ method: "POST" }).handler(async () => {
  await signOut();
  return { ok: true };
});

export const getMyEntriesFn = createServerFn({ method: "GET" }).handler(async () => getMyEntries());

export const saveEntryFn = createServerFn({ method: "POST" })
  .inputValidator((data) => entryInputSchema.parse(data))
  .handler(async ({ data }) => saveEntry(data));
