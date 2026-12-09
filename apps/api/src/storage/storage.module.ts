import { Module } from '@nestjs/common';
import { R2_CONFIG, loadR2Config } from './r2-config';
import { StorageService } from './storage.service';

@Module({
  providers: [
    StorageService,
    // Throws during startup when an R2 value is missing.
    { provide: R2_CONFIG, useFactory: () => loadR2Config() },
  ],
  exports: [StorageService],
})
export class StorageModule {}
