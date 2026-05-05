import { IsString, IsNumber, IsDateString, IsOptional } from 'class-validator';

export class UpdatePriceDto {
  @IsString()
  roomTypeId: string;

  @IsDateString()
  date: string;

  @IsNumber()
  price: number;

  @IsString()
  @IsOptional()
  reason?: string;

  @IsString()
  @IsOptional()
  note?: string;
}

export class BulkUpdatePriceDto {
  @IsString()
  roomTypeId: string;

  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;

  @IsNumber()
  price: number;

  @IsString()
  @IsOptional()
  reason?: string;
}
