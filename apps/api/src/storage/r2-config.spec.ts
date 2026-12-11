import { Logger } from '@nestjs/common';
import { loadR2Config } from './r2-config';

const completeEnv = {
  R2_ACCOUNT_ID: 'account',
  R2_ACCESS_KEY_ID: 'access-key',
  R2_SECRET_ACCESS_KEY: 'secret',
  R2_BUCKET: 'ipon-files',
};

describe('loadR2Config', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should return the trimmed config when every value is set', () => {
    expect(loadR2Config({ ...completeEnv, R2_BUCKET: ' ipon-files ' })).toEqual(
      {
        accountId: 'account',
        accessKeyId: 'access-key',
        secretAccessKey: 'secret',
        bucket: 'ipon-files',
      },
    );
  });

  it('should turn storage off and say which value is missing', () => {
    const warn = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);

    expect(loadR2Config({ ...completeEnv, R2_BUCKET: '' })).toBeNull();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('R2_BUCKET not set'),
    );
  });

  it('should let the API start without any R2 settings', () => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

    expect(loadR2Config({})).toBeNull();
  });
});
