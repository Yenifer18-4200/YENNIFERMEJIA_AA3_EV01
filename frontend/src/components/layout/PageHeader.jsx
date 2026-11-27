/** Page title with an optional area for action buttons. */
export default function PageHeader({ title, children }) {
  return (
    <div className="d-flex justify-content-between align-items-center mb-4">
      <h1 className="h2 mb-0">{title}</h1>
      <div>{children}</div>
    </div>
  );
}
