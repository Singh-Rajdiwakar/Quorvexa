import Avatar from '../Avatar/Avatar';
import { LogOut } from 'lucide-react';
import { cn } from '../../utils/format';
import useI18n from '../../hooks/useI18n';

function Sidebar({ navItems, activeNav, onNavChange, currentUser, onLogout, isMobile }) {
  const { t } = useI18n();
  if (isMobile) return null;
  const safeUser = currentUser || {
    name: 'User',
    avatar: ''
  };

  return (
    <aside className="glass hidden h-full w-[70px] flex-col rounded-2xl p-3 md:flex">
      <div className="mb-8 flex justify-center">
        <Avatar src={safeUser.avatar} name={safeUser.name} size="md" />
      </div>

      <nav className="flex flex-1 flex-col items-center gap-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          const label = t(item.id);
          return (
            <button
              key={item.id}
              title={label}
              className={cn(
                'focus-ring group relative grid h-11 w-11 place-items-center rounded-xl border border-transparent text-slate-300 transition duration-200 hover:-translate-y-0.5 hover:bg-slate-700/40 hover:text-white',
                active && 'border-primary/60 bg-primary/20 text-primary shadow-glow'
              )}
              onClick={() => onNavChange(item.id)}
              aria-label={label}
            >
              <Icon size={18} />
            </button>
          );
        })}
      </nav>
      <button
        className="focus-ring mt-3 grid h-10 w-10 place-items-center rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-700/40"
        onClick={onLogout}
        aria-label="Logout"
        title="Logout"
      >
        <LogOut size={16} />
      </button>
    </aside>
  );
}

export default Sidebar;
