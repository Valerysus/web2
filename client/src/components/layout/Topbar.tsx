import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LogOut, Menu, Moon, Plus, Search, Settings, Sun, User as UserIcon } from 'lucide-react';
import { dashboardApi } from '@/api/endpoints';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { cn, initials } from '@/lib/utils';
import type { SearchResult } from '@/types';

const KIND_LABELS: Record<SearchResult['kind'], string> = {
  task: 'Задача',
  note: 'Конспект',
  diary: 'Щоденник',
  media: 'Медіа',
};

export function Topbar({
  onOpenMobileNav,
  onQuickAdd,
}: {
  onOpenMobileNav: () => void;
  onQuickAdd: () => void;
}) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 280);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const { data: results = [], isFetching } = useQuery({
    queryKey: ['search', debounced],
    queryFn: () => dashboardApi.search(debounced),
    enabled: debounced.length >= 2,
    staleTime: 30_000,
  });

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-white/85 px-4 backdrop-blur-md sm:px-6 dark:border-white/10 dark:bg-surface-dark/85">
      <button
        type="button"
        onClick={onOpenMobileNav}
        className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 lg:hidden dark:hover:bg-white/10"
        aria-label="Відкрити навігацію"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div ref={containerRef} className="relative flex-1 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSearchOpen(true);
          }}
          onFocus={() => setSearchOpen(true)}
          placeholder="Пошук задач, конспектів, записів…"
          className="input pl-9"
          aria-label="Глобальний пошук"
        />

        {searchOpen && debounced.length >= 2 && (
          <div className="absolute left-0 right-0 top-[calc(100%+8px)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-soft-lg animate-fade-in dark:border-white/10 dark:bg-surface-dark-muted">
            {isFetching && <p className="px-4 py-3 text-xs text-slate-500">Пошук…</p>}
            {!isFetching && results.length === 0 && (
              <p className="px-4 py-3 text-xs text-slate-500">Нічого не знайдено</p>
            )}
            {results.map((result) => (
              <button
                key={`${result.kind}-${result.id}`}
                type="button"
                onClick={() => {
                  navigate(result.href);
                  setSearchOpen(false);
                  setQuery('');
                }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-white/5"
              >
                <span className="chip bg-accent-500/10 text-[10px] text-accent-700 dark:text-accent-300">
                  {KIND_LABELS[result.kind]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-slate-800 dark:text-slate-100">
                    {result.title}
                  </span>
                  <span className="block truncate text-[11px] text-slate-500">{result.subtitle}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <button type="button" onClick={onQuickAdd} className="btn-primary hidden sm:inline-flex">
        <Plus className="h-4 w-4" />
        Додати
      </button>
      <button
        type="button"
        onClick={onQuickAdd}
        className="btn-primary px-2.5 sm:hidden"
        aria-label="Швидке додавання"
      >
        <Plus className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={toggle}
        className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-white/10"
        aria-label={theme === 'light' ? 'Увімкнути темну тему' : 'Увімкнути світлу тему'}
      >
        {theme === 'light' ? <Moon className="h-4.5 w-4.5" /> : <Sun className="h-4.5 w-4.5" />}
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex items-center gap-2 rounded-xl p-1 pr-2 transition hover:bg-slate-100 dark:hover:bg-white/10"
        >
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-500/15 text-xs font-semibold text-accent-700 dark:text-accent-300">
              {initials(user?.name ?? 'К')}
            </span>
          )}
          <span className="hidden text-left sm:block">
            <span className="block max-w-[130px] truncate text-xs font-medium text-slate-800 dark:text-slate-100">
              {user?.name}
            </span>
            <span className="block text-[10px] text-slate-500">Студент</span>
          </span>
        </button>

        {menuOpen && (
          <div className="absolute right-0 top-[calc(100%+8px)] w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-soft-lg animate-fade-in dark:border-white/10 dark:bg-surface-dark-muted">
            <Link
              to="/settings"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5"
            >
              <Settings className="h-4 w-4" /> Налаштування
            </Link>
            <Link
              to="/settings"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5"
            >
              <UserIcon className="h-4 w-4" /> Профіль
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className={cn(
                'flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10',
              )}
            >
              <LogOut className="h-4 w-4" /> Вийти
            </button>
          </div>
        )}
      </div>
    </header>
  );
}