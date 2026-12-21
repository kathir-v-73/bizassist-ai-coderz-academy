import React, { useCallback, useEffect, useState } from 'react';
import { Package, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { api, getApiErrorMessage } from '../lib/api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmModal, Modal } from '../components/ui/Modal';
import { TableSkeleton } from '../components/ui/Skeleton';
import { Pagination, Table } from '../components/ui/Table';

const EMPTY_FORM = {
  name: '',
  category: '',
  description: '',
  purchasePrice: '',
  sellingPrice: '',
  mrp: '',
  stockQuantity: '0',
  isAvailable: true,
  imageUrl: '',
};

export function ProductsPage() {
  const { role } = useAuth();
  const isOwner = role === 'owner';

  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [availability, setAvailability] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        sortBy,
        sortOrder: sortBy === 'name' ? 'asc' : 'desc',
        availability,
      });
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'all') params.set('category', category);

      const res = await api.get(`/products?${params.toString()}`);
      setItems(res.data.items || []);
      setCategories(res.data.categories || []);
      setMeta({ total: res.data.total || 0, totalPages: res.data.totalPages || 1 });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, category, availability, sortBy]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name || '',
      category: p.category || '',
      description: p.description || '',
      purchasePrice: p.purchasePrice ?? '',
      sellingPrice: p.sellingPrice ?? '',
      mrp: p.mrp ?? '',
      stockQuantity: String(p.stockQuantity ?? 0),
      isAvailable: Boolean(p.isAvailable),
      imageUrl: p.imageUrl || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const body = new FormData();
    body.append('image', file);
    setUploading(true);
    try {
      const res = await api.post('/products/upload-image', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, imageUrl: res.data.imageUrl }));
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Image upload failed'));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters';
    if (form.category.trim().length < 2) errs.category = 'Category is required';
    if (form.sellingPrice === '' || Number(form.sellingPrice) < 0) {
      errs.sellingPrice = 'Valid selling price is required';
    }
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = {
      name: form.name.trim(),
      category: form.category.trim(),
      description: form.description.trim() || null,
      purchasePrice: form.purchasePrice === '' ? null : Number(form.purchasePrice),
      sellingPrice: Number(form.sellingPrice),
      mrp: form.mrp === '' ? null : Number(form.mrp),
      stockQuantity: Number(form.stockQuantity || 0),
      isAvailable: Boolean(form.isAvailable),
      imageUrl: form.imageUrl.trim() || null,
    };

    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        toast.success('Product updated');
      } else {
        await api.post('/products', payload);
        toast.success('Product added');
      }
      setModalOpen(false);
      loadProducts();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget.id}`);
      toast.success('Product deleted');
      setDeleteTarget(null);
      loadProducts();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">Products Catalog</h1>
          <p className="text-sm text-ink-muted">
            Live prices and stock quantities here are injected directly into AI reply prompts.
          </p>
        </div>
        {isOwner && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card padding="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-3" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search product name..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
            />
          </div>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by availability"
            className="px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
          >
            <option value="all">All Stock Status</option>
            <option value="available">Available</option>
            <option value="low_stock">Low Stock (1–10)</option>
            <option value="out_of_stock">Out of Stock (0)</option>
            <option value="unavailable">Marked Unavailable</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort products"
            className="px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
          >
            <option value="createdAt">Newest First</option>
            <option value="name">Name (A–Z)</option>
            <option value="sellingPrice">Selling Price</option>
            <option value="stockQuantity">Stock Quantity</option>
          </select>
        </div>
      </Card>

      {error && (
        <Card className="border-rubyStatus/30 bg-rose-50/40">
          <div className="flex items-center justify-between">
            <span className="text-sm text-rubyStatus">{error}</span>
            <Button size="sm" variant="secondary" onClick={loadProducts}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {loading ? (
        <TableSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products match your filter"
          description="Add your shop items with verified selling price and stock so AI replies stay 100% factual."
          actionLabel={isOwner ? 'Add Product' : undefined}
          onAction={isOwner ? openCreate : undefined}
        />
      ) : (
        <Card padding="p-4">
          <Table>
            <thead className="bg-ivory border-b border-borderWarm text-xs uppercase text-ink-muted">
              <tr>
                <th className="py-3 px-4 font-semibold">Product</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                {isOwner && <th className="py-3 px-4 font-semibold">Purchase (Owner)</th>}
                <th className="py-3 px-4 font-semibold">Selling Price</th>
                <th className="py-3 px-4 font-semibold">Stock</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                {isOwner && <th className="py-3 px-4 font-semibold text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-borderWarm">
              {items.map((p) => (
                <tr key={p.id} className="hover:bg-ivory/50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {p.imageUrl ? (
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="h-10 w-10 rounded-lg object-cover border border-borderWarm shrink-0"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-ivory border border-borderWarm flex items-center justify-center text-ink-muted shrink-0">
                          <Package className="h-4 w-4" />
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-ink">{p.name}</p>
                        {p.description && (
                          <p className="text-xs text-ink-muted line-clamp-1">{p.description}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-ink-muted">{p.category}</td>
                  {isOwner && (
                    <td className="py-3 px-4 text-xs text-ink-muted">
                      {p.purchasePrice ? `₹${p.purchasePrice}` : '—'}
                    </td>
                  )}
                  <td className="py-3 px-4 font-semibold text-ink">
                    ₹{p.sellingPrice}
                    {p.mrp && (
                      <span className="ml-1.5 text-xs font-normal text-ink-muted line-through">
                        ₹{p.mrp}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <Badge
                      tone={
                        p.stockQuantity === 0
                          ? 'danger'
                          : p.stockQuantity <= 10
                            ? 'warning'
                            : 'success'
                      }
                    >
                      {p.stockQuantity} units
                    </Badge>
                  </td>
                  <td className="py-3 px-4">
                    <Badge tone={p.isAvailable && p.stockQuantity > 0 ? 'success' : 'neutral'}>
                      {p.isAvailable && p.stockQuantity > 0 ? 'Available' : 'Unavailable'}
                    </Badge>
                  </td>
                  {isOwner && (
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          aria-label={`Edit ${p.name}`}
                          className="p-1.5 rounded-lg text-ink-muted hover:text-amethyst hover:bg-amethyst-soft"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          aria-label={`Delete ${p.name}`}
                          className="p-1.5 rounded-lg text-ink-muted hover:text-rubyStatus hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination
            page={page}
            totalPages={meta.totalPages}
            total={meta.total}
            onPageChange={setPage}
          />
        </Card>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Product' : 'Add Product'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Product Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
              {formErrors.name && <p className="text-xs text-rubyStatus mt-1">{formErrors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Category *</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                placeholder="e.g. Pipes & Fittings"
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
              {formErrors.category && (
                <p className="text-xs text-rubyStatus mt-1">{formErrors.category}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Purchase ₹ (Owner)
              </label>
              <input
                type="number"
                step="0.01"
                value={form.purchasePrice}
                onChange={(e) => setForm((f) => ({ ...f, purchasePrice: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Selling ₹ *</label>
              <input
                type="number"
                step="0.01"
                value={form.sellingPrice}
                onChange={(e) => setForm((f) => ({ ...f, sellingPrice: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
              {formErrors.sellingPrice && (
                <p className="text-xs text-rubyStatus mt-1">{formErrors.sellingPrice}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">MRP ₹</label>
              <input
                type="number"
                step="0.01"
                value={form.mrp}
                onChange={(e) => setForm((f) => ({ ...f, mrp: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Stock Qty</label>
              <input
                type="number"
                value={form.stockQuantity}
                onChange={(e) => setForm((f) => ({ ...f, stockQuantity: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={form.isAvailable}
                onChange={(e) => setForm((f) => ({ ...f, isAvailable: e.target.checked }))}
                className="rounded border-borderWarm text-amethyst"
              />
              Available for sale
            </label>

            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-borderWarm bg-ivory text-xs font-medium cursor-pointer hover:bg-champagne-light/40">
              <Upload className="h-4 w-4" />
              {uploading ? 'Uploading...' : 'Upload Image (max 2MB)'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>

          {form.imageUrl && (
            <p className="text-xs text-emeraldStatus">Attached image: {form.imageUrl}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingId ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        loading={deleting}
      />
    </div>
  );
}
