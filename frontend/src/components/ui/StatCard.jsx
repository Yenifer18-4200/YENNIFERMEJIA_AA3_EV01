/** Card that shows a title and a number, used in the dashboard (FR7). */
export default function StatCard({ title, value }) {
  return (
    <div className="dashboard-card">
      <h2 className="h5">{title}</h2>
      <p className="display-5 fw-bold mb-0">{value}</p>
    </div>
  );
}
