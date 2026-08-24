import { createSqliteBackend } from '@/db/sqliteBackend';

export async function createPlatformBackend() {
  return createSqliteBackend();
}
