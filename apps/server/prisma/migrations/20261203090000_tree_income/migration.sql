-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Tree" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER NOT NULL,
    "species" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slotIndex" INTEGER NOT NULL,
    "growthPoints" INTEGER NOT NULL DEFAULT 0,
    "stage" INTEGER NOT NULL DEFAULT 0,
    "water" INTEGER NOT NULL DEFAULT 100,
    "lastWateredAt" DATETIME,
    "plantedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "streak" INTEGER NOT NULL DEFAULT 0,
    "bestStreak" INTEGER NOT NULL DEFAULT 0,
    "lastStreakDate" TEXT,
    "lastReminderAt" DATETIME,
    "incomeAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "incomeCarry" REAL NOT NULL DEFAULT 0,
    CONSTRAINT "Tree_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Tree" ("bestStreak", "growthPoints", "id", "lastReminderAt", "lastStreakDate", "lastWateredAt", "name", "plantedAt", "slotIndex", "species", "stage", "streak", "userId", "water") SELECT "bestStreak", "growthPoints", "id", "lastReminderAt", "lastStreakDate", "lastWateredAt", "name", "plantedAt", "slotIndex", "species", "stage", "streak", "userId", "water" FROM "Tree";
DROP TABLE "Tree";
ALTER TABLE "new_Tree" RENAME TO "Tree";
CREATE INDEX "Tree_lastWateredAt_idx" ON "Tree"("lastWateredAt");
CREATE UNIQUE INDEX "Tree_userId_slotIndex_key" ON "Tree"("userId", "slotIndex");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

