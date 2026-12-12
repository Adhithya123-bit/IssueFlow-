import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const navLinkClass = ({ isActive }) =>
  `rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
    isActive
      ? 'bg-indigo-500/15 text-indigo-300'
      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
  }`;

export default function Navbar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
        <div className="flex items-center gap-6">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <span className="text-lg font-bold tracking-tight text-white">IssueFlow</span>
          </Link>

          <nav aria-label="Main navigation" className="flex items-center gap-1.5">
            <NavLink to="/dashboard" className={navLinkClass}>
              Dashboard
            </NavLink>
            <NavLink to="/notifications" className={navLinkClass}>
              Notifications
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <NotificationBell />
          <div className="hidden text-right text-sm sm:block">
            <p className="font-medium text-white">{user?.name}</p>
            <p className="text-xs text-slate-400">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
