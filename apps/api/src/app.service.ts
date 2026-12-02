import { Injectable } from '@nestjs/common';

export type HealthStatus = { status: 'ok' };

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }

  // No database call on purpose: an external pinger hits this every few
  // minutes to keep the Render instance awake, and it must not keep the Neon
  // compute awake (or spend its hours) as well.
  getHealth(): HealthStatus {
    return { status: 'ok' };
  }
}
