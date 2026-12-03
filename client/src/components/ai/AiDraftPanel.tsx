import type { ReactNode } from 'react';
import { AlertTriangle, Bot, Check, Pencil, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AI_SOURCE_LABELS, cn } from '@/lib/utils';
import type { AiSource } from '@/types';

interface AiDraftPanelProps {
  title: string;
  source?: AiSource;
  warning?: string;
  children: ReactNode;
  onAccept?: () => void;
  onReject?: () => void;
  onEdit?: () => void;
  onRegenerate?: () => void;
  acceptLabel?: string;
  busy?: boolean;
}

/**
 * Людиноцентричний контроль: будь-який ШІ-результат — це чернетка.
 * Зміни застосовуються лише після явного підтвердження.
 */
export function AiDraftPanel({
  title,
  source,
  warning,
  children,
  onAccept,
  onReject,
  onEdit,
  onRegenerate,
  acceptLabel = 'Прийняти',
  busy,
}: AiDraftPanelProps) {
  return (
    <div className="rounded-card border border-accent-500/25 bg-accent-50/40 p-4 dark:border-accent-500/25 dark:bg-accent-500/5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-500/15 text-accent-600 dark:text-accent-300">
          <Bot className="h-4 w-4" />
        </span>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
        {source && (
          <span
            className={cn(
              'chip text-[10px]',
              source === 'fallback'
                ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                : 'bg-accent-500/10 text-accent-700 dark:text-accent-300',
            )}
          >
            {AI_SOURCE_LABELS[source]}
          </span>
        )}
        <span className="chip bg-white/70 text-[10px] text-slate-500 dark:bg-white/10 dark:text-slate-400">
          чернетка
        </span>
      </div>

      {warning && (
        <div className="mb-3 flex items-start gap-2 rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{warning}</span>
        </div>
      )}

      <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">{children}</div>

      {(onAccept || onReject || onEdit || onRegenerate) && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {onAccept && (
            <Button size="sm" onClick={onAccept} loading={busy}>
              <Check className="h-3.5 w-3.5" /> {acceptLabel}
            </Button>
          )}
          {onEdit && (
            <Button size="sm" variant="secondary" onClick={onEdit}>
              <Pencil className="h-3.5 w-3.5" /> Редагувати
            </Button>
          )}
          {onRegenerate && (
            <Button size="sm" variant="secondary" onClick={onRegenerate} loading={busy}>
              <RefreshCw className="h-3.5 w-3.5" /> Ще раз
            </Button>
          )}
          {onReject && (
            <Button size="sm" variant="ghost" onClick={onReject}>
              <X className="h-3.5 w-3.5" /> Відхилити
            </Button>
          )}
        </div>
      )}
    </div>
  );
}