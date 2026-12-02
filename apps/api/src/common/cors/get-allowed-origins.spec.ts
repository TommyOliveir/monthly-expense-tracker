import { getAllowedOrigins } from './get-allowed-origins';

describe('getAllowedOrigins', () => {
  it('should allow only the local dev origin when FRONTEND_URL is unset', () => {
    expect(getAllowedOrigins(undefined)).toEqual(['http://localhost:3000']);
    expect(getAllowedOrigins('')).toEqual(['http://localhost:3000']);
  });

  it('should strip trailing slashes so the browser Origin header matches', () => {
    expect(getAllowedOrigins('https://ipon.vercel.app/')).toEqual([
      'http://localhost:3000',
      'https://ipon.vercel.app',
    ]);
  });

  it('should accept a comma-separated list and ignore blanks and duplicates', () => {
    expect(
      getAllowedOrigins(
        ' https://ipon.vercel.app , https://www.ipon.app//,,http://localhost:3000',
      ),
    ).toEqual([
      'http://localhost:3000',
      'https://ipon.vercel.app',
      'https://www.ipon.app',
    ]);
  });
});
