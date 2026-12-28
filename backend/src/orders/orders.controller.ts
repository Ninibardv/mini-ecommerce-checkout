import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { parseIdempotencyKey, parseNewAccessToken } from './order-headers';
import { OrderResponse } from './order-response';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-order-token') accessToken: string | undefined,
    @Body() body: CreateOrderDto,
  ): Promise<OrderResponse> {
    return this.orders.create(
      body,
      parseIdempotencyKey(idempotencyKey),
      parseNewAccessToken(accessToken),
    );
  }

  // Access depends on a header, so a cache must not reuse the response by URL.
  @Get(':id')
  @Header('Cache-Control', 'no-store')
  findOne(
    @Param('id') id: string,
    @Headers('x-order-token') accessToken: string | undefined,
  ): Promise<OrderResponse> {
    return this.orders.findOne(id, accessToken);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @Param('id') id: string,
    @Headers('x-order-token') accessToken: string | undefined,
  ): Promise<OrderResponse> {
    return this.orders.cancel(id, accessToken);
  }
}
