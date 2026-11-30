import { Worker } from "bullmq";
import { valkeyConnection } from "../../config/valkey.js";
import { sendEmail } from "../../services/email.service.js";
import { EMAIL_JOBS } from "../email.jobs.js";
import { accountPendingTemplate } from "../../templates/email/account-pending.template.js";
import { accountDeniedTemplate } from "../../templates/email/account-denied.template.js";
import { verifyEmailTemplate } from "../../templates/email/verify-email.template.js";
import { accountApprovedTemplate } from "../../templates/email/account-approved.template.js";
import { requestApprovedTemplate } from "../../templates/email/request-approved.template.js";
import { requestReleasedTemplate } from "../../templates/email/request-released.template.js";
import { requestRejectedTemplate } from "../../templates/email/request-rejected.template.js";
import { reportApprovedTemplate } from "../../templates/email/report-approved.template.js";
import { reportRejectedTemplate } from "../../templates/email/report-rejected.template.js";
import { passwordResetOtpTemplate } from "../../templates/email/password-reset-otp.template.js";
import { openOtp } from "../../utils/passwordReset.js";

const emailWorker = new Worker(
  "emailQueue",
  async (job) => {
    const { type, data } = job.data;

    const handlers = {
      // The link arrives encrypted and is only opened here; provider errors are reduced to a status
      // so the link never reaches the logs.
      [EMAIL_JOBS.VERIFY_EMAIL]: async () => {
        const link = openOtp(data.sealedLink);
        try {
          return await sendEmail({
            to: data.to,
            subject: "Verify your AgriCentral email",
            html: verifyEmailTemplate({
              name: data.name,
              link,
              adminCreated: data.adminCreated,
              expiresInHours: data.expiresInHours,
            }),
            text: `Hi ${data.name || "there"}, confirm your email for AgriCentral by opening this link: ${link} (it expires in ${data.expiresInHours} hours).`,
          });
        } catch (err) {
          throw new Error(`Verification email failed (status ${err?.statusCode ?? err?.status ?? "unknown"})`);
        }
      },

      [EMAIL_JOBS.ACCOUNT_DENIED]: async () => {
        return sendEmail({
          to: data.to,
          subject: "Your AgriCentral registration was not approved",
          html: accountDeniedTemplate({ name: data.name, reason: data.reason }),
          text: `Hi ${data.name || "there"}, an administrator did not approve your AgriCentral FAR registration.${data.reason ? `\n\nReason: ${data.reason}\n\n` : " "}If you think this was a mistake, contact your local agriculture office; you may sign up again.`,
        });
      },

      [EMAIL_JOBS.ACCOUNT_PENDING]: async () => {
        return sendEmail({
          to: data.to,
          subject: "Welcome to AgriCentral — your account is waiting for approval",
          html: accountPendingTemplate({ name: data.name }),
          text: `Hi ${data.name || "there"}, thank you for creating your AgriCentral FAR account. An administrator will review it before you can sign in, and we'll email you once it's approved.`,
        });
      },

      [EMAIL_JOBS.ACCOUNT_APPROVED]: async () => {
        return sendEmail({
          to: data.to,
          subject: "Your Account Has Been Approved",
          html: accountApprovedTemplate({ name: data.name }),
        });
      },

      [EMAIL_JOBS.REQUEST_APPROVED]: async () => {
        return sendEmail({
          to: data.to,
          subject: `Your Request "${data.requestTitle}" Has Been Approved`,
          html: requestApprovedTemplate({
            name: data.name,
            requestTitle: data.requestTitle,
            requestedItems: data.requestedItems,
            entityType: data.entityType,
            items: data.items,
          }),
        });
      },

      [EMAIL_JOBS.REQUEST_RELEASED]: async () => {
        return sendEmail({
          to: data.to,
          subject: data.isPartial
            ? `Items Partially Released for "${data.requestTitle}"`
            : `Items Released for "${data.requestTitle}"`,
          html: requestReleasedTemplate({
            name: data.name,
            requestTitle: data.requestTitle,
            requestedItems: data.requestedItems,
            entityType: data.entityType,
            items: data.items,
            isPartial: data.isPartial,
          }),
        });
      },

      [EMAIL_JOBS.REQUEST_REJECTED]: async () => {
        return sendEmail({
          to: data.to,
          subject: `Your Request "${data.requestTitle}" Has Been Denied`,
          html: requestRejectedTemplate({
            name: data.name,
            requestTitle: data.requestTitle,
            requestedItems: data.requestedItems,
            stage: data.stage,
            remarks: data.remarks,
            autoDenied: data.autoDenied,
            autoDenyDays: data.autoDenyDays,
          }),
        });
      },

      [EMAIL_JOBS.REPORT_APPROVED]: async () => {
        return sendEmail({
          to: data.to,
          subject: `Your Report "${data.reportTitle}" Has Been Approved`,
          html: reportApprovedTemplate({
            name: data.name,
            reportTitle: data.reportTitle,
            entityType: data.entityType,
            stage: data.stage,
            items: data.items,
          }),
        });
      },

      [EMAIL_JOBS.REPORT_REJECTED]: async () => {
        return sendEmail({
          to: data.to,
          subject: `Your Report "${data.reportTitle}" Has Been Denied`,
          html: reportRejectedTemplate({
            name: data.name,
            reportTitle: data.reportTitle,
            stage: data.stage,
            remarks: data.remarks,
            items: data.items,
          }),
        });
      },

      // The OTP arrives encrypted and is only decrypted here. Provider errors
      // are reduced to a status so the code can never reach the logs.
      [EMAIL_JOBS.PASSWORD_RESET_OTP]: async () => {
        const otp = openOtp(data.sealedOtp);
        try {
          return await sendEmail({
            to: data.to,
            subject: "Your AgriCentral password reset code",
            html: passwordResetOtpTemplate({
              name: data.name,
              otp,
              expiresInMinutes: data.expiresInMinutes,
            }),
            text: `Your AgriCentral password reset code is ${otp}. It expires in ${data.expiresInMinutes} minutes. If you did not request this, you can ignore this email.`,
          });
        } catch (err) {
          throw new Error(
            `Password reset email failed (status ${err?.statusCode ?? err?.status ?? "unknown"})`,
          );
        }
      },
    };

    const handler = handlers[type];

    if (!handler) {
      throw new Error(`Unknown email job type: ${type}`);
    }

    return handler();
  },
  {
    connection: valkeyConnection,
  },
);

emailWorker.on("completed", (job) => {
  console.log(`Email job completed: ${job.id}`);
});

emailWorker.on("failed", (job, err) => {
  console.error(`Email job failed: ${job?.id}`, err);
});

export default emailWorker;
