import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { api, getApiErrorMessage } from '../lib/api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmModal, Modal } from '../components/ui/Modal';
import { CardSkeleton } from '../components/ui/Skeleton';

const EMPTY_DOC = {
  title: '',
  docType: 'policy',
  question: '',
  content: '',
};

export function KnowledgeBasePage() {
  const { role } = useAuth();
  const isOwner = role === 'owner';

  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_DOC);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDocs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/knowledge');
      setDocs(res.data.items || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_DOC);
    setModalOpen(true);
  };

  const openEdit = (doc) => {
    setEditingId(doc.id);
    setForm({
      title: doc.title || '',
      docType: doc.docType || 'text',
      question: doc.question || '',
      content: doc.content || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.title.trim().length < 2 || form.content.trim().length < 5) {
      toast.error('Please enter both a title and content.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        docType: form.docType,
        question: form.docType === 'faq' ? form.question.trim() || null : null,
        content: form.content.trim(),
      };
      const res = editingId
        ? await api.put(`/knowledge/${editingId}`, payload)
        : await api.post('/knowledge', payload);
      if (res.data.warning) {
        toast(res.data.warning, { icon: '⚠️' });
      } else {
        toast.success(editingId ? 'Entry updated & re-indexed' : 'Entry added & embedded');
      }
      setModalOpen(false);
      loadDocs();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    setUploading(true);
    try {
      const res = await api.post('/knowledge/upload', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data.warning) {
        toast(res.data.warning, { icon: '⚠️' });
      } else {
        toast.success(`Uploaded & indexed (${res.data.document.chunkCount} chunks)`);
      }
      loadDocs();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'File upload failed'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/knowledge/${deleteTarget.id}`);
      toast.success('Knowledge entry deleted');
      setDeleteTarget(null);
      loadDocs();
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">Knowledge Base</h1>
          <p className="text-sm text-ink-muted">
            Policies, FAQs, and uploaded PDF/TXT documents automatically chunked and embedded for RAG.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-borderWarm bg-white text-sm font-medium text-ink hover:bg-ivory cursor-pointer">
            <Upload className="h-4 w-4 text-amethyst" />
            {uploading ? 'Indexing...' : 'Upload PDF / TXT'}
            <input
              type="file"
              accept=".pdf,.txt,application/pdf,text/plain"
              onChange={handleFileUpload}
              className="hidden"
              disabled={uploading}
            />
          </label>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Entry
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-rubyStatus/30 bg-rose-50/40">
          <div className="flex items-center justify-between">
            <span className="text-sm text-rubyStatus">{error}</span>
            <Button size="sm" variant="secondary" onClick={loadDocs}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : docs.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No knowledge entries yet"
          description="Add your return policy, delivery fees, or FAQs so AI replies stay accurate and verifiable."
          actionLabel="Add first entry"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {docs.map((doc) => (
            <Card key={doc.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-ink">{doc.title}</h3>
                    <Badge tone="gold">{doc.docType.replace('_', ' ')}</Badge>
                  </div>
                  <Badge tone={doc.chunkCount > 0 ? 'success' : 'warning'}>
                    {doc.chunkCount} chunks
                  </Badge>
                </div>
                {doc.question && (
                  <p className="text-xs font-medium text-amethyst mb-1">Q: {doc.question}</p>
                )}
                <p className="text-xs text-ink-muted leading-relaxed line-clamp-4">{doc.content}</p>
                {doc.sourceFilename && (
                  <p className="mt-2 text-[11px] text-ink-muted">Source file: {doc.sourceFilename}</p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-borderWarm flex items-center justify-end gap-2">
                <Button size="sm" variant="secondary" onClick={() => openEdit(doc)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edit & Re-embed
                </Button>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(doc)}
                    aria-label={`Delete ${doc.title}`}
                    className="p-2 rounded-lg text-ink-muted hover:text-rubyStatus hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Knowledge Entry' : 'Add Knowledge Entry'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Return Policy"
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Type</label>
              <select
                value={form.docType}
                onChange={(e) => setForm((f) => ({ ...f, docType: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              >
                <option value="policy">Policy</option>
                <option value="faq">FAQ</option>
                <option value="product_info">Product Info</option>
                <option value="text">General Text</option>
              </select>
            </div>
          </div>

          {form.docType === 'faq' && (
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">FAQ Question</label>
              <input
                type="text"
                value={form.question}
                onChange={(e) => setForm((f) => ({ ...f, question: e.target.value }))}
                placeholder="e.g. Do you offer same-day delivery?"
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Content / Answer *</label>
            <textarea
              rows={6}
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              placeholder="Write verified facts only..."
              className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingId ? 'Save & Re-index' : 'Save & Embed'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Knowledge Entry"
        message={`Delete "${deleteTarget?.title}" and all its embedded vector chunks?`}
        confirmLabel="Delete"
        loading={deleting}
      />
    </div>
  );
}
