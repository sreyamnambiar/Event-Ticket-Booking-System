import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-1.5 font-medium transition-colors ${isActive ? 'bg-white text-ink' : 'text-white/80 hover:text-white'}`;

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="bg-ink text-white">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3" aria-label="Main">
        <NavLink to="/" className="font-display text-2xl font-extrabold tracking-tight">
          Doorlist
        </NavLink>
        {user && (
          <div className="flex items-center gap-1 text-sm">
            <NavLink to="/" end className={linkClass}>Events</NavLink>
            <NavLink to="/bookings" className={linkClass}>My bookings</NavLink>
            <span className="ml-3 hidden text-white/70 sm:inline">
              {user.name}{user.role === 'admin' && ' (admin)'}
            </span>
            <button
              type="button"
              onClick={() => { logout(); navigate('/login'); }}
              className="ml-2 rounded-md border border-white/30 px-3 py-1.5 font-medium hover:bg-white hover:text-ink"
            >
              Log out
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}
