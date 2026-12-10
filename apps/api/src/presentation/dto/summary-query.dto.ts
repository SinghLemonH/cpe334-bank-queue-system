import {
  IsString,
  Matches,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { DEFAULT_MAX_RANGE_DAYS, isValidCalendarDate, isValidDateRange } from '../../domain/date-range';

const DATE_FORMAT_RE = /^\d{4}-\d{2}-\d{2}$/;

@ValidatorConstraint({ name: 'validCalendarDate', async: false })
class ValidCalendarDateConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && isValidCalendarDate(value);
  }

  defaultMessage(args: ValidationArguments): string {
    return `${args.property} must be a valid calendar date in YYYY-MM-DD format`;
  }
}

@ValidatorConstraint({ name: 'validDateRange', async: false })
class ValidDateRangeConstraint implements ValidatorConstraintInterface {
  validate(to: unknown, args: ValidationArguments): boolean {
    const obj = args.object as { from?: unknown };
    if (typeof obj.from !== 'string' || typeof to !== 'string') return false;
    return isValidDateRange(obj.from, to, DEFAULT_MAX_RANGE_DAYS);
  }

  defaultMessage(): string {
    return `Date range must satisfy from <= to and span at most ${DEFAULT_MAX_RANGE_DAYS} days`;
  }
}

/**
 * Query DTO for GET /api/queues/:code/summary?from=YYYY-MM-DD&to=YYYY-MM-DD (F-10, AC-63).
 * All date/range rules run inside ValidationPipe (400 VALIDATION_FAILED) before queue lookup (404)
 * and assignment check (403).
 */
export class SummaryQueryDto {
  @IsString()
  @Matches(DATE_FORMAT_RE, { message: 'from must match YYYY-MM-DD' })
  @Validate(ValidCalendarDateConstraint)
  from!: string;

  @IsString()
  @Matches(DATE_FORMAT_RE, { message: 'to must match YYYY-MM-DD' })
  @Validate(ValidCalendarDateConstraint)
  @Validate(ValidDateRangeConstraint)
  to!: string;
}
