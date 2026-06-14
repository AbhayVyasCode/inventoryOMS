import { useCallback, useEffect, useState } from 'react';
import {
  listCustomers,
  createCustomer,
  deleteCustomer,
} from '../api/customers.js';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Spinner from '../components/Spinner.jsx';
import { TableSkeleton } from '../components/Skeleton.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { formatDateTime } from '../utils/format.js';
import { PlusIcon, TrashIcon, CustomersIcon } from '../components/icons.jsx';

const EMPTY_FORM = { full_name: '', email: '', phone: '' };

// Basic, permissive email check for client-side feedback. The backend remains
// the source of truth (uniqueness + final validation).
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCustomer(form) {
  const errors = {};
  if (!form.full_name.trim()) errors.full_name = 'Full name is required.';
  if (!form.email.trim()) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_RE.test(form.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!form.phone.trim()) errors.phone = 'Phone is required.';
  return errors;
}

/**
 * Customers page — list, create and delete customers.
 */
export default function Customers() {
  const toast = useToast();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listCustomers();
      setCustomers(data);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
  };

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (formErrors[key]) {
      setFormErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const submitForm = async (e) => {
    e.preventDefault();
    const errors = validateCustomer(form);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const payload = {
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    };

    setSaving(true);
    try {
      await createCustomer(payload);
      toast.success('Customer created.');
      setFormOpen(false);
      await load();
    } catch (err) {
      // 409 -> duplicate email.
      if (err.status === 409) {
        setFormErrors((prev) => ({ ...prev, email: err.message }));
      }
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCustomer(deleteTarget.id);
      toast.success('Customer deleted.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      // 409 -> customer has orders.
      toast.error(err.message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const renderBody = () => {
    if (loading)
      return (
        <TableSkeleton rows={6} columns={['26%', '30%', '20%', '14%', '10%']} />
      );
    if (error) {
      return (
        <ErrorState
          message={error}
          onRetry={load}
          title="Couldn't load customers"
        />
      );
    }
    if (customers.length === 0) {
      return (
        <EmptyState
          title="No customers yet"
          message="Add your first customer to start creating orders."
          icon={<CustomersIcon size={40} />}
          action={
            <button className="btn btn--primary" onClick={openCreate}>
              <PlusIcon size={18} /> Add Customer
            </button>
          }
        />
      );
    }
    return (
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Added</th>
              <th className="col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="cell-strong">{c.full_name}</td>
                <td>{c.email}</td>
                <td className="cell-muted">{c.phone}</td>
                <td className="cell-muted">{formatDateTime(c.created_at)}</td>
                <td className="col-actions">
                  <div className="row-actions">
                    <button
                      type="button"
                      className="icon-btn icon-btn--danger"
                      aria-label={`Delete ${c.full_name}`}
                      title="Delete"
                      onClick={() => setDeleteTarget(c)}
                    >
                      <TrashIcon size={17} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="page">
      <div className="page-head">
        <div className="page-head__text">
          <div className="page-head__title-row">
            <h2>Customers</h2>
            {!loading && !error ? (
              <span className="count-pill">{customers.length}</span>
            ) : null}
          </div>
          <p className="page-head__subtitle">
            People and businesses you sell to.
          </p>
        </div>
        <div className="page-head__actions">
          <button className="btn btn--primary" onClick={openCreate}>
            <PlusIcon size={18} /> Add Customer
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card__body card__body--flush">{renderBody()}</div>
      </div>

      <Modal
        open={formOpen}
        onClose={closeForm}
        title="Add Customer"
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={closeForm}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="customer-form"
              className="btn btn--primary"
              disabled={saving}
            >
              {saving ? <Spinner inline /> : null}
              Create customer
            </button>
          </>
        }
      >
        <form
          id="customer-form"
          className="form"
          onSubmit={submitForm}
          noValidate
        >
          <div className="field">
            <label className="field__label" htmlFor="c-name">
              Full name<span className="req">*</span>
            </label>
            <input
              id="c-name"
              className={`input ${formErrors.full_name ? 'input--error' : ''}`}
              value={form.full_name}
              onChange={(e) => setField('full_name', e.target.value)}
              placeholder="e.g. Jane Smith"
            />
            {formErrors.full_name ? (
              <span className="field__error">{formErrors.full_name}</span>
            ) : null}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="c-email">
              Email<span className="req">*</span>
            </label>
            <input
              id="c-email"
              className={`input ${formErrors.email ? 'input--error' : ''}`}
              type="email"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
              placeholder="jane@example.com"
            />
            {formErrors.email ? (
              <span className="field__error">{formErrors.email}</span>
            ) : (
              <span className="field__hint">Must be unique.</span>
            )}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="c-phone">
              Phone<span className="req">*</span>
            </label>
            <input
              id="c-phone"
              className={`input ${formErrors.phone ? 'input--error' : ''}`}
              value={form.phone}
              onChange={(e) => setField('phone', e.target.value)}
              placeholder="e.g. +1 555 123 4567"
            />
            {formErrors.phone ? (
              <span className="field__error">{formErrors.phone}</span>
            ) : null}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete customer"
        message={
          deleteTarget ? (
            <>
              Delete <strong>{deleteTarget.full_name}</strong>? Customers with
              existing orders cannot be deleted.
            </>
          ) : (
            ''
          )
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => (deleting ? null : setDeleteTarget(null))}
      />
    </div>
  );
}
