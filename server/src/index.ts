import { createApp } from './app.js';
import { env } from './lib/env.js';
import { prisma } from './lib/prisma.js';
import { getAiProvider } from './ai/provider.js';

const app = createApp();

const server = app.listen(env.PORT, () => {
  const provider = getAiProvider();
  console.log(`\n  Balance Hub API → http://localhost:${env.PORT}/api`);
  console.log(`  ШІ-провайдер: ${provider.name} (${provider.model})`);
  if (provider.name === 'local') {
    console.log('  ↳ Ключ не заданий: ШІ-функції працюють на локальних евристиках.\n');
  } else {
    console.log('');
  }
});

async function shutdown(signal: string): Promise<void> {
  console.log(`\n[server] ${signal}: завершення роботи…`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));