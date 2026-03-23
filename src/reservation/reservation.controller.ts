import { Controller, Post, Body } from '@nestjs/common';
import { ReservationService } from './reservation.service';

@Controller()
export class ReservationController {
  constructor(private readonly reservationService: ReservationService) {}

  @Post('reserve')
  async reserve(@Body() body: { user_id: string; seat_id: string }) {
    return this.reservationService.reserve(body.user_id, body.seat_id);
  }
}
