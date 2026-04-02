/*
  Warnings:

  - You are about to drop the column `checkInDate` on the `RoomHold` table. All the data in the column will be lost.
  - You are about to drop the column `checkOutDate` on the `RoomHold` table. All the data in the column will be lost.
  - Added the required column `status` to the `RoomHold` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `userId` on the `RoomHold` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "RoomHold" DROP COLUMN "checkInDate",
DROP COLUMN "checkOutDate",
ADD COLUMN     "status" TEXT NOT NULL,
DROP COLUMN "userId",
ADD COLUMN     "userId" INTEGER NOT NULL;
