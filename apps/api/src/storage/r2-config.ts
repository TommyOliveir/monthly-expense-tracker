import { Logger } from '@nestjs/common';

// Injection token for the Cloudflare R2 credentials (null while storage is off).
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

/**
 * Reads the R2 settings when the storage module starts. File storage is
 * optional: with any value missing the API still starts, logs which ones,
 * and answers uploads with a 503 until they are set.
 */
export function loadR2Config(env: R2Env = process.env): R2Config | null {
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
    new Logger('StorageModule').warn(
      `File storage is off: ${missing.join(', ')} not set. Set them in apps/api/.env locally, or in the host's environment variables, to turn on photos and documents.`,
    );
    return null;
  }

  return { accountId, accessKeyId, secretAccessKey, bucket };
}
