#!/usr/bin/env bash
# Ідемпотентний запуск dev-серверів: якщо UI вже відповідає — нічого не робимо.
set -uo pipefail

cd "$(dirname "$0")/.."

# Перевірка через порт, а не через список процесів: працює і в Linux-контейнері,
# і в Git Bash на Windows, де pgrep/ps поводяться по-різному.
if curl -sf -o /dev/null --max-time 2 http://localhost:5173; then
  echo "→ Dev-сервери вже працюють (http://localhost:5173)"
  exit 0
fi

if [ ! -f .env ]; then
  cp .env.example .env
fi

if [ ! -f server/prisma/dev.db ]; then
  npm run db:push > /dev/null 2>&1 || true
  npm run db:seed > /dev/null 2>&1 || true
fi

# setsid відв'язує процес від сесії, щоб він пережив завершення postStart-хука.
if command -v setsid > /dev/null 2>&1; then
  setsid nohup npm run dev > /tmp/balance-hub-dev.log 2>&1 < /dev/null &
else
  nohup npm run dev > /tmp/balance-hub-dev.log 2>&1 < /dev/null &
fi

echo "→ Dev-сервери запускаються у фоні (лог: /tmp/balance-hub-dev.log)"