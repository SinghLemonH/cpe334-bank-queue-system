import { Module } from '@nestjs/common';
import { SummaryService } from '../application/summary.service';
import { SummaryController } from '../presentation/controllers/summary.controller';
import { AuthModule } from './auth.module';

/** Sprint 3: F-10 Service summary (FR-11). */
@Module({
  imports: [AuthModule],
  controllers: [SummaryController],
  providers: [SummaryService],
})
export class SummaryModule {}
