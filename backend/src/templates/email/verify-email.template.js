import { escapeHtml } from "../../utils/escapeHtml.js";

// Email verification link: after a FAR signs up, or when an admin creates an account (adminCreated).
export const verifyEmailTemplate = ({ name, link, adminCreated, expiresInHours }) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your email</title>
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
                Verify your email
              </h1>
            </td>
          </tr>

          <tr>
            <td style="padding:40px 32px;">
              <p style="font-size:16px;color:#111827;margin-top:0;">
                Hi ${escapeHtml(name) || "there"},
              </p>

              <p style="font-size:16px;line-height:1.7;color:#4b5563;">
                ${adminCreated
                  ? "An administrator created an AgriCentral account for you."
                  : "Thank you for signing up for AgriCentral."}
                Confirm that this is your email address before you sign in.
              </p>

              <div style="text-align:center;margin:32px 0;">
                <a
                  href="${escapeHtml(link)}"
                  style="
                    display:inline-block;
                    background:#16a34a;
                    color:#ffffff;
                    padding:14px 28px;
                    border-radius:8px;
                    font-weight:600;
                    text-decoration:none;
                  "
                >
                  Verify my email
                </a>
              </div>

              <p style="font-size:14px;line-height:1.7;color:#6b7280;">
                The link expires in ${Number(expiresInHours) || 24} hours. If the button doesn't work, copy this
                address into your browser:<br />
                <span style="word-break:break-all;color:#16a34a;">${escapeHtml(link)}</span>
              </p>

              <p style="font-size:14px;line-height:1.7;color:#6b7280;">
                If you weren't expecting this email, you can ignore it.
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
