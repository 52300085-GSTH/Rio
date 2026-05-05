import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  Delete,
  ParseDatePipe,
} from '@nestjs/common';
import { PriceCalendarService } from './price-calendar.service';
import { UpdatePriceDto, BulkUpdatePriceDto } from './dto/price-calendar.dto';

@Controller('price-calendar')
export class PriceCalendarController {
  constructor(private readonly priceCalendarService: PriceCalendarService) {}

  @Get(':roomTypeId')
  getPrices(
    @Param('roomTypeId') roomTypeId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.priceCalendarService.getPrices(
      roomTypeId,
      new Date(startDate),
      new Date(endDate),
    );
  }

  @Post()
  updatePrice(@Body() dto: UpdatePriceDto) {
    return this.priceCalendarService.updatePrice(dto);
  }

  @Post('bulk')
  bulkUpdatePrice(@Body() dto: BulkUpdatePriceDto) {
    return this.priceCalendarService.bulkUpdatePrice(dto);
  }

  @Delete(':roomTypeId/:date')
  deletePrice(
    @Param('roomTypeId') roomTypeId: string,
    @Param('date') date: string,
  ) {
    return this.priceCalendarService.deletePrice(roomTypeId, date);
  }

  @Delete(':roomTypeId/range/bulk')
  bulkDelete(
    @Param('roomTypeId') roomTypeId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.priceCalendarService.bulkDelete(roomTypeId, startDate, endDate);
  }
}
