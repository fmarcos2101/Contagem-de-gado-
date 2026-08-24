import { createWebBackend } from '@/db/webBackend';

export async function createPlatformBackend() {
  return createWebBackend();
}
