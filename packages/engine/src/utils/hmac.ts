import { createHmac, timingSafeEqual } from "crypto";

export function generateHmacToken(
  jobId: string,
  chunkIndex: number,
  secret: string
): string {
  return createHmac("sha256", secret)
    .update(`${jobId}:${chunkIndex}`)
    .digest("hex");
}

/**
 * Verify an HMAC token using constant-time comparison to prevent timing attacks.
 */
export function verifyHmacToken(
  token: string,
  jobId: string,
  chunkIndex: number,
  secret: string
): boolean {
  const expected = generateHmacToken(jobId, chunkIndex, secret);
  const tokenBuf = Buffer.from(token, "hex");
  const expectedBuf = Buffer.from(expected, "hex");
  if (tokenBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(tokenBuf, expectedBuf);
}
