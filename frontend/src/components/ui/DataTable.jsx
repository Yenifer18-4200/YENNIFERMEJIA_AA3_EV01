/**
 * Generic table used by every module.
 * @param {Array<{ key: string, header: string, render?: (row: object) => any }>} columns
 *   Column definition; "render" is optional and lets a column draw custom content.
 * @param {Array<object>} rows - Data to show.
 * @param {string} rowKey - Name of the field that identifies each row (for example "product_id").
 * @param {boolean} [loading] - Shows a loading message instead of the table.
 * @param {string} [emptyMessage] - Message shown when there are no rows.
 */
export default function DataTable({
  columns,
  rows,
  rowKey,
  loading = false,
  emptyMessage = 'No records found.',
}) {
  if (loading) {
    return <p className="text-muted">Loading...</p>;
  }

  return (
    <div className="table-responsive">
      <table className="table table-striped align-middle">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key}>{column.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="text-center text-muted">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row[rowKey]}>
                {columns.map((column) => (
                  <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
