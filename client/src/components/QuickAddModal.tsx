import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Clapperboard, ListChecks, NotebookPen } from 'lucide-react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { tasksApi } from '@/api/endpoints';
import { useToast } from '@/hooks/useToast';
import { todayKey } from '@/lib/utils';

type Mode = 'task' | 'diary' | 'media' | 'note';

const MODES: { key: Mode; label: string; icon: typeof ListChecks; hint: string }[] = [
  { key: 'task', label: 'Задача', icon: ListChecks, hint: 'Додайте задачу з дедлайном і пріоритетом' },
  { key: 'diary', label: 'Запис', icon: NotebookPen, hint: 'Зафіксуйте настрій і підсумок дня' },
  { key: 'media', label: 'Медіа', icon: Clapperboard, hint: 'Додайте фільм, книгу чи гру' },
  { key: 'note', label: 'Конспект', icon: BookOpen, hint: 'Створіть конспект у дисципліні' },
];

export function QuickAddModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>('task');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [dueDate, setDueDate] = useState(todayKey());
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { notify } = useToast();

  const createTask = useMutation({
    mutationFn: () =>
      tasksApi.create({
        title,
        priority,
        dueDate: dueDate || null,
        scheduledDate: dueDate || null,
        status: 'PLANNED',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      notify('Задачу створено', 'success');
      reset();
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const reset = () => {
    setTitle('');
    setPriority('MEDIUM');
    setDueDate(todayKey());
    onClose();
  };

  const handleSubmit = () => {
    if (mode === 'task') {
      if (!title.trim()) {
        notify('Введіть назву задачі', 'error');
        return;
      }
      createTask.mutate();
      return;
    }

    // Інші типи ведуть на відповідну сторінку з попередньо заповненим контекстом.
    const routes: Record<Exclude<Mode, 'task'>, string> = {
      diary: '/diary',
      media: '/media',
      note: '/study',
    };
    navigate(routes[mode]);
    reset();
  };

  return (
    <Modal
      open={open}
      onClose={reset}
      title="Швидке додавання"
      description="Оберіть, що саме хочете додати"
      footer={
        <>
          <Button variant="secondary" onClick={reset}>
            Скасувати
          </Button>
          <Button onClick={handleSubmit} loading={createTask.isPending}>
            {mode === 'task' ? 'Створити задачу' : 'Перейти'}
          </Button>
        </>
      }
    >
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {MODES.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setMode(item.key)}
            className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-medium transition ${
              mode === item.key
                ? 'border-accent-400 bg-accent-500/10 text-accent-700 dark:text-accent-300'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5'
            }`}
          >
            <item.icon className="h-4.5 w-4.5" />
            {item.label}
          </button>
        ))}
      </div>

      <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
        {MODES.find((item) => item.key === mode)?.hint}
      </p>

      {mode === 'task' ? (
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="quick-title">
              Назва
            </label>
            <input
              id="quick-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="input"
              placeholder="Наприклад: підготувати розділ курсової"
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="quick-priority">
                Пріоритет
              </label>
              <select
                id="quick-priority"
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
                className="input"
              >
                <option value="LOW">Низький</option>
                <option value="MEDIUM">Середній</option>
                <option value="HIGH">Високий</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="quick-date">
                Дата
              </label>
              <input
                id="quick-date"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                className="input"
              />
            </div>
          </div>
        </div>
      ) : (
        <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:bg-white/5 dark:text-slate-300">
          Вас буде перенаправлено на сторінку модуля, де можна заповнити всі поля.
        </p>
      )}
    </Modal>
  );
}