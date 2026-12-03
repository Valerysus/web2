import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { LogOut, Moon, Save, Sun, User as UserIcon } from 'lucide-react';
import { authApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { cn, initials } from '@/lib/utils';

export function SettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { notify } = useToast();

  const [name, setName] = useState(user?.name ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');

  const save = useMutation({
    mutationFn: () => authApi.updateMe({ name, avatarUrl }),
    onSuccess: (updated) => {
      updateUser(updated);
      notify('Профіль оновлено', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  return (
    <div className="mx-auto max-w-2xl space-y-4 animate-fade-in">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Налаштування</h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Профіль і вигляд інтерфейсу</p>
      </div>

      <Card>
        <CardHeader title="Профіль" subtitle="Дані видно лише вам" />
        <div className="mb-4 flex items-center gap-3">
          {avatarUrl ? (
            <img src={avatarUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-500/15 text-lg font-semibold text-accent-700 dark:text-accent-300">
              {initials(name || 'К')}
            </span>
          )}
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-white">{user?.name}</p>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="profile-name">
              Ім'я
            </label>
            <input
              id="profile-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="profile-avatar">
              Посилання на аватар
            </label>
            <input
              id="profile-avatar"
              value={avatarUrl}
              onChange={(event) => setAvatarUrl(event.target.value)}
              className="input"
              placeholder="https://…"
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!name.trim()}>
              <Save className="h-4 w-4" /> Зберегти
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Вигляд" subtitle="Тема інтерфейсу" />
        <div className="grid grid-cols-2 gap-2">
          {(['light', 'dark'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                if (theme !== mode) toggle();
              }}
              className={cn(
                'flex items-center gap-2 rounded-xl border px-3 py-3 text-xs font-medium transition',
                theme === mode
                  ? 'border-accent-400 bg-accent-500/10 text-accent-700 dark:text-accent-300'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5',
              )}
            >
              {mode === 'light' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {mode === 'light' ? 'Світла' : 'Темна'}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader title="Сесія" subtitle="Завершити роботу на цьому пристрої" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <UserIcon className="h-4 w-4" />
            {user?.email}
          </div>
          <Button variant="danger" onClick={() => void logout()}>
            <LogOut className="h-4 w-4" /> Вийти
          </Button>
        </div>
      </Card>
    </div>
  );
}