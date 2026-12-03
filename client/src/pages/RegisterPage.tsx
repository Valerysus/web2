import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';

export function RegisterPage() {
  const { register } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await register(name, email, password);
      notify('Акаунт створено. Вітаємо!', 'success');
      navigate('/');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Не вдалося зареєструватися');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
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

        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">Створення акаунта</h1>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          Кілька секунд — і ваше середовище готове.
        </p>

        <form onSubmit={submit} className="mt-7 space-y-4">
          <div>
            <label className="label" htmlFor="name">
              Ім'я
            </label>
            <input
              id="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="input"
              placeholder="Олена Ковальчук"
              minLength={2}
              required
            />
          </div>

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
              autoComplete="new-password"
              minLength={8}
              required
            />
            <p className="mt-1 text-[11px] text-slate-500">Мінімум 8 символів</p>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </p>
          )}

          <Button type="submit" loading={loading} className="w-full">
            Зареєструватися <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
          Вже маєте акаунт?{' '}
          <Link to="/login" className="font-medium text-accent-600 hover:underline dark:text-accent-400">
            Увійти
          </Link>
        </p>
      </div>
    </div>
  );
}