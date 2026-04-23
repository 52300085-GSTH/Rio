import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from 'nestjs-pino';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import compression = require('compression');
import { json } from 'express';

async function bootstrap() {
  // Khởi tạo app với rawBody để xử lý Stripe Webhooks
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    rawBody: true, 
  });

  // 1. Sử dụng Logger của Pino
  app.useLogger(app.get(Logger));

  // 2. Tự động validate DTO đầu vào (Đã chuyển sang dùng ZodValidationPipe ở controller)
  // app.useGlobalPipes(
  //   new ValidationPipe({
  //     whitelist: true,
  //     forbidNonWhitelisted: true,
  //     transform: true,
  //   }),
  // );

  // 3. Tối ưu hiệu năng và bảo mật
  // Gọi compression() sau khi đã import đúng cách
  app.use(compression()); 
  
  app.use(json({ limit: '10mb' })); 
  
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // 4. Cấu hình CORS
  app.enableCors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true, 
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    allowedHeaders: 'Content-Type, Accept, Authorization, stripe-signature',
  });

  // 5. Chạy server
  const port = process.env.PORT || 3001;
  await app.listen(port);
  
  console.log(`🚀 Server is running on: http://localhost:${port}`);
}

bootstrap().catch((err) => {
  console.error('💥 Error during bootstrap:', err);
  process.exit(1);
});