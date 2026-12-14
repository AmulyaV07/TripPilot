ALTER TABLE "Watch" ADD COLUMN "checkClaimedAt" TIMESTAMP(3);

CREATE TABLE "WatchCheck" (
    "id" TEXT NOT NULL,
    "watchId" TEXT NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL,
    "details" JSONB NOT NULL,
    CONSTRAINT "WatchCheck_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "WatchCheck_watchId_fkey" FOREIGN KEY ("watchId")
        REFERENCES "Watch"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "WatchCheck_watchId_checkedAt_idx" ON "WatchCheck"("watchId", "checkedAt");

-- Legacy watches have no trustworthy scan history or outcome.
UPDATE "Watch"
SET "lastCheckedAt" = NULL, "lastError" = NULL
WHERE "kind" = 'weather-alert';
