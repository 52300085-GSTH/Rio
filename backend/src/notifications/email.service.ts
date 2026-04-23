import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import * as fs from 'fs';
import * as path from 'path';
import * as handlebars from 'handlebars';

export interface EmailOptions {
  to: string;
  subject: string;
  template: string;
  context: Record<string, any>;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;
  private isEnabled: boolean;

  constructor(private configService: ConfigService) {
    this.isEnabled =
      this.configService.get<string>('ENABLE_EMAIL_NOTIFICATIONS') === 'true';

    if (this.isEnabled) {
      this.transporter = nodemailer.createTransport({
        host: this.configService.get<string>('MAIL_HOST'),
        port: this.configService.get<number>('MAIL_PORT'),
        secure: false,
        auth: {
          user: this.configService.get<string>('MAIL_USER'),
          pass: this.configService.get<string>('MAIL_PASSWORD'),
        },
        tls: {
          rejectUnauthorized: false,
        },
      });
      this.logger.log('Email transporter configured successfully');
    } else {
      this.logger.warn('Email notifications are DISABLED (set ENABLE_EMAIL_NOTIFICATIONS=true to enable)');
    }
  }

  async sendEmail(options: EmailOptions): Promise<void> {
    if (!this.isEnabled) {
      this.logger.log('Email notifications are disabled');
      return;
    }

    try {
      // Load and compile template
      const templatePath = path.join(
        __dirname,
        'templates',
        `${options.template}.hbs`,
      );
      const templateSource = fs.readFileSync(templatePath, 'utf-8');
      const template = handlebars.compile(templateSource);
      const html = template(options.context);

      // Send email
      const info = await this.transporter.sendMail({
        from: this.configService.get<string>('MAIL_FROM'),
        to: options.to,
        subject: options.subject,
        html,
      });

      this.logger.log(`Email sent: ${info.messageId} to ${options.to}`);
    } catch (error) {
      this.logger.error(`Failed to send email to ${options.to}:`, error);
      throw error;
    }
  }

  async sendBookingConfirmation(booking: any): Promise<void> {
    // Lấy tên phòng từ relation data (nếu có)
    const roomNames = booking.rooms
      ?.map((br: any) => br.room?.roomType?.name || br.room?.roomNumber || '')
      .filter(Boolean)
      .join(', ') || '';

    const context = {
      guestName: booking.guestName,
      bookingCode: booking.bookingCode,
      checkInDate: new Date(booking.checkInDate).toLocaleDateString('vi-VN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      checkOutDate: new Date(booking.checkOutDate).toLocaleDateString('vi-VN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      numberOfGuests: booking.numberOfGuests,
      numberOfNights: booking.numberOfNights,
      totalAmount: Number(booking.totalAmount).toLocaleString('vi-VN') + ' VND',
      roomNames,
      dashboardUrl: `${this.configService.get<string>('FRONTEND_URL')}/dashboard/bookings`,
    };

    await this.sendEmail({
      to: booking.guestEmail,
      subject: `✅ Xác nhận đặt phòng - ${booking.bookingCode}`,
      template: 'booking-confirmation',
      context,
    });
  }

  async sendBookingReminder(booking: any): Promise<void> {
    const checkInDateTime = new Date(booking.checkInDate);
    checkInDateTime.setHours(14, 0, 0, 0); // Set to 2:00 PM

    // Get configurable reminder time
    const reminderHoursRaw = this.configService.get('REMINDER_HOURS_BEFORE');
    const reminderHours =
      Number.isFinite(Number(reminderHoursRaw)) && Number(reminderHoursRaw) > 0
        ? Number(reminderHoursRaw)
        : 1;
    const reminderTimeText = this.formatReminderTime(reminderHours);

    const context = {
      guestName: booking.guestName,
      bookingCode: booking.bookingCode,
      checkInDate: checkInDateTime.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      checkInTime: checkInDateTime.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      numberOfGuests: booking.numberOfGuests,
      reminderTimeText,
      dashboardUrl: `${this.configService.get<string>('FRONTEND_URL')}/dashboard/bookings`,
    };

    await this.sendEmail({
      to: booking.guestEmail,
      subject: `Reminder: Check-in Today - ${booking.bookingCode}`,
      template: 'booking-reminder',
      context,
    });
  }

  /**
   * Send notification to admin about new booking
   */
  async notifyAdminNewBooking(booking: any): Promise<void> {
    const adminEmail = this.configService.get<string>('ADMIN_EMAIL') || this.configService.get<string>('MAIL_FROM');
    
    const context = {
      guestName: booking.guestName,
      bookingCode: booking.bookingCode,
      checkInDate: new Date(booking.checkInDate).toLocaleDateString('vi-VN'),
      checkOutDate: new Date(booking.checkOutDate).toLocaleDateString('vi-VN'),
      totalAmount: Number(booking.totalAmount).toLocaleString('vi-VN') + ' VND',
      adminUrl: `${this.configService.get<string>('FRONTEND_URL')}/admin/bookings`,
    };

    await this.sendEmail({
      to: adminEmail,
      subject: `[NEW BOOKING] ${booking.bookingCode} - ${booking.guestName}`,
      template: 'admin-new-booking',
      context,
    });
  }

  /**
   * Format reminder time into human-readable text
   */
  private formatReminderTime(hours: number): string {
    if (hours >= 1) {
      return hours === 1 ? '1 Hour' : `${hours} Hours`;
    } else {
      const minutes = Math.round(hours * 60);
      return minutes === 1 ? '1 Minute' : `${minutes} Minutes`;
    }
  }
}
