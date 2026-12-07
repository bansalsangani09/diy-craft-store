const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

export async function sendVerificationEmail({ to, name, token }) {
  const verificationUrl = `${CLIENT_URL}/verify-email?token=${encodeURIComponent(token)}`;
  console.info(`[Email Verification] To: ${to} (${name}) -> ${verificationUrl}`);
  return { verificationUrl };
}

export async function sendPasswordResetEmail({ to, name, token }) {
  const resetUrl = `${CLIENT_URL}/reset-password?token=${encodeURIComponent(token)}`;
  console.info(`[Password Reset] To: ${to} (${name}) -> ${resetUrl}`);
  return { resetUrl };
}
