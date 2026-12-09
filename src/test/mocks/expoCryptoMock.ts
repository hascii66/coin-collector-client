import nodeCrypto from "crypto";

export const CryptoDigestAlgorithm = {
  SHA256: "SHA-256",
  SHA512: "SHA-512",
} as const;

export function getRandomBytes(byteCount: number): Uint8Array {
  return new Uint8Array(nodeCrypto.randomBytes(byteCount));
}

export async function getRandomBytesAsync(
  byteCount: number,
): Promise<Uint8Array> {
  return getRandomBytes(byteCount);
}

export async function digestStringAsync(
  _algorithm: string,
  data: string,
): Promise<string> {
  return nodeCrypto.createHash("sha256").update(data, "utf8").digest("hex");
}
