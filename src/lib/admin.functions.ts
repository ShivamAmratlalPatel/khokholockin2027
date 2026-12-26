import { createServerFn } from "@tanstack/react-start";
import { addParticipantSchema, adminSignInSchema, participantIdSchema, setApprovedSchema } from "./admin";
import {
  adminAddParticipant,
  adminOverview,
  adminRecalculate,
  adminResetPasscode,
  adminSetApproved,
  adminSignIn,
  adminSignOut,
  getAdmin,
} from "./admin.server";

// Every function below checks the administrator session itself; the page is not the guard.
export const getAdminFn = createServerFn({ method: "GET" }).handler(async () => getAdmin());

export const adminSignInFn = createServerFn({ method: "POST" })
  .inputValidator((data) => adminSignInSchema.parse(data))
  .handler(async ({ data }) => adminSignIn(data.username, data.password));

export const adminSignOutFn = createServerFn({ method: "POST" }).handler(async () => {
  await adminSignOut();
  return { ok: true };
});

export const adminOverviewFn = createServerFn({ method: "GET" }).handler(async () => adminOverview());

export const adminResetPasscodeFn = createServerFn({ method: "POST" })
  .inputValidator((data) => participantIdSchema.parse(data))
  .handler(async ({ data }) => adminResetPasscode(data.participantId));

export const adminSetApprovedFn = createServerFn({ method: "POST" })
  .inputValidator((data) => setApprovedSchema.parse(data))
  .handler(async ({ data }) => adminSetApproved(data.participantId, data.approved));

export const adminAddParticipantFn = createServerFn({ method: "POST" })
  .inputValidator((data) => addParticipantSchema.parse(data))
  .handler(async ({ data }) => adminAddParticipant(data.name, data.club));

export const adminRecalculateFn = createServerFn({ method: "POST" }).handler(async () => adminRecalculate());
