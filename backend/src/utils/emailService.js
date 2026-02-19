const axios = require('axios');

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const BREVO_API_KEY = process.env.BREVO_API_KEY;
const SENDER_EMAIL = process.env.BREVO_SENDER_EMAIL || 'noreply@bellify.app';
const SENDER_NAME = process.env.BREVO_SENDER_NAME || 'Bellify';

/**
 * Send OTP verification email via Brevo (Sendinblue) API
 * @param {string} toEmail - Recipient email address
 * @param {string} toName - Recipient name
 * @param {string} otp - 6-digit OTP code
 * @returns {Promise<boolean>} - true if sent successfully
 */
const sendOtpEmail = async (toEmail, toName, otp) => {
  if (!BREVO_API_KEY) {
    throw new Error('BREVO_API_KEY is not configured');
  }

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bellify - Verify Your Email</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0a0a0a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #0a0a0a; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 480px; background-color: #1a1a1a; border-radius: 16px; overflow: hidden;">
          <!-- Header -->
          <tr>
            <td style="padding: 40px 40px 20px 40px; text-align: center;">
              <div style="width: 60px; height: 60px; background-color: rgba(29, 185, 84, 0.15); border-radius: 30px; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 16px;">
                <span style="font-size: 28px;">🎵</span>
              </div>
              <h1 style="color: #ffffff; font-size: 28px; font-weight: 700; margin: 0 0 8px 0; letter-spacing: -0.5px;">Bellify</h1>
              <p style="color: #b3b3b3; font-size: 14px; margin: 0;">Verify your email to get started</p>
            </td>
          </tr>

          <!-- Greeting -->
          <tr>
            <td style="padding: 0 40px 20px 40px;">
              <p style="color: #e0e0e0; font-size: 16px; margin: 0; line-height: 1.5;">
                Hey <strong style="color: #ffffff;">${toName}</strong>,
              </p>
              <p style="color: #b3b3b3; font-size: 15px; margin: 12px 0 0 0; line-height: 1.5;">
                Use the code below to verify your email and complete your registration.
              </p>
            </td>
          </tr>

          <!-- OTP Code -->
          <tr>
            <td style="padding: 10px 40px 10px 40px; text-align: center;">
              <div style="background-color: #0d0d0d; border: 2px solid #1DB954; border-radius: 12px; padding: 24px 20px; display: inline-block;">
                <span style="font-size: 40px; font-weight: 700; color: #1DB954; letter-spacing: 12px; font-family: 'Courier New', monospace;">${otp}</span>
              </div>
            </td>
          </tr>

          <!-- Expiry Notice -->
          <tr>
            <td style="padding: 16px 40px 30px 40px; text-align: center;">
              <p style="color: #888888; font-size: 13px; margin: 0;">
                ⏱ This code is valid for <strong style="color: #b3b3b3;">10 minutes</strong>
              </p>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding: 0 40px;">
              <hr style="border: none; border-top: 1px solid #333333; margin: 0;" />
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 24px 40px 32px 40px; text-align: center;">
              <p style="color: #666666; font-size: 12px; margin: 0; line-height: 1.6;">
                If you didn't request this code, you can safely ignore this email.
                <br />
                &copy; ${new Date().getFullYear()} Bellify. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    const response = await axios.post(
      BREVO_API_URL,
      {
        sender: {
          name: SENDER_NAME,
          email: SENDER_EMAIL,
        },
        to: [
          {
            email: toEmail,
            name: toName,
          },
        ],
        subject: `${otp} is your Bellify verification code`,
        htmlContent,
      },
      {
        headers: {
          'api-key': BREVO_API_KEY,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      }
    );

    console.log(`[Email] OTP sent to ${toEmail} | messageId: ${response.data?.messageId}`);
    return true;
  } catch (error) {
    console.error('[Email] Failed to send OTP:', error.response?.data || error.message);
    throw new Error('Failed to send verification email');
  }
};

module.exports = { sendOtpEmail };
