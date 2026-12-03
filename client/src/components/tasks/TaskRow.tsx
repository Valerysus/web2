import { Check, Clock, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  cn,
  formatMinutes,
  formatRelativeDay,
  priorityTone,
  statusTone,
} from '@/lib/utils';
import type { Task } from '@/types';

export function TaskRow({
  task,
  onToggleDone,
  onEdit,
  onDelete,
  onToggleSubtask,
}: {
  task: Task;
  onToggleDone: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggleSubtask: (subtaskId: string, isDone: boolean) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const isDone = task.status === 'DONE';
  const overdue =
    !isDone && task.dueDate ? new Date(task.dueDate).getTime() < new Date().setHours(0, 0, 0, 0) : false;

  return (
    <div className="group rounded-xl border border-slate-200/70 bg-white px-3.5 py-3 transition hover:border-slate-300 hover:shadow-soft dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-white/20">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onToggleDone}
          className={cn(
            'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition',
            isDone
              ? 'border-emerald-500 bg-emerald-500 text-white'
              : 'border-slate-300 hover:border-accent-500 dark:border-white/25',
          )}
          aria-label={isDone ? 'Позначити як незавершену' : 'Позначити завершеною'}
        >
          {isDone && <Check className="h-3 w-3" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className={cn(
                'text-left text-sm font-medium transition hover:text-accent-600 dark:hover:text-accent-300',
                isDone ? 'text-slate-400 line-through dark:text-slate-500' : 'text-slate-800 dark:text-slate-100',
              )}
            >
              {task.title}
            </button>

            <span className={cn('chip text-[10px]', statusTone(task.status))}>{STATUS_LABELS[task.status]}</span>
            <span className={cn('chip text-[10px]', priorityTone(task.priority))}>
              {PRIORITY_LABELS[task.priority]}
            </span>
            {task.category && (
              <span className="chip bg-slate-500/10 text-[10px] text-slate-600 dark:text-slate-300">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: task.category.color }} />
                {task.category.name}
              </span>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className={cn('inline-flex items-center gap-1', overdue && 'text-rose-500')}>
              <Clock className="h-3 w-3" />
              {task.dueDate ? formatRelativeDay(task.dueDate) : 'Без дедлайну'}
            </span>
            {task.estimateMinutes && <span>оцінка {formatMinutes(task.estimateMinutes)}</span>}
            {task.subtasks.length > 0 && (
              <span>
                {task.subtasks.filter((subtask) => subtask.isDone).length}/{task.subtasks.length} підзадач
              </span>
            )}
          </div>

          {task.progress > 0 && task.progress < 100 && (
            <div className="mt-2 flex items-center gap-2">
              <ProgressBar value={task.progress} className="max-w-[180px]" />
              <span className="text-[10px] text-slate-500">{task.progress}%</span>
            </div>
          )}

          {expanded && (
            <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-white/10">
              {task.description && (
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">{task.description}</p>
              )}
              {task.subtasks.length > 0 ? (
                <ul className="space-y-1.5">
                  {task.subtasks.map((subtask) => (
                    <li key={subtask.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={subtask.isDone}
                        onChange={(event) => onToggleSubtask(subtask.id, event.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-accent-500 focus:ring-accent-500"
                      />
                      <span
                        className={cn(
                          'text-xs',
                          subtask.isDone
                            ? 'text-slate-400 line-through dark:text-slate-500'
                            : 'text-slate-700 dark:text-slate-300',
                        )}
                      >
                        {subtask.title}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                !task.description && <p className="text-xs text-slate-400">Немає деталей</p>
              )}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-lg p-1.5 text-slate-400 opacity-0 transition hover:bg-slate-100 group-hover:opacity-100 dark:hover:bg-white/10"
            aria-label="Дії"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} aria-hidden />
              <div className="absolute right-0 top-full z-20 mt-1 w-40 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-soft-lg dark:border-white/10 dark:bg-surface-dark-muted">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5"
                >
                  <Pencil className="h-3.5 w-3.5" /> Редагувати
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Видалити
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}