import { Inject, Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { BookingsModule } from './bookings/bookings.module';
import { RoomsModule } from './rooms/rooms.module';
import { ReviewsModule } from './reviews/reviews.module'; // Đảm bảo đúng đường dẫn
import { AuthModule } from './auth/auth.module';
import { PaymentsModule } from './payments/payments.module';
import { PrismaModule } from './prisma/prisma.module';
import { RolesModule } from './roles/roles.module';
import { StripeModule } from './stripe/stripe.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ServicesModule } from './services/services.module';
import { ServiceBookingsModule } from './service-bookings/service-bookings.module';
import { BullModule } from '@nestjs/bull';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { JwtService } from './jwt/jwt.service';
import { RedisService } from './redis/redis.service';
import { RedisModule } from './redis/redis.module';
import { UploadModule } from './upload/upload.module';
import { PasskeyModule } from './passkey/passkey.module';
import { MongooseModule } from '@nestjs/mongoose';
import { RoomHoldsModule } from './room-holds/room-hold.module';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard } from '@nestjs/throttler';
@Module({
  imports: [
    // 1. Config phải luôn ở đầu
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRoot('mongodb://localhost:27017/booking_hybrid'),
    // MongooseModule.forRootAsync({
    //   imports: [ConfigModule],
    //   useFactory: async (configService: ConfigService) => ({
    //     uri: configService.get('MONGODB_URI') || 'mongodb://localhost:27017/booking_hybrid',
    //     // Các option này Mongoose mới tự hiểu, bạn cứ để nếu muốn yên tâm
    //     useNewUrlParser: true,
    //     useUnifiedTopology: true,
    //   }),
    //   inject: [ConfigService],
    // }),
    ScheduleModule.forRoot(),
    RoomHoldsModule,
    
    // 2. Throttler (Giới hạn 10 requests/phút cho tất cả endpoints)
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 10,
    }]),

    // 3. Redis & Queues
    RedisModule,
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        redis: {
          host: configService.get('REDIS_HOST') || 'localhost',
          port: configService.get('REDIS_PORT') || 6379,
          password: configService.get('REDIS_PASSWORD'),
          // Lưu ý: Nếu chạy Docker localhost, thường không cần TLS. 
          // Nếu báo lỗi Redis, hãy thử comment đoạn tls bên dưới.
          tls: {
            rejectUnauthorized: false,
          },
          connectTimeout: 10000,
        },
      }),
      inject: [ConfigService],
    }),

    // 4. Các Business Modules (Đã bỏ lặp ReviewsModule và RedisModule)
    UsersModule,
    BookingsModule,
    RoomsModule,
    ReviewsModule, // Chỉ khai báo 1 lần ở đây
    AuthModule,
    PaymentsModule,
    RolesModule,
    StripeModule,
    NotificationsModule,
    ServicesModule,
    ServiceBookingsModule,
    PasskeyModule,
    PrismaModule,
    UploadModule,

    // 5. Logger
    LoggerModule.forRoot({
      pinoHttp: {
        transport: {
          targets: [
            {
              target: 'pino-pretty',
              level: 'debug',
              options: {
                colorize: true,
                singleLine: true,
                translateTime: 'SYS:standard',
                ignore: 'pid,hostname',
              },
            },
            {
              target: 'pino/file',
              level: 'info',
              options: {
                destination: './logs/app.log',
                mkdir: true,
              },
            },
            {
              target: 'pino/file',
              level: 'error',
              options: {
                destination: './logs/error.log',
                mkdir: true,
              },
            },
          ],
        },
        level: process.env.NODE_ENV !== 'production' ? 'debug' : 'info',
        autoLogging: true,
      },
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    JwtService,
    RedisService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule { }