import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export async function createTestDatabase() {
  const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: ':memory:' }) });
  await db.$executeRawUnsafe('PRAGMA foreign_keys = ON');
  for (const migration of ['20251220094355_init', '20261202000100_add_players', '20261202000200_add_player_records']) {
    const sql = readFileSync(join(__dirname, '../../prisma/migrations', migration, 'migration.sql'), 'utf8');
    for (const statement of sql.split(';').filter(value => value.trim())) await db.$executeRawUnsafe(statement);
  }
  await db.$executeRawUnsafe("ALTER TABLE Menu ADD COLUMN practiceType TEXT NOT NULL DEFAULT '通常練習'");
  return db;
}
