import { escapeHtml } from "../../utils/escapeHtml.js";

// Sent when a FAR signs up: welcome, and wait for an admin to approve the account.
export const accountPendingTemplate = ({ name }) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to AgriCentral</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f7fb;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
    <tr>
      <td align="center">
        <table
          width="600"
          cellpadding="0"
          cellspacing="0"
          style="
            max-width:600px;
            background:#ffffff;
            border-radius:12px;
            overflow:hidden;
            box-shadow:0 4px 20px rgba(0,0,0,0.08);
          "
        >
          <tr>
            <td
              style="
                background:#16a34a;
                padding:32px;
                text-align:center;
                color:#ffffff;
              "
            >
              <h1 style="margin:0;font-size:28px;">
                Welcome to AgriCentral
              </h1>
            </td>
          </tr>

          <tr>
            <td style="padding:40px 32px;">
              <p style="font-size:16px;color:#111827;margin-top:0;">
                Hi ${escapeHtml(name) || "there"},
              </p>

              <p style="font-size:16px;line-height:1.7;color:#4b5563;">
                Thank you for creating your Farmers Association Representative
                (FAR) account. We've received your registration.
              </p>

              <p style="font-size:16px;line-height:1.7;color:#4b5563;">
                An administrator will review your account before you can sign
                in. We'll email you again as soon as it's approved.
              </p>

              <div style="text-align:center;margin:32px 0;">
                <span
                  style="
                    display:inline-block;
                    background:#fef3c7;
                    color:#92400e;
                    padding:12px 20px;
                    border-radius:999px;
                    font-weight:600;
                  "
                >
                  ⏳ Waiting for Admin Approval
                </span>
              </div>

              <p style="font-size:14px;line-height:1.7;color:#6b7280;">
                If you did not create this account, you can ignore this email
                or contact our support team.
              </p>

              <p style="font-size:16px;color:#111827;margin-bottom:0;">
                Thank you,<br />
                <strong>The AgriCentral Team</strong>
              </p>
            </td>
          </tr>

          <tr>
            <td
              style="
                background:#f9fafb;
                padding:20px;
                text-align:center;
                color:#9ca3af;
                font-size:12px;
              "
            >
              This is an automated email. Please do not reply.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
