import { EmptyState, ErrorState, LoadingState } from './States';

export function Table({
  columns = [],
  data = [],
  loading = false,
  error = null,
  onRetry,
  emptyTitle,
  emptyDescription,
  emptyAction,
  keyExtractor = (row, idx) => row.id ?? idx
}) {
  if (loading) {
    return <LoadingState label="Loading records..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  if (!data.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-border bg-canvas/70 text-ink-muted">
            {columns.map((col) => (
              <th key={col.key} className="px-4 py-2.5 font-medium">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border-subtle">
          {data.map((row, idx) => (
            <tr key={keyExtractor(row, idx)} className="hover:bg-canvas/50">
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-2.5 text-ink-secondary">
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
