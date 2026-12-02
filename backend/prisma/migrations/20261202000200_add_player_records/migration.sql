CREATE TABLE "PlayerPracticeRecord" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "playerId" TEXT NOT NULL,
  "rowId" TEXT NOT NULL,
  "pitches" INTEGER,
  "swings" INTEGER,
  "memo" TEXT NOT NULL DEFAULT '',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "PlayerPracticeRecord_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "PlayerPracticeRecord_rowId_fkey" FOREIGN KEY ("rowId") REFERENCES "MenuRow"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PlayerPracticeRecord_rowId_playerId_key" ON "PlayerPracticeRecord"("rowId", "playerId");
CREATE INDEX "PlayerPracticeRecord_playerId_idx" ON "PlayerPracticeRecord"("playerId");
