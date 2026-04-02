// src/reviews/reviews.controller.ts
import { Controller, Post, Body, HttpStatus, Res, Param, Get } from '@nestjs/common';
import { ReviewsService } from './reviews.service';

@Controller('reviews') 
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  async create(@Body() body: any, @Res() res) {
    const savedReview = await this.reviewsService.create(body);
    
    // Trả về format JSON giống y hệt cách Express cũ bạn muốn
    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: "Bình luận đã được lưu vào MongoDB!",
      data: savedReview
    });
  }
  @Get('room/:roomId') // Đường dẫn: GET /reviews/room/1
  async getByRoom(@Param('roomId') roomId: string) {
    return this.reviewsService.findAllByRoom(Number(roomId));
  }
}