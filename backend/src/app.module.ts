import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { BookingsModule } from './bookings/bookings.module';
import { RoomsModule } from './rooms/rooms.module';
import { ReviewsModule } from './reviews/reviews.module';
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
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { JwtService } from './jwt/jwt.service'; // Đảm bảo folder này tồn tại
import { RedisModule } from './redis/redis.module';
import { UploadModule } from './upload/upload.module';
import { PasskeyModule } from './passkey/passkey.module';
import { MongooseModule } from '@nestjs/mongoose';
import { RoomHoldsModule } from './room-holds/room-hold.module';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    // 1. Config & Database
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRoot('mongodb://localhost:27017/booking_hybrid'),
    ScheduleModule.forRoot(),
    
    // 2. Throttler (Nâng giới hạn để tránh bị block khi test)
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 60, 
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
          // CHÚ Ý: Đã xóa đoạn TLS để chạy ổn định ở Local
        },
      }),
      inject: [ConfigService],
    }),

    // 4. Business Modules
    UsersModule,
    BookingsModule,
    RoomsModule,
    ReviewsModule,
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
    RoomHoldsModule,

    // 5. Logger
    LoggerModule.forRoot({
      pinoHttp: {
        transport: {
          targets: [
            {
              target: 'pino-pretty',
              level: 'debug',
              options: { colorize: true, singleLine: true },
            },
            {
              target: 'pino/file',
              level: 'info',
              options: { destination: './logs/app.log', mkdir: true },
            },
          ],
        },
        level: process.env.NODE_ENV !== 'production' ? 'debug' : 'info',
      },
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    JwtService,
    // Đã xóa RedisService vì đã có trong RedisModule
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule { }