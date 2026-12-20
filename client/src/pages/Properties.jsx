import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { propertyService } from '../services/propertyService';
import PropertyCard from '../components/PropertyCard';

const EMPTY_FILTERS = { city: '', type: '', minRent: '', maxRent: '' };
const TYPE_LABEL = { flat: 'Flat', room: 'Room', pg: 'PG' };

function toParams(f) {
  const p = {};
  if (f.city && f.city.trim()) p.city = f.city.trim();
  if (f.type) p.type = f.type;
  if (f.minRent !== '') p.minRent = f.minRent;
  if (f.maxRent !== '') p.maxRent = f.maxRent;
  return p;
}

export default function Properties() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [activeFilters, setActiveFilters] = useState(EMPTY_FILTERS);
  const [state, setState] = useState({ status: 'loading' });

  // Counts requests, so a slow answer to an older one can be ignored.
  const latest = useRef(0);

  async function load(f) {
    const request = ++latest.current;
    setState({ status: 'loading' });
    try {
      const data = await propertyService.list(toParams(f));
      if (request !== latest.current) return;
      const properties = data.properties || [];
      setState({
        status: 'success',
        properties,
        total: data.total ?? properties.length,
        page: 1,
        pages: data.pages ?? 1,
      });
    } catch (err) {
      if (request !== latest.current) return;
      setState({
        status: 'error',
        message: err.response?.data?.message || err.message,
      });
    }
  }

  async function loadMore() {
    const request = ++latest.current;
    const page = state.page + 1;
    setState((s) => ({ ...s, more: 'loading' }));
    try {
      const data = await propertyService.list({
        ...toParams(activeFilters),
        page,
      });
      if (request !== latest.current) return;
      setState((s) => {
        // A listing added meanwhile pushes others onto the next page.
        const shown = new Set(s.properties.map((p) => p._id));
        const added = data.properties.filter((p) => !shown.has(p._id));
        return {
          ...s,
          properties: [...s.properties, ...added],
          total: data.total,
          page,
          pages: data.pages,
          more: undefined,
        };
      });
    } catch {
      if (request !== latest.current) return;
      setState((s) => ({ ...s, more: 'error' }));
    }
  }

  useEffect(() => {
    load(EMPTY_FILTERS);
    return () => {
      latest.current++; // ignore answers that arrive after leaving the page
    };
  }, []);

  function updateField(e) {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  }

  function handleSubmit(e) {
    e.preventDefault();
    setActiveFilters(filters);
    load(filters);
  }

  function handleClear() {
    setFilters(EMPTY_FILTERS);
    setActiveFilters(EMPTY_FILTERS);
    load(EMPTY_FILTERS);
  }

  const hasActive =
    !!activeFilters.city ||
    !!activeFilters.type ||
    activeFilters.minRent !== '' ||
    activeFilters.maxRent !== '';

  return (
    <div className="max-w-7xl mx-auto px-6 pt-16 pb-24">
      {/* Header */}
      <div className="relative overflow-clip rounded-3xl border border-line bg-gradient-to-br from-cream via-ivory to-sage-soft p-8 sm:p-12">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-brand/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-white/60 blur-3xl"
        />
        <div className="relative flex items-end justify-between flex-wrap gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-brand font-semibold">
              Homes
            </p>
            <h1 className="mt-3 font-display text-5xl sm:text-6xl leading-[1.02] tracking-tight text-ink">
              Browse the{' '}
              <span className="italic bg-gradient-to-r from-brand-dark to-[#A5703F] bg-clip-text text-transparent pr-1">
                marketplace.
              </span>
            </h1>
            <p className="mt-4 text-muted max-w-xl">
              Flats, private rooms and PGs across cities — filter by budget or
              type, tap the heart to save.
            </p>
          </div>
          {state.status === 'success' && (
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-navy bg-white/80 border border-navy/20 px-4 py-2 rounded-full">
              {`${state.total} listing${state.total === 1 ? '' : 's'}`}
            </p>
          )}
        </div>
      </div>

      {/* Filters */}
      <form
        onSubmit={handleSubmit}
        className="mt-8 bg-white border border-line rounded-2xl p-5 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Field
              label="City"
              name="city"
              value={filters.city}
              onChange={updateField}
              placeholder="Bengaluru, Mumbai…"
            />
          </div>
          <label className="block">
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
              Type
            </span>
            <select
              name="type"
              value={filters.type}
              onChange={updateField}
              className="mt-2 w-full border border-line rounded-full px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-brand/50 focus:ring-1 focus:ring-brand/40 transition"
            >
              <option value="">Any</option>
              <option value="flat">Flat</option>
              <option value="room">Room</option>
              <option value="pg">PG</option>
            </select>
          </label>
          <Field
            label="Min rent (₹)"
            name="minRent"
            type="number"
            min="0"
            value={filters.minRent}
            onChange={updateField}
            placeholder="0"
          />
          <Field
            label="Max rent (₹)"
            name="maxRent"
            type="number"
            min="0"
            value={filters.maxRent}
            onChange={updateField}
            placeholder="Any"
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 justify-end">
          <button
            type="button"
            onClick={handleClear}
            className="text-sm text-muted hover:text-ink transition"
          >
            Clear
          </button>
          <button
            type="submit"
            className="text-sm font-medium bg-brand-gradient text-white hover:brightness-110 px-6 py-2.5 rounded-full transition shadow-glow"
          >
            Apply filters
          </button>
        </div>
      </form>

      {/* Active chips */}
      {hasActive && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted">
            Active
          </span>
          {activeFilters.city && <Chip>City · {activeFilters.city}</Chip>}
          {activeFilters.type && (
            <Chip>
              Type · {TYPE_LABEL[activeFilters.type] || activeFilters.type}
            </Chip>
          )}
          {activeFilters.minRent !== '' && (
            <Chip>
              Min · ₹{Number(activeFilters.minRent).toLocaleString('en-IN')}
            </Chip>
          )}
          {activeFilters.maxRent !== '' && (
            <Chip>
              Max · ₹{Number(activeFilters.maxRent).toLocaleString('en-IN')}
            </Chip>
          )}
        </div>
      )}

      {/* Grid */}
      <div className="mt-12">
        {state.status === 'loading' && <LoadingGrid />}

        {state.status === 'error' && (
          <div className="bg-white border border-error-soft rounded-2xl p-8 text-center">
            <p className="font-display text-lg text-error-dark">
              Could not load properties
            </p>
            <p className="mt-2 text-sm text-muted">{state.message}</p>
            <button
              onClick={() => load(activeFilters)}
              className="mt-6 bg-brand text-white hover:bg-brand-dark px-5 py-2.5 rounded-full text-sm font-medium transition"
            >
              Try again
            </button>
          </div>
        )}

        {state.status === 'success' && state.properties.length === 0 && (
          <div className="border border-line rounded-2xl p-14 text-center">
            <p className="font-display text-2xl text-ink">
              {hasActive
                ? 'No properties match your filters.'
                : 'No properties yet.'}
            </p>
            <p className="mt-3 text-sm text-muted">
              {hasActive
                ? 'Try broadening your search — or clear filters entirely.'
                : 'Check back soon, or sign up as an Owner to be the first to list.'}
            </p>
            {hasActive ? (
              <button
                onClick={handleClear}
                className="inline-block mt-6 bg-brand text-white hover:bg-brand-dark px-5 py-2.5 rounded-full text-sm font-medium transition"
              >
                Clear filters
              </button>
            ) : (
              <Link
                to="/"
                className="inline-block mt-6 bg-brand text-white hover:bg-brand-dark px-5 py-2.5 rounded-full text-sm font-medium transition"
              >
                Back to home
              </Link>
            )}
          </div>
        )}

        {state.status === 'success' && state.properties.length > 0 && (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {state.properties.map((p) => (
              <PropertyCard key={p._id} property={p} />
            ))}
          </div>
        )}

        {state.status === 'success' && state.page < state.pages && (
          <div className="mt-12 text-center">
            {state.more === 'error' && (
              <p role="alert" className="mb-4 text-sm text-error-dark">
                Could not load more listings. Please try again.
              </p>
            )}
            <button
              type="button"
              onClick={loadMore}
              disabled={state.more === 'loading'}
              className="text-sm font-medium bg-white border border-line hover:border-brand/40 hover:text-brand text-ink px-6 py-2.5 rounded-full disabled:opacity-50 transition"
            >
              {state.more === 'loading' ? 'Loading…' : 'Show more'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, ...props }) {
  return (
    <label className="block">
      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
        {label}
      </span>
      <input
        {...props}
        className="mt-2 w-full border border-line rounded-full px-4 py-2.5 text-sm focus:outline-none focus:border-brand/50 focus:ring-1 focus:ring-brand/40 transition"
      />
    </label>
  );
}

function Chip({ children }) {
  return (
    <span className="text-xs font-medium bg-navy-soft text-navy px-3 py-1.5 rounded-full">
      {children}
    </span>
  );
}

function LoadingGrid() {
  return (
    <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i}>
          <div className="aspect-[4/5] bg-cream-soft rounded-2xl animate-pulse" />
          <div className="mt-4 px-1 space-y-3">
            <div className="h-3 bg-cream-soft rounded animate-pulse w-1/3" />
            <div className="h-5 bg-cream-soft rounded animate-pulse w-3/4" />
            <div className="h-3 bg-cream-soft rounded animate-pulse w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
