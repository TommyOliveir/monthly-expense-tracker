// Injection token for the Cloudflare R2 credentials.
export const R2_CONFIG = Symbol('R2_CONFIG');

export type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
};

type R2Env = {
  R2_ACCOUNT_ID?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  R2_BUCKET?: string;
};

// Runs when the storage module starts, so a missing value stops the API from
// booting instead of failing on the first upload.
export function loadR2Config(env: R2Env = process.env): R2Config {
  const accountId = env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = env.R2_BUCKET?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    const missing = [
      !accountId && 'R2_ACCOUNT_ID',
      !accessKeyId && 'R2_ACCESS_KEY_ID',
      !secretAccessKey && 'R2_SECRET_ACCESS_KEY',
      !bucket && 'R2_BUCKET',
    ].filter(Boolean);
    throw new Error(
      `Missing ${missing.join(', ')}. Set them in apps/api/.env locally, or in the host's environment variables.`,
    );
  }

  return { accountId, accessKeyId, secretAccessKey, bucket };
}
