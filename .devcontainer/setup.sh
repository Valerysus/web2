#!/usr/bin/env bash
# Одноразова підготовка середовища Codespaces: залежності, .env, схема БД, демо-дані.
set -euo pipefail

cd "$(dirname "$0")/.."

echo "→ Встановлення залежностей…"
npm install --no-audit --no-fund

if [ ! -f .env ]; then
  echo "→ Створення .env з .env.example…"
  cp .env.example .env
fi

echo "→ Застосування схеми Prisma…"
npm run db:push

echo "→ Наповнення демо-даними…"
npm run db:seed

echo "✓ Середовище готове. Демо-акаунт: demo@balancehub.ua / demo12345"