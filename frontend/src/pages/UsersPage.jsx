/** User administration (FR1). This page is only available to administrators. */
import { useState } from 'react';
import { deleteUser, getUsers, registerUser, updateUser } from '../api/usersService.js';
import UserForm from '../components/forms/UserForm.jsx';
import PageHeader from '../components/layout/PageHeader.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Notification from '../components/ui/Notification.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useFetch from '../hooks/useFetch.js';

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { data: users, loading, error, reload } = useFetch(getUsers);
  const [notice, setNotice] = useState(null);
  const [editing, setEditing] = useState(null); // user being edited, or null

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

  const handleCreate = (data) => runAction(() => registerUser(data), 'User registered successfully.');

  const handleUpdate = async (data) => {
    const success = await runAction(() => updateUser(editing.user_id, data), 'User updated successfully.');
    if (success) {
      setEditing(null);
    }
    return success;
  };

  const handleDelete = (target) => {
    if (window.confirm(`Delete the user "${target.name}"?`)) {
      runAction(() => deleteUser(target.user_id), 'User deleted successfully.');
    }
  };

  const columns = [
    { key: 'user_id', header: 'ID' },
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (item) => (
        <span className={`badge ${item.role === 'admin' ? 'bg-primary' : 'bg-secondary'}`}>{item.role}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (item) => (
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditing(item)}>
            Edit
          </button>
          {/* An administrator cannot delete their own account by mistake. */}
          <button
            type="button"
            className="btn btn-sm btn-outline-danger"
            disabled={item.user_id === currentUser.user_id}
            onClick={() => handleDelete(item)}
          >
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Users" />
      <Notification notice={notice} onClose={() => setNotice(null)} />
      {error && <div className="alert alert-danger">{error}</div>}

      <section>
        <h2 className="h5">{editing ? `Edit "${editing.name}"` : 'New user'}</h2>
        {editing ? (
          <UserForm
            key={editing.user_id}
            mode="edit"
            initialValues={editing}
            onSubmit={handleUpdate}
            onCancel={() => setEditing(null)}
          />
        ) : (
          <UserForm mode="create" onSubmit={handleCreate} />
        )}
      </section>

      <DataTable
        columns={columns}
        rows={users ?? []}
        rowKey="user_id"
        loading={loading}
        emptyMessage="There are no users yet."
      />
    </>
  );
}
