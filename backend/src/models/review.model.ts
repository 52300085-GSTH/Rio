import mongoose, { Schema, Document } from 'mongoose';

// Định nghĩa cấu trúc cho Review (Comment)
interface IReview extends Document {
  roomId: number;      // ID của phòng lấy từ PostgreSQL
  userId: number;      // ID của user lấy từ PostgreSQL
  rating: number;      // Số sao (1-5)
  comment: string;     // Nội dung bình luận
  createdAt: Date;
}

const ReviewSchema: Schema = new Schema({
  // Lưu ý: roomId và userId ở đây là khóa ngoại tham chiếu sang Postgres
  roomId: { type: Number, required: true, index: true }, 
  userId: { type: Number, required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model<IReview>('Review', ReviewSchema);