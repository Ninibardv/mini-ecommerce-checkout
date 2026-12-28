import { Controller, Get } from '@nestjs/common';
import { ProductResponse, ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  findAll(): Promise<ProductResponse[]> {
    return this.products.findAll();
  }
}
