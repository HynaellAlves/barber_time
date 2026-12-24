-- AlterTable
ALTER TABLE "BarbershopUser" DROP COLUMN "slotIntervalMinutes";

-- AlterTable
ALTER TABLE "WorkSchedule" ADD COLUMN     "slotIntervalMinutes" INTEGER NOT NULL DEFAULT 30;

