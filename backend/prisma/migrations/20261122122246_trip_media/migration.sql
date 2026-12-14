-- CreateTable
CREATE TABLE "TripMedia" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "path" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TripMedia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TripMedia_tripId_createdAt_idx" ON "TripMedia"("tripId", "createdAt");

-- CreateIndex
CREATE INDEX "TripMedia_ownerId_idx" ON "TripMedia"("ownerId");
