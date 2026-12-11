import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { StorageService } from './storage.service';

describe('StorageService', () => {
  describe('while file storage is off', () => {
    const storage = new StorageService(null);

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should refuse uploads and downloads with a 503', async () => {
      expect(() => storage.assertEnabled()).toThrow(
        ServiceUnavailableException,
      );
      expect(() => storage.presignPut('key', 'image/png', 10)).toThrow(
        "File storage isn't set up yet",
      );
      await expect(storage.head('key')).rejects.toThrow(
        ServiceUnavailableException,
      );
    });

    it('should not fail a delete', async () => {
      jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

      await expect(storage.deleteKeys(['key'])).resolves.toBeUndefined();
    });
  });

  it('should be on with the R2 settings', () => {
    const storage = new StorageService({
      accountId: 'account',
      accessKeyId: 'access-key',
      secretAccessKey: 'secret',
      bucket: 'ipon-files',
    });

    expect(storage.assertEnabled().name).toBe('ipon-files');
  });
});
