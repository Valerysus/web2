import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';

export function LoginPage() {
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('demo@balancehub.ua');
  const [password, setPassword] = useState('demo12345');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await login(email, password);
      notify('Вітаємо знову!', 'success');
      navigate('/');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Не вдалося увійти');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm animate-fade-in">
          <div className="mb-8 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500 text-white shadow-glow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Balance Hub</p>
              <p className="text-[11px] text-slate-500">навчання · відпочинок</p>
            </div>
          </div>

          <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">Вхід до платформи</h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Плануйте навчання, ведіть щоденник і відпочивайте збалансовано.
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            <div>
              <label className="label" htmlFor="email">
                Електронна пошта
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="input"
                autoComplete="email"
                required
              />
            </div>

            <div>
              <label className="label" htmlFor="password">
                Пароль
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="input"
                autoComplete="current-password"
                required
              />
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                {error}
              </p>
            )}

            <Button type="submit" loading={loading} className="w-full">
              Увійти <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
            Немає акаунта?{' '}
            <Link to="/register" className="font-medium text-accent-600 hover:underline dark:text-accent-400">
              Зареєструватися
            </Link>
          </p>

          <div className="mt-6 rounded-xl border border-dashed border-slate-200 px-4 py-3 text-[11px] leading-relaxed text-slate-500 dark:border-white/10 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-200">Демо-акаунт:</span>{' '}
            demo@balancehub.ua / demo12345
          </div>
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-gradient-to-br from-accent-600 via-accent-500 to-indigo-500 lg:block">
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_20%,white_0,transparent_45%),radial-gradient(circle_at_80%_70%,white_0,transparent_40%)]" />
        <div className="relative flex h-full flex-col justify-center px-14 text-white">
          <h2 className="max-w-md text-3xl font-semibold leading-tight">
            Баланс між навчальним навантаженням і відновленням
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/80">
            Задачі, календар, щоденник, конспекти й медіатека — в одному середовищі.
            ШІ допомагає планувати, але всі рішення ухвалюєте ви.
          </p>

          <div className="mt-10 grid max-w-md grid-cols-2 gap-3">
            {[
              { value: '4 модулі', label: 'планування, навчання, відпочинок, аналітика' },
              { value: 'SM-2', label: 'інтервальне повторення карток' },
              { value: 'ШІ-чернетки', label: 'жодних змін без підтвердження' },
              { value: 'Офлайн', label: 'працює навіть без ШІ-ключа' },
            ].map((item) => (
              <div key={item.value} className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
                <p className="text-sm font-semibold">{item.value}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-white/70">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}