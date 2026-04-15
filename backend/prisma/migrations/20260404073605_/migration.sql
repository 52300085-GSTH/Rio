/*
  Warnings:

  - Added the required column `checkInDate` to the `RoomHold` table without a default value. This is not possible if the table is not empty.
  - Added the required column `checkOutDate` to the `RoomHold` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "RoomHold" ADD COLUMN     "checkInDate" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "checkOutDate" TIMESTAMP(3) NOT NULL;

-- AddForeignKey
ALTER TABLE "RoomHold" ADD CONSTRAINT "RoomHold_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
