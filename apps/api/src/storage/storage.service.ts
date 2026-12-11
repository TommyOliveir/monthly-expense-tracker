import {
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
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

const STORAGE_OFF_MESSAGE =
  "File storage isn't set up yet, so photos and documents can't be uploaded.";

export const UPLOAD_URL_TTL_SECONDS = 300;

interface IBucket {
  client: S3Client;
  name: string;
}

// Private Cloudflare R2 bucket. The browser uploads and downloads through
// short-lived presigned URLs, so file bytes never pass through the API.
// Without the R2 settings storage is off and every file call is a 503.
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly bucket: IBucket | null;

  constructor(@Inject(R2_CONFIG) config: R2Config | null) {
    this.bucket = config && {
      name: config.bucket,
      client: StorageService.createClient(config),
    };
  }

  private static createClient(config: R2Config) {
    return new S3Client({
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

  /** Throws the 503 before any work is done for a file that can't be stored. */
  assertEnabled() {
    if (!this.bucket)
      throw new ServiceUnavailableException(STORAGE_OFF_MESSAGE);
    return this.bucket;
  }

  // Content type and length are signed, so the upload must match what the
  // API accepted.
  presignPut(key: string, contentType: string, contentLength: number) {
    const { client, name } = this.assertEnabled();
    return getSignedUrl(
      client,
      new PutObjectCommand({
        Bucket: name,
        Key: key,
        ContentType: contentType,
        ContentLength: contentLength,
      }),
      { expiresIn: UPLOAD_URL_TTL_SECONDS },
    );
  }

  presignGet(key: string) {
    const { client, name } = this.assertEnabled();
    return getSignedUrl(
      client,
      new GetObjectCommand({ Bucket: name, Key: key }),
      { expiresIn: DOWNLOAD_URL_TTL_SECONDS },
    );
  }

  // Returns the stored size, or null when the object doesn't exist.
  async head(key: string) {
    const { client, name } = this.assertEnabled();
    try {
      const result = await client.send(
        new HeadObjectCommand({ Bucket: name, Key: key }),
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
    if (!this.bucket) {
      if (keys.length > 0) {
        this.logger.warn(
          `File storage is off; ${keys.length} object(s) were left in R2.`,
        );
      }
      return;
    }
    const { client, name } = this.bucket;
    for (let start = 0; start < keys.length; start += DELETE_BATCH_SIZE) {
      const batch = keys.slice(start, start + DELETE_BATCH_SIZE);
      try {
        await client.send(
          new DeleteObjectsCommand({
            Bucket: name,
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
