import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="max-w-7xl mx-auto px-6 pt-16 pb-24">
      <div className="border border-line rounded-2xl p-14 text-center">
        <h1 className="font-display text-3xl text-ink">Page not found.</h1>
        <p className="mt-3 text-sm text-muted">
          The address may be mistyped, or the page may have moved.
        </p>
        <Link
          to="/"
          className="inline-block mt-6 bg-brand text-white hover:bg-brand-dark px-5 py-2.5 rounded-full text-sm font-medium transition"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
