CREATE TABLE "Player" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "teamId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "number" INTEGER,
  "grade" TEXT NOT NULL DEFAULT '',
  "position" TEXT NOT NULL DEFAULT '',
  "throws" TEXT NOT NULL DEFAULT '右',
  "bats" TEXT NOT NULL DEFAULT '右',
  "labels" JSONB NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);
CREATE INDEX "Player_teamId_idx" ON "Player"("teamId");
