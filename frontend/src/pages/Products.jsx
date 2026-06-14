import { useCallback, useEffect, useRef, useState } from 'react';
import {
  listProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../api/products.js';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Spinner from '../components/Spinner.jsx';
import { TableSkeleton } from '../components/Skeleton.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { StockBadge } from '../components/Badge.jsx';
import { formatCurrency } from '../utils/format.js';
import {
  PlusIcon,
  EditIcon,
  TrashIcon,
  SearchIcon,
  ProductsIcon,
} from '../components/icons.jsx';

const EMPTY_FORM = {
  name: '',
  sku: '',
  description: '',
  price: '',
  quantity: '',
  low_stock_threshold: '',
};

/**
 * Validate the product form. Returns an object of field -> error message.
 * Client-side mirrors backend rules: name/sku required, price >= 0, qty >= 0.
 */
function validateProduct(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Name is required.';
  if (!form.sku.trim()) errors.sku = 'SKU is required.';

  if (form.price === '' || form.price === null) {
    errors.price = 'Price is required.';
  } else if (Number.isNaN(Number(form.price))) {
    errors.price = 'Price must be a number.';
  } else if (Number(form.price) < 0) {
    errors.price = 'Price cannot be negative.';
  }

  if (form.quantity === '' || form.quantity === null) {
    errors.quantity = 'Quantity is required.';
  } else if (!Number.isInteger(Number(form.quantity))) {
    errors.quantity = 'Quantity must be a whole number.';
  } else if (Number(form.quantity) < 0) {
    errors.quantity = 'Quantity cannot be negative.';
  }

  if (form.low_stock_threshold !== '' && form.low_stock_threshold !== null) {
    if (!Number.isInteger(Number(form.low_stock_threshold))) {
      errors.low_stock_threshold = 'Threshold must be a whole number.';
    } else if (Number(form.low_stock_threshold) < 0) {
      errors.low_stock_threshold = 'Threshold cannot be negative.';
    }
  }

  return errors;
}

/**
 * Products page — list, search, create, edit and delete products.
 */
export default function Products() {
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [lowStock, setLowStock] = useState(false);
  const debounceRef = useRef(null);

  // Form modal state. editing === null means "create".
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Delete confirm state.
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(
    async (searchValue, lowStockValue) => {
      setLoading(true);
      setError(null);
      try {
        const data = await listProducts({
          search: searchValue,
          lowStock: lowStockValue,
        });
        setProducts(data);
      } catch (err) {
        setError(err.message);
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  // Initial load.
  useEffect(() => {
    load('', false);
  }, [load]);

  // Debounced search.
  const onSearchChange = (value) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(value.trim(), lowStock), 350);
  };

  // Toggle the low-stock-only filter and reload immediately.
  const onLowStockToggle = (checked) => {
    setLowStock(checked);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    load(search.trim(), checked);
  };

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    []
  );

  // --- Form handlers -------------------------------------------------------
  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setFormOpen(true);
  };

  const openEdit = (product) => {
    setEditing(product);
    setForm({
      name: product.name ?? '',
      sku: product.sku ?? '',
      description: product.description ?? '',
      price: product.price != null ? String(product.price) : '',
      quantity: product.quantity != null ? String(product.quantity) : '',
      low_stock_threshold:
        product.low_stock_threshold != null
          ? String(product.low_stock_threshold)
          : '',
    });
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
    const errors = validateProduct(form);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    // Build payload with proper numeric types.
    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      description: form.description.trim() ? form.description.trim() : null,
      price: Number(form.price),
      quantity: Number(form.quantity),
    };
    if (form.low_stock_threshold !== '') {
      payload.low_stock_threshold = Number(form.low_stock_threshold);
    }

    setSaving(true);
    try {
      if (editing) {
        await updateProduct(editing.id, payload);
        toast.success('Product updated.');
      } else {
        await createProduct(payload);
        toast.success('Product created.');
      }
      setFormOpen(false);
      await load(search.trim(), lowStock);
    } catch (err) {
      // Surface backend conflict (e.g. duplicate SKU -> 409) as a toast and,
      // when relevant, mark the SKU field inline.
      if (err.status === 409) {
        setFormErrors((prev) => ({ ...prev, sku: err.message }));
      }
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  // --- Delete handlers -----------------------------------------------------
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget.id);
      toast.success('Product deleted.');
      setDeleteTarget(null);
      await load(search.trim(), lowStock);
    } catch (err) {
      // 409 -> product is referenced by order items.
      toast.error(err.message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  // --- Render --------------------------------------------------------------
  const renderBody = () => {
    if (loading)
      return (
        <TableSkeleton
          rows={6}
          columns={['28%', '18%', '14%', '14%', '14%', '12%']}
        />
      );
    if (error) {
      return (
        <ErrorState
          message={error}
          onRetry={() => load(search.trim(), lowStock)}
          title="Couldn't load products"
        />
      );
    }
    if (products.length === 0) {
      const filtered = Boolean(search) || lowStock;
      let emptyTitle = 'No products yet';
      let emptyMessage = 'Add your first product to start tracking inventory.';
      if (lowStock) {
        emptyTitle = 'No low-stock products';
        emptyMessage = search
          ? 'No matching products are at or below their threshold.'
          : 'Every product is above its low-stock threshold.';
      } else if (search) {
        emptyTitle = 'No products match your search';
        emptyMessage = 'Try a different name or SKU.';
      }
      return (
        <EmptyState
          title={emptyTitle}
          message={emptyMessage}
          icon={<ProductsIcon size={40} />}
          action={
            !filtered ? (
              <button className="btn btn--primary" onClick={openCreate}>
                <PlusIcon size={18} /> Add Product
              </button>
            ) : null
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
              <th>SKU</th>
              <th className="num">Price</th>
              <th className="num">Quantity</th>
              <th>Stock</th>
              <th className="col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td className="cell-strong">{p.name}</td>
                <td className="cell-mono">{p.sku}</td>
                <td className="num">{formatCurrency(p.price)}</td>
                <td className="num">{p.quantity}</td>
                <td>
                  <StockBadge
                    quantity={p.quantity}
                    threshold={p.low_stock_threshold}
                  />
                </td>
                <td className="col-actions">
                  <div className="row-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Edit ${p.name}`}
                      title="Edit"
                      onClick={() => openEdit(p)}
                    >
                      <EditIcon size={17} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--danger"
                      aria-label={`Delete ${p.name}`}
                      title="Delete"
                      onClick={() => setDeleteTarget(p)}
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
            <h2>Products</h2>
            {!loading && !error ? (
              <span className="count-pill">{products.length}</span>
            ) : null}
          </div>
          <p className="page-head__subtitle">
            Manage your catalog and stock levels.
          </p>
        </div>
        <div className="page-head__actions">
          <button className="btn btn--primary" onClick={openCreate}>
            <PlusIcon size={18} /> Add Product
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="search">
          <span className="search__icon">
            <SearchIcon size={18} />
          </span>
          <input
            className="input"
            type="search"
            placeholder="Search by name or SKU…"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search products"
          />
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={lowStock}
            onChange={(e) => onLowStockToggle(e.target.checked)}
          />
          Low stock only
        </label>
      </div>

      <div className="card">
        <div className="card__body card__body--flush">{renderBody()}</div>
      </div>

      {/* Create / edit modal */}
      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? 'Edit Product' : 'Add Product'}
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
              form="product-form"
              className="btn btn--primary"
              disabled={saving}
            >
              {saving ? <Spinner inline /> : null}
              {editing ? 'Save changes' : 'Create product'}
            </button>
          </>
        }
      >
        <form id="product-form" className="form" onSubmit={submitForm} noValidate>
          <div className="field">
            <label className="field__label" htmlFor="p-name">
              Name<span className="req">*</span>
            </label>
            <input
              id="p-name"
              className={`input ${formErrors.name ? 'input--error' : ''}`}
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              placeholder="e.g. Wireless Mouse"
            />
            {formErrors.name ? (
              <span className="field__error">{formErrors.name}</span>
            ) : null}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="p-sku">
              SKU<span className="req">*</span>
            </label>
            <input
              id="p-sku"
              className={`input ${formErrors.sku ? 'input--error' : ''}`}
              value={form.sku}
              onChange={(e) => setField('sku', e.target.value)}
              placeholder="e.g. WM-001"
            />
            {formErrors.sku ? (
              <span className="field__error">{formErrors.sku}</span>
            ) : (
              <span className="field__hint">Must be unique.</span>
            )}
          </div>

          <div className="form-row">
            <div className="field">
              <label className="field__label" htmlFor="p-price">
                Price<span className="req">*</span>
              </label>
              <input
                id="p-price"
                className={`input ${formErrors.price ? 'input--error' : ''}`}
                type="number"
                step="0.01"
                min="0"
                value={form.price}
                onChange={(e) => setField('price', e.target.value)}
                placeholder="0.00"
              />
              {formErrors.price ? (
                <span className="field__error">{formErrors.price}</span>
              ) : null}
            </div>

            <div className="field">
              <label className="field__label" htmlFor="p-qty">
                Quantity<span className="req">*</span>
              </label>
              <input
                id="p-qty"
                className={`input ${formErrors.quantity ? 'input--error' : ''}`}
                type="number"
                step="1"
                min="0"
                value={form.quantity}
                onChange={(e) => setField('quantity', e.target.value)}
                placeholder="0"
              />
              {formErrors.quantity ? (
                <span className="field__error">{formErrors.quantity}</span>
              ) : null}
            </div>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="p-threshold">
              Low-stock threshold
            </label>
            <input
              id="p-threshold"
              className={`input ${
                formErrors.low_stock_threshold ? 'input--error' : ''
              }`}
              type="number"
              step="1"
              min="0"
              value={form.low_stock_threshold}
              onChange={(e) => setField('low_stock_threshold', e.target.value)}
              placeholder="Defaults to 10"
            />
            {formErrors.low_stock_threshold ? (
              <span className="field__error">
                {formErrors.low_stock_threshold}
              </span>
            ) : (
              <span className="field__hint">
                Quantity at or below this flags the product as low stock.
              </span>
            )}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="p-desc">
              Description
            </label>
            <textarea
              id="p-desc"
              className="textarea"
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              placeholder="Optional notes about the product…"
            />
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete product"
        message={
          deleteTarget ? (
            <>
              Delete <strong>{deleteTarget.name}</strong> ({deleteTarget.sku})?
              This action cannot be undone. Products referenced by existing
              orders cannot be deleted.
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
