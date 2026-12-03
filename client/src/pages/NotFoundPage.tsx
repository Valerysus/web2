import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-500/10 text-accent-600 dark:text-accent-300">
        <Compass className="h-7 w-7" />
      </div>
      <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Сторінку не знайдено</h1>
      <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
        Можливо, посилання застаріло. Поверніться на дашборд і продовжте роботу.
      </p>
      <Link to="/" className="btn-primary mt-5 text-xs">
        На дашборд
      </Link>
    </div>
  );
}