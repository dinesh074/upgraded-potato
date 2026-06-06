/** Generate a numeric OTP of the given length (defaults to 4). */
export function generateOtp(length = 4): string {
  const max = 10 ** length;
  const n = Math.floor(Math.random() * max);
  return n.toString().padStart(length, "0");
}

