/** Colored label for the stock level: warning when the stock is low, success otherwise. */
import { LOW_STOCK_THRESHOLD } from '../../utils/helpers.js';

export default function StockBadge({ stock }) {
  const isLow = stock <= LOW_STOCK_THRESHOLD;
  return (
    <span className={`badge ${isLow ? 'bg-warning text-dark' : 'bg-success'}`}>
      {stock} {isLow ? '(low stock)' : 'in stock'}
    </span>
  );
}
