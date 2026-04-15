import { Module } from '@nestjs/common';
import { RoomHoldsService } from './room-hold.service';
import { RoomHoldsController } from './room-hold.controller';

@Module({
  controllers: [RoomHoldsController],
  providers: [RoomHoldsService],
  exports: [RoomHoldsService],
})
export class RoomHoldsModule {}