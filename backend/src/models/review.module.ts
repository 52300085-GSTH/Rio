import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ReviewsController } from './review.controller';
import { ReviewsService } from './reviews.service';
import { Review, ReviewSchema } from './review.schema';

@Module({
  imports: [
    // Khai báo Schema với Mongoose
    MongooseModule.forFeature([{ name: Review.name, schema: ReviewSchema }]),
  ],
  controllers: [ReviewsController],
  providers: [ReviewsService],
})
export class ReviewModule {}