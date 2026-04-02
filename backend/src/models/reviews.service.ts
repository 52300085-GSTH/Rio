// src/reviews/reviews.service.ts
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Review } from './review.schema';

@Injectable()
export class ReviewsService {
  constructor(@InjectModel(Review.name) private reviewModel: Model<Review>) {}

  async create(data: any) {
    try {
      // 1. Tạo instance mới từ model (Giống logic cũ của bạn)
      const newReview = new this.reviewModel(data);
      // 2. Lưu vào MongoDB
      return await newReview.save();
    } catch (error) {
      throw new InternalServerErrorException("Lỗi khi lưu bình luận: " + error.message);
    }
  }
  async findAllByRoom(roomId: number) {
  // Tìm tất cả review có roomId khớp, sắp xếp mới nhất lên đầu
  return this.reviewModel.find({ roomId }).sort({ createdAt: -1 }).exec();
  }
  async findAll() {
  return await this.reviewModel.find().exec(); // Lấy tất cả review từ MongoDB
  }
}