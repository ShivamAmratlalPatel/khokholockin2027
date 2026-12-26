import { createServerFn } from "@tanstack/react-start";
import {
  addParticipantSchema,
  adminSignInSchema,
  announcementIdSchema,
  announcementSchema,
  auditQuerySchema,
  correctResultSchema,
  editParticipantSchema,
  participantIdSchema,
  resultIdSchema,
  resultsQuerySchema,
  setActiveSchema,
  setApprovedSchema,
} from "./admin";
import { adminAnnouncements, adminDeleteAnnouncement, adminSaveAnnouncement } from "./admin-announcements.server";
import { adminCorrectResult, adminDeleteResult, adminExport, adminResults, adminStatistics } from "./admin-results.server";
import { adminSignIn, adminSignOut, getAdmin } from "./admin-session.server";
import { adminStory } from "./admin-story.server";
import { adminWeeklyPost } from "./admin-weekly.server";
import {
  adminAddParticipant,
  adminAuditLog,
  adminDisconnectGoogle,
  adminEditParticipant,
  adminParticipants,
  adminRecalculate,
  adminResetPasscode,
  adminSetActive,
  adminSetApproved,
} from "./admin.server";
import { storyQuerySchema } from "./story";
import { weeklyQuerySchema } from "./weekly";

// Every action below checks the administrator session on the server (asAdmin); the page is not the guard.
export const getAdminFn = createServerFn({ method: "GET" }).handler(async () => getAdmin());

export const adminSignInFn = createServerFn({ method: "POST" })
  .inputValidator((data) => adminSignInSchema.parse(data))
  .handler(async ({ data }) => adminSignIn(data.username, data.password));

export const adminSignOutFn = createServerFn({ method: "POST" }).handler(async () => {
  await adminSignOut();
  return { ok: true };
});

export const adminParticipantsFn = createServerFn({ method: "GET" }).handler(async () => adminParticipants());

export const adminResetPasscodeFn = createServerFn({ method: "POST" })
  .inputValidator((data) => participantIdSchema.parse(data))
  .handler(async ({ data }) => adminResetPasscode(data.participantId));

export const adminDisconnectGoogleFn = createServerFn({ method: "POST" })
  .inputValidator((data) => participantIdSchema.parse(data))
  .handler(async ({ data }) => adminDisconnectGoogle(data.participantId));

export const adminSetApprovedFn = createServerFn({ method: "POST" })
  .inputValidator((data) => setApprovedSchema.parse(data))
  .handler(async ({ data }) => adminSetApproved(data.participantId, data.approved));

export const adminSetActiveFn = createServerFn({ method: "POST" })
  .inputValidator((data) => setActiveSchema.parse(data))
  .handler(async ({ data }) => adminSetActive(data.participantId, data.active));

export const adminEditParticipantFn = createServerFn({ method: "POST" })
  .inputValidator((data) => editParticipantSchema.parse(data))
  .handler(async ({ data }) => adminEditParticipant(data.participantId, data.name, data.club));

export const adminAddParticipantFn = createServerFn({ method: "POST" })
  .inputValidator((data) => addParticipantSchema.parse(data))
  .handler(async ({ data }) => adminAddParticipant(data.name, data.club));

export const adminRecalculateFn = createServerFn({ method: "POST" }).handler(async () => adminRecalculate());

export const adminResultsFn = createServerFn({ method: "GET" })
  .inputValidator((data) => resultsQuerySchema.parse(data))
  .handler(async ({ data }) => adminResults(data));

export const adminCorrectResultFn = createServerFn({ method: "POST" })
  .inputValidator((data) => correctResultSchema.parse(data))
  .handler(async ({ data }) => adminCorrectResult(data));

export const adminDeleteResultFn = createServerFn({ method: "POST" })
  .inputValidator((data) => resultIdSchema.parse(data))
  .handler(async ({ data }) => adminDeleteResult(data.resultId));

export const adminStatisticsFn = createServerFn({ method: "GET" }).handler(async () => adminStatistics());

// POST: preparing an export is written to the audit log.
export const adminExportFn = createServerFn({ method: "POST" }).handler(async () => adminExport());

export const adminAnnouncementsFn = createServerFn({ method: "GET" }).handler(async () => adminAnnouncements());

export const adminSaveAnnouncementFn = createServerFn({ method: "POST" })
  .inputValidator((data) => announcementSchema.parse(data))
  .handler(async ({ data }) => adminSaveAnnouncement(data));

export const adminDeleteAnnouncementFn = createServerFn({ method: "POST" })
  .inputValidator((data) => announcementIdSchema.parse(data))
  .handler(async ({ data }) => adminDeleteAnnouncement(data.id));

export const adminAuditLogFn = createServerFn({ method: "GET" })
  .inputValidator((data) => auditQuerySchema.parse(data))
  .handler(async ({ data }) => adminAuditLog(data.page));

export const adminStoryFn = createServerFn({ method: "GET" })
  .inputValidator((data) => storyQuerySchema.parse(data))
  .handler(async ({ data }) => adminStory(data.date));

export const adminWeeklyPostFn = createServerFn({ method: "GET" })
  .inputValidator((data) => weeklyQuerySchema.parse(data))
  .handler(async ({ data }) => adminWeeklyPost(data.date));
