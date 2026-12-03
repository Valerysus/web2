import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import type { Category, Task } from '@/types';

export interface TaskFormValues {
  title: string;
  description: string;
  status: string;
  priority: string;
  categoryId: string;
  dueDate: string;
  scheduledDate: string;
  estimateMinutes: string;
  progress: number;
  subtasks: { title: string; isDone: boolean }[];
}

const EMPTY: TaskFormValues = {
  title: '',
  description: '',
  status: 'PLANNED',
  priority: 'MEDIUM',
  categoryId: '',
  dueDate: '',
  scheduledDate: '',
  estimateMinutes: '',
  progress: 0,
  subtasks: [],
};

export function TaskFormModal({
  open,
  task,
  categories,
  defaultDate,
  onClose,
  onSubmit,
  loading,
}: {
  open: boolean;
  task?: Task | null;
  categories: Category[];
  defaultDate?: string;
  onClose: () => void;
  onSubmit: (values: TaskFormValues) => void;
  loading?: boolean;
}) {
  const [values, setValues] = useState<TaskFormValues>(EMPTY);

  useEffect(() => {
    if (!open) return;

    if (task) {
      setValues({
        title: task.title,
        description: task.description ?? '',
        status: task.status,
        priority: task.priority,
        categoryId: task.categoryId ?? '',
        dueDate: task.dueDate?.slice(0, 10) ?? '',
        scheduledDate: task.scheduledDate?.slice(0, 10) ?? '',
        estimateMinutes: task.estimateMinutes ? String(task.estimateMinutes) : '',
        progress: task.progress,
        subtasks: task.subtasks.map((subtask) => ({ title: subtask.title, isDone: subtask.isDone })),
      });
    } else {
      setValues({ ...EMPTY, scheduledDate: defaultDate ?? '', dueDate: defaultDate ?? '' });
    }
  }, [open, task, defaultDate]);

  const patch = (partial: Partial<TaskFormValues>) => setValues((current) => ({ ...current, ...partial }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? 'Редагувати задачу' : 'Нова задача'}
      description="Оцінка часу допомагає аналізувати навантаження тижня"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Скасувати
          </Button>
          <Button
            onClick={() => onSubmit(values)}
            loading={loading}
            disabled={!values.title.trim()}
          >
            {task ? 'Зберегти' : 'Створити'}
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div>
          <label className="label" htmlFor="task-title">
            Назва *
          </label>
          <input
            id="task-title"
            value={values.title}
            onChange={(event) => patch({ title: event.target.value })}
            className="input"
            placeholder="Що потрібно зробити?"
            autoFocus
          />
        </div>

        <div>
          <label className="label" htmlFor="task-description">
            Опис
          </label>
          <textarea
            id="task-description"
            value={values.description}
            onChange={(event) => patch({ description: event.target.value })}
            className="input min-h-[80px] resize-y"
            placeholder="Деталі, критерії готовності…"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="task-priority">
              Пріоритет
            </label>
            <select
              id="task-priority"
              value={values.priority}
              onChange={(event) => patch({ priority: event.target.value })}
              className="input"
            >
              <option value="LOW">Низький</option>
              <option value="MEDIUM">Середній</option>
              <option value="HIGH">Високий</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="task-status">
              Статус
            </label>
            <select
              id="task-status"
              value={values.status}
              onChange={(event) => patch({ status: event.target.value })}
              className="input"
            >
              <option value="PLANNED">Планую</option>
              <option value="IN_PROGRESS">В процесі</option>
              <option value="DONE">Завершено</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="task-due">
              Дедлайн
            </label>
            <input
              id="task-due"
              type="date"
              value={values.dueDate}
              onChange={(event) => patch({ dueDate: event.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="task-scheduled">
              Заплановано на
            </label>
            <input
              id="task-scheduled"
              type="date"
              value={values.scheduledDate}
              onChange={(event) => patch({ scheduledDate: event.target.value })}
              className="input"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="task-category">
              Категорія
            </label>
            <select
              id="task-category"
              value={values.categoryId}
              onChange={(event) => patch({ categoryId: event.target.value })}
              className="input"
            >
              <option value="">Без категорії</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="task-estimate">
              Оцінка, хв
            </label>
            <input
              id="task-estimate"
              type="number"
              min={0}
              step={5}
              value={values.estimateMinutes}
              onChange={(event) => patch({ estimateMinutes: event.target.value })}
              className="input"
              placeholder="60"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="label mb-0">Підзадачі</span>
            <button
              type="button"
              onClick={() => patch({ subtasks: [...values.subtasks, { title: '', isDone: false }] })}
              className="inline-flex items-center gap-1 text-xs font-medium text-accent-600 hover:text-accent-700 dark:text-accent-400"
            >
              <Plus className="h-3.5 w-3.5" /> Додати
            </button>
          </div>

          {values.subtasks.length === 0 && (
            <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-white/5">
              Розбийте задачу на кроки — прогрес рахуватиметься автоматично.
            </p>
          )}

          <div className="space-y-2">
            {values.subtasks.map((subtask, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={subtask.isDone}
                  onChange={(event) => {
                    const next = [...values.subtasks];
                    next[index] = { ...subtask, isDone: event.target.checked };
                    patch({ subtasks: next });
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-accent-500 focus:ring-accent-500"
                />
                <input
                  value={subtask.title}
                  onChange={(event) => {
                    const next = [...values.subtasks];
                    next[index] = { ...subtask, title: event.target.value };
                    patch({ subtasks: next });
                  }}
                  className="input py-1.5 text-xs"
                  placeholder="Крок…"
                />
                <button
                  type="button"
                  onClick={() => patch({ subtasks: values.subtasks.filter((_, i) => i !== index) })}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"
                  aria-label="Видалити підзадачу"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}