import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { CurrentUser as CurrentUserShape } from '../../application/auth.service';
import { ServiceSummaryView, SummaryService } from '../../application/summary.service';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Roles } from '../decorators/roles.decorator';
import { SummaryQueryDto } from '../dto/summary-query.dto';
import { RolesGuard } from '../guards/roles.guard';
import { SessionAuthGuard } from '../guards/session-auth.guard';

/**
 * F-10 Service summary endpoint (docs/sprints/sprint-3/README.md section 2).
 * Fixed check order: 401 session -> 403 role -> 400 query -> 404 unknown queue -> 403 not assigned.
 */
@Controller()
@UseGuards(SessionAuthGuard, RolesGuard)
export class SummaryController {
  constructor(private readonly summary: SummaryService) {}

  @Get('queues/:code/summary')
  @Roles('OPERATOR')
  getSummary(
    @CurrentUser() user: CurrentUserShape,
    @Param('code') code: string,
    @Query() query: SummaryQueryDto,
  ): Promise<ServiceSummaryView> {
    return this.summary.getSummary(user.id, code, query.from, query.to);
  }
}
