/** Product catalog and inventory (FR2, FR6). Only administrators can create, edit or delete. */
import { useState } from 'react';
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from '../api/productsService.js';
import ProductForm from '../components/forms/ProductForm.jsx';
import PageHeader from '../components/layout/PageHeader.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Notification from '../components/ui/Notification.jsx';
import StockBadge from '../components/ui/StockBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useFetch from '../hooks/useFetch.js';
import { formatCurrency } from '../utils/helpers.js';

export default function ProductsPage() {
  const { isAdmin } = useAuth();
  const { data: products, loading, error, reload } = useFetch(getProducts);
  const [notice, setNotice] = useState(null);
  const [editing, setEditing] = useState(null); // product being edited, or null

  /** Run an API action, show its result and refresh the list. Returns true on success. */
  const runAction = async (action, successMessage) => {
    try {
      await action();
      setNotice({ type: 'success', message: successMessage });
      reload();
      return true;
    } catch (err) {
      setNotice({ type: 'error', message: err.message });
      return false;
    }
  };

  const handleCreate = (data) => runAction(() => createProduct(data), 'Product created successfully.');

  const handleUpdate = async (data) => {
    const success = await runAction(
      () => updateProduct(editing.product_id, data),
      'Product updated successfully.',
    );
    if (success) {
      setEditing(null);
    }
    return success;
  };

  const handleDelete = (product) => {
    if (window.confirm(`Delete the product "${product.name}"?`)) {
      runAction(() => deleteProduct(product.product_id), 'Product deleted successfully.');
    }
  };

  const columns = [
    { key: 'product_id', header: 'ID' },
    { key: 'name', header: 'Name' },
    { key: 'price', header: 'Price', render: (product) => formatCurrency(product.price) },
    { key: 'stock', header: 'Stock', render: (product) => <StockBadge stock={product.stock} /> },
  ];

  if (isAdmin) {
    columns.push({
      key: 'actions',
      header: 'Actions',
      render: (product) => (
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditing(product)}>
            Edit
          </button>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(product)}>
            Delete
          </button>
        </div>
      ),
    });
  }

  return (
    <>
      <PageHeader title="Products" />
      <Notification notice={notice} onClose={() => setNotice(null)} />
      {error && <div className="alert alert-danger">{error}</div>}

      {isAdmin && (
        <section>
          <h2 className="h5">{editing ? `Edit "${editing.name}"` : 'New product'}</h2>
          {editing ? (
            <ProductForm
              key={editing.product_id}
              mode="edit"
              initialValues={editing}
              onSubmit={handleUpdate}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <ProductForm mode="create" onSubmit={handleCreate} />
          )}
        </section>
      )}

      <DataTable
        columns={columns}
        rows={products ?? []}
        rowKey="product_id"
        loading={loading}
        emptyMessage="There are no products yet."
      />
    </>
  );
}
