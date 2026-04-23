import {
  Controller,
  Post,
  Body,
  Headers,
  Req,
  UseGuards,
  Get,
  Query,
  Logger,
  ForbiddenException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request } from 'express';
import { StripeService } from './stripe.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateCheckoutSessionDto } from './dto/create-checkout-session.dto';

@Controller('stripe')
export class StripeController {
  private readonly logger = new Logger(StripeController.name);

  constructor(private readonly stripeService: StripeService) { }

  /**
   * Create a Stripe checkout session
   */
  @Post('create-checkout-session')
  @UseGuards(JwtAuthGuard)
  async createCheckoutSession(
    @Body() dto: CreateCheckoutSessionDto,
    @CurrentUser('id') userId: string,
  ) {
    this.logger.log(`Creating checkout session - bookingId: ${dto.bookingId}, userId: ${userId}`);

    try {
      const session = await this.stripeService.createCheckoutSession(
        dto.bookingId,
        userId,
      );

      return {
        sessionId: session.id,
        url: session.url,
      };
    } catch (error: unknown) {
      // Cách sửa lỗi 'error is of type unknown'
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const errorStack = error instanceof Error ? error.stack : '';
      
      this.logger.error(`Controller error: ${errorMessage}`);
      this.logger.error(`Error stack: ${errorStack}`);
      
      // Ném lỗi về phía Client theo chuẩn NestJS
      throw new HttpException(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }


  /**
   * Stripe webhook endpoint
   * This endpoint receives events from Stripe
   */
  @Post('webhook')
  async handleWebhook(
    @Headers('stripe-signature') signature: string,
    @Req() request: Request & { rawBody?: Buffer },
  ) {
    const payload = request.rawBody;

    if (!payload) {
      this.logger.error('Webhook Error: No payload received');
      throw new HttpException('No payload received', HttpStatus.BAD_REQUEST);
    }

    let event;

    try {
      event = this.stripeService.constructEventFromPayload(payload, signature);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Webhook signature verification failed: ${errorMessage}`);
      // Trả về lỗi 400 để Stripe biết và gửi lại sau nếu cần
      throw new HttpException(`Webhook Error: ${errorMessage}`, HttpStatus.BAD_REQUEST);
    }

    // Handle the event
    try {
      switch (event.type) {
        case 'checkout.session.completed':
          await this.stripeService.handlePaymentSuccess(event.data.object);
          break;
        case 'checkout.session.expired':
        case 'payment_intent.payment_failed':
          await this.stripeService.handlePaymentFailure(event.data.object);
          break;
        default:
          this.logger.log(`Unhandled event type: ${event.type}`);
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Processing error';
      this.logger.error(`Error processing webhook ${event.type}: ${errorMessage}`);
      throw new HttpException('Webhook processing failed', HttpStatus.INTERNAL_SERVER_ERROR);
    }

    return { received: true };
  }

  /**
   * Retrieve session details (for success page)
   */
  @Get('session')
  @UseGuards(JwtAuthGuard)
  async getSession(
    @Query('session_id') sessionId: string,
    @CurrentUser('id') userId: string,
  ) {
    try {
      const session = await this.stripeService.retrieveSession(sessionId);
      
      // Verify the session belongs to the requesting user
      if (session.metadata?.userId !== userId) {
        throw new ForbiddenException('Unauthorized access to session');
      }
      
      return {
        status: session.payment_status,
        customerEmail: session.customer_email,
        amountTotal: session.amount_total,
      };
    } catch (error: unknown) {
      if (error instanceof ForbiddenException) throw error;
      
      const errorMessage = error instanceof Error ? error.message : 'Session not found';
      throw new HttpException(errorMessage, HttpStatus.NOT_FOUND);
    }
  }
}