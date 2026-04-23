## 1. Research & Verification
- [ ] 1.1 Create a test script `backend/scratch/test-booking-conflict.ts` to reproduce the conflict where `create` fails on `LOCKED` rooms.
- [ ] 1.2 Verify current behavior of `holdRooms` when called twice by the same user.

## 2. Backend Implementation
- [ ] 2.1 Update `BookingsService.holdRooms` to allow overlapping holds by the same user.
- [ ] 2.2 Update `BookingsService.create` to:
    - [ ] 2.2.1 Allow rooms with status `LOCKED` if held by the same user.
    - [ ] 2.2.2 Change room status to `HOLDING` (consistent with `initiateBooking`).
    - [ ] 2.2.3 Inject `NotificationsService` and trigger admin notification.
- [ ] 2.3 Update `EmailService` to include `notifyAdminNewBooking` method.
- [ ] 2.4 Update `NotificationsService` to include `notifyAdminNewBooking` method.

## 3. Verification
- [ ] 3.1 Run `test-booking-conflict.ts` to verify the fix.
- [ ] 3.2 Manual test of the full flow from frontend.
