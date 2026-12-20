import { startTransition } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function navClass({ isActive }) {
  return (
    // The active underline is a text-decoration so it never changes the
    // link's box height (padding/borders pushed the text off the baseline
    // of its neighbours).
    'text-sm tracking-wide transition ' +
    (isActive
      ? 'text-brand font-semibold underline decoration-2 underline-offset-[10px]'
      : 'text-muted hover:text-ink')
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    // Both changes in one step. Otherwise a private page notices the logout
    // first and sends the user to the login page instead of home.
    startTransition(() => {
      logout();
      navigate('/');
    });
  }

  return (
    <nav className="bg-ivory/85 backdrop-blur border-b border-line sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Brand */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-ink"
        >
          <span className="w-3 h-3 rounded-[4px] rotate-45 bg-gradient-to-br from-brand to-navy shadow-glow" />
          HOMIGO
        </Link>

        {/* Center nav */}
        <div className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
          <NavLink to="/properties" className={navClass}>
            Properties
          </NavLink>
          <NavLink to="/roommates" className={navClass}>
            Roommates
          </NavLink>
          {user && (
            <NavLink to="/favorites" className={navClass}>
              Favorites
            </NavLink>
          )}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="text-sm text-muted hidden lg:inline">
                {user.name}
              </span>
              <NavLink to="/dashboard" className={navClass}>
                Dashboard
              </NavLink>
              <button
                onClick={handleLogout}
                className="text-sm font-medium bg-white border border-line hover:border-brand/40 hover:text-brand text-ink px-4 py-1.5 rounded-full transition"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className="text-sm text-muted hover:text-brand transition"
              >
                Log in
              </NavLink>
              <Link
                to="/register"
                className="text-sm font-medium bg-brand-gradient text-white hover:brightness-110 px-5 py-2 rounded-full transition shadow-glow"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Phones: the links above are hidden, so they get a row of their own. */}
      <div className="md:hidden border-t border-line flex items-center justify-center gap-8 h-11">
        <NavLink to="/properties" className={navClass}>
          Properties
        </NavLink>
        <NavLink to="/roommates" className={navClass}>
          Roommates
        </NavLink>
        {user && (
          <NavLink to="/favorites" className={navClass}>
            Favorites
          </NavLink>
        )}
      </div>
    </nav>
  );
}
