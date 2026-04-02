import { Module } from '@nestjs/common';
import { RoomHoldsService } from './room-hold.service';

@Module({
  providers: [RoomHoldsService],
  exports: [RoomHoldsService],
})
export class RoomHoldsModule {}