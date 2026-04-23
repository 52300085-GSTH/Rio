# Change: Refactor Booking Logic to Resolve Hold/Booking Conflicts

## Why
The current booking logic is fragmented and conflict-prone. Specifically:
- `holdRooms` and `createBooking` do not share a consistent view of room statuses (`LOCKED` vs `AVAILABLE`).
- `createBooking` requires rooms to be `AVAILABLE`, even if they are currently `LOCKED` by the same user who is trying to book.
- Room status is incorrectly set to `OCCUPIED` upon booking creation (should be `HOLDING` or `BOOKED` only after confirmation).
- Admin is not explicitly notified about new pending bookings.

## What Changes
- **MODIFIED**: `BookingsService.create` to allow rooms in `LOCKED` status if held by the same user.
- **MODIFIED**: `BookingsService.create` to set room status to `HOLDING` instead of `OCCUPIED`.
- **MODIFIED**: `BookingsService.holdRooms` to allow users to update their own holds without conflict.
- **ADDED**: Admin notification logic in `EmailService` and trigger it in `BookingsService.create`.
- **REFACTORED**: Unify hold checks across services to reduce race conditions.

## Impact
- Affected specs: `bookings/spec.md`
- Affected code: `bookings.service.ts`, `email.service.ts`, `room-hold.service.ts`
