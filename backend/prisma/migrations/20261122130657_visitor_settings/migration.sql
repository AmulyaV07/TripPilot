-- CreateTable
CREATE TABLE "VisitorSettings" (
    "visitorId" TEXT NOT NULL,
    "profile" JSONB,
    "preferences" JSONB,
    "assistant" JSONB,
    "notifications" JSONB,
    "remembered" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VisitorSettings_pkey" PRIMARY KEY ("visitorId")
);

-- CreateTable
CREATE TABLE "TripPreference" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TripPreference_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TripPreference_visitorId_idx" ON "TripPreference"("visitorId");

-- CreateIndex
CREATE UNIQUE INDEX "TripPreference_visitorId_tripId_key" ON "TripPreference"("visitorId", "tripId");
