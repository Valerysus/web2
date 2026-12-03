import { AlertTriangle } from 'lucide-react';

export function AiErrorNotice({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-medium">ШІ-функція недоступна</p>
        <p className="mt-0.5 leading-relaxed">{message}</p>
        <p className="mt-1 leading-relaxed opacity-80">
          Планувальник, щоденник, конспекти й медіатека працюють без ШІ — продовжуйте роботу.
        </p>
      </div>
    </div>
  );
}