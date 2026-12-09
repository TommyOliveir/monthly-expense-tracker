import { loadR2Config } from './r2-config';

const completeEnv = {
  R2_ACCOUNT_ID: 'account',
  R2_ACCESS_KEY_ID: 'access-key',
  R2_SECRET_ACCESS_KEY: 'secret',
  R2_BUCKET: 'ipon-files',
};

describe('loadR2Config', () => {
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

  it('should stop startup when R2_BUCKET is missing', () => {
    expect(() => loadR2Config({ ...completeEnv, R2_BUCKET: '' })).toThrow(
      'Missing R2_BUCKET.',
    );
  });
});
