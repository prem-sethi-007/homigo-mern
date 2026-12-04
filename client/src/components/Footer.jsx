import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { user } = useAuth();
  return (
    <footer className="mt-auto bg-ink text-cream-soft">
      <div className="h-1 bg-gradient-to-r from-brand via-cream to-sage" />
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid gap-12 sm:grid-cols-4">
          <div className="sm:col-span-2 max-w-sm">
            <p className="text-white font-display text-2xl flex items-center gap-2.5">
              <span className="w-3 h-3 rounded-[4px] rotate-45 bg-gradient-to-br from-brand to-cream" />
              HOMIGO
            </p>
            <p className="mt-4 text-sm text-cream-soft/70 leading-relaxed">
              A city-based accommodation platform for students and working
              professionals — find flats, rooms, and the right people to live
              with.
            </p>
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-white/70">
              Explore
            </p>
            <ul className="mt-5 space-y-3 text-sm">
              <li>
                <Link to="/properties" className="hover:text-cream transition">
                  Browse Properties
                </Link>
              </li>
              <li>
                <Link to="/roommates" className="hover:text-cream transition">
                  Find Roommates
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-white/70">
              Account
            </p>
            <ul className="mt-5 space-y-3 text-sm">
              {user ? (
                <>
                  <li>
                    <Link to="/dashboard" className="hover:text-cream transition">
                      Dashboard
                    </Link>
                  </li>
                  <li>
                    <Link to="/favorites" className="hover:text-cream transition">
                      Favorites
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/register" className="hover:text-cream transition">
                      Sign up
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" className="hover:text-cream transition">
                      Log in
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-cream-soft/50 tracking-wide">
          <p>HOMIGO — a MERN college project · 2026</p>
          <p>Find your home. Find your people.</p>
        </div>
      </div>
    </footer>
  );
}
