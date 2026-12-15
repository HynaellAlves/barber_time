/*
  Warnings:

  - You are about to drop the column `userId` on the `AuditoriaLog` table. All the data in the column will be lost.
  - Added the required column `userEmail` to the `AuditoriaLog` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "AuditoriaLog" DROP CONSTRAINT "AuditoriaLog_userId_fkey";

-- DropIndex
DROP INDEX "AuditoriaLog_userId_idx";

-- AlterTable
ALTER TABLE "AuditoriaLog" DROP COLUMN "userId",
ADD COLUMN     "userEmail" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "AuditoriaLog_userEmail_idx" ON "AuditoriaLog"("userEmail");
