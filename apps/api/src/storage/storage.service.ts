import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { R2_CONFIG, type R2Config } from './r2-config';

const DOWNLOAD_URL_TTL_SECONDS = 600;
// DeleteObjects accepts at most 1000 keys per request.
const DELETE_BATCH_SIZE = 1000;

export const UPLOAD_URL_TTL_SECONDS = 300;

// Private Cloudflare R2 bucket. The browser uploads and downloads through
// short-lived presigned URLs, so file bytes never pass through the API.
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor(@Inject(R2_CONFIG) config: R2Config) {
    this.bucket = config.bucket;
    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
      // R2 rejects the CRC checksums the SDK adds by default, and a browser
      // PUT can't send them anyway.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
  }

  // Content type and length are signed, so the upload must match what the
  // API accepted.
  presignPut(key: string, contentType: string, contentLength: number) {
    return getSignedUrl(
      this.client,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: contentType,
        ContentLength: contentLength,
      }),
      { expiresIn: UPLOAD_URL_TTL_SECONDS },
    );
  }

  presignGet(key: string) {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn: DOWNLOAD_URL_TTL_SECONDS },
    );
  }

  // Returns the stored size, or null when the object doesn't exist.
  async head(key: string) {
    try {
      const result = await this.client.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      return { sizeBytes: result.ContentLength ?? 0 };
    } catch (error: unknown) {
      if (error instanceof Error && error.name === 'NotFound') {
        return null;
      }
      throw error;
    }
  }

  // Runs after the database rows are gone, so a failure only leaves an
  // orphaned object behind. It is logged and never fails the request.
  async deleteKeys(keys: string[]) {
    for (let start = 0; start < keys.length; start += DELETE_BATCH_SIZE) {
      const batch = keys.slice(start, start + DELETE_BATCH_SIZE);
      try {
        await this.client.send(
          new DeleteObjectsCommand({
            Bucket: this.bucket,
            Delete: {
              Objects: batch.map((key) => ({ Key: key })),
              Quiet: true,
            },
          }),
        );
      } catch (error: unknown) {
        this.logger.error(
          `Failed to delete ${batch.length} object(s) from R2`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
  }
}
