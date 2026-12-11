import { Module } from '@nestjs/common';
import { R2_CONFIG, loadR2Config } from './r2-config';
import { StorageService } from './storage.service';

@Module({
  providers: [
    StorageService,
    // null when an R2 value is missing: the API runs with file storage off.
    { provide: R2_CONFIG, useFactory: () => loadR2Config() },
  ],
  exports: [StorageService],
})
export class StorageModule {}
