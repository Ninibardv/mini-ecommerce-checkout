import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsObject,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

// Together with the price limit in the database (1,000,000 cents), these limits
// keep every total within a PostgreSQL INTEGER.
const MAX_ITEMS = 20;
const MAX_QUANTITY = 99;
const MAX_TOTAL_CENTS = MAX_ITEMS * MAX_QUANTITY * 1_000_000;

export class OrderItemDto {
  // UUIDs are case-insensitive, so normalize before checking for duplicates.
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toLowerCase() : value,
  )
  @IsUUID()
  productId!: string;

  @IsInt()
  @Min(1)
  @Max(MAX_QUANTITY)
  quantity!: number;
}

export class CreateOrderDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_ITEMS)
  @ArrayUnique((item: OrderItemDto | null) => item?.productId, {
    message: 'items must not contain the same product twice',
  })
  // ValidateNested alone accepts a list in place of an item.
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items!: OrderItemDto[];

  @IsInt()
  @Min(1)
  @Max(MAX_TOTAL_CENTS)
  expectedTotalCents!: number;
}
