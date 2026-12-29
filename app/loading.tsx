export default function Loading() {
  return (
    <div role="status" className="mx-auto max-w-6xl p-8 text-sm text-muted">
      Carregando…
      <div className="mt-5 h-32 animate-pulse rounded-2xl bg-subtle" />
    </div>
  );
}
