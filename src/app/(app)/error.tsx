'use client';
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card p-6">
      <h2 className="text-lg font-semibold text-red-700">Something went wrong</h2>
      <p className="mt-1 text-sm text-slate-600">{error.message}</p>
      <button className="btn-primary mt-4" onClick={reset}>Try again</button>
    </div>
  );
}
