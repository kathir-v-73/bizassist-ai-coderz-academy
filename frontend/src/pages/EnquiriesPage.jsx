import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { api, getApiErrorMessage } from '../lib/api';
import { AIBadge } from '../components/ui/AIBadge';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmModal, Modal } from '../components/ui/Modal';
import { TableSkeleton } from '../components/ui/Skeleton';
import { SourceCard } from '../components/ui/SourceCard';
import { Pagination, Table } from '../components/ui/Table';

const STATUS_TONE = {
  new: 'info',
  pending: 'warning',
  in_progress: 'amethyst',
  resolved: 'success',
  rejected: 'danger',
};

const PRIORITY_TONE = {
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
};

export function EnquiriesPage() {
  const { role, health, business } = useAuth();
  const isOwner = role === 'owner';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('in_progress');

  const [createOpen, setCreateOpen] = useState(false);
  const [newEnquiry, setNewEnquiry] = useState({
    customerName: '',
    customerContact: '',
    message: '',
    source: 'whatsapp_paste',
  });
  const [creating, setCreating] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [manualReplyText, setManualReplyText] = useState('');
  const [replyEditMap, setReplyEditMap] = useState({});
  const [aiBusy, setAiBusy] = useState(false);
  const [replyInstruction, setReplyInstruction] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        status: statusFilter,
        priority: priorityFilter,
        language: languageFilter,
      });
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get(`/enquiries?${params.toString()}`);
      setItems(res.data.items || []);
      setMeta({ total: res.data.total || 0, totalPages: res.data.totalPages || 1 });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, priorityFilter, languageFilter]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  const openDetail = async (id) => {
    setDrawerOpen(true);
    setDetailLoading(true);
    try {
      const res = await api.get(`/enquiries/${id}`);
      setDetail(res.data);
      const map = {};
      for (const r of res.data.replies || []) {
        map[r.id] = r.editedText || r.draftText;
      }
      setReplyEditMap(map);
      setManualReplyText('');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      setDrawerOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCreateEnquiry = async (e) => {
    e.preventDefault();
    if (newEnquiry.message.trim().length < 2) {
      toast.error('Please enter the customer enquiry message.');
      return;
    }
    setCreating(true);
    try {
      const res = await api.post('/enquiries', {
        customerName: newEnquiry.customerName.trim() || null,
        customerContact: newEnquiry.customerContact.trim() || null,
        message: newEnquiry.message.trim(),
        source: newEnquiry.source,
      });
      toast.success('Enquiry saved');
      setCreateOpen(false);
      setNewEnquiry({
        customerName: '',
        customerContact: '',
        message: '',
        source: 'whatsapp_paste',
      });
      await loadEnquiries();
      openDetail(res.data.enquiry.id);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleBulkStatus = async () => {
    if (selectedIds.length === 0) return;
    try {
      await api.patch('/enquiries/bulk-status', { ids: selectedIds, status: bulkStatus });
      toast.success(`Updated ${selectedIds.length} enquiry(s) to ${bulkStatus}`);
      setSelectedIds([]);
      loadEnquiries();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleUpdateField = async (patch) => {
    if (!detail?.enquiry) return;
    try {
      await api.put(`/enquiries/${detail.enquiry.id}`, patch);
      toast.success('Enquiry updated');
      openDetail(detail.enquiry.id);
      loadEnquiries();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleSaveManualReply = async (approveImmediately = false) => {
    if (!detail?.enquiry || manualReplyText.trim().length < 2) {
      toast.error('Please write a reply first.');
      return;
    }
    try {
      await api.post(`/enquiries/${detail.enquiry.id}/replies`, {
        draftText: manualReplyText.trim(),
        language: detail.enquiry.language || 'english',
        approveImmediately,
      });
      toast.success(approveImmediately ? 'Reply approved' : 'Draft reply saved');
      setManualReplyText('');
      openDetail(detail.enquiry.id);
      loadEnquiries();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleApproveReply = async (replyId) => {
    try {
      await api.post(`/replies/${replyId}/approve`, {
        editedText: replyEditMap[replyId],
        enquiryStatus: 'resolved',
      });
      toast.success('Reply approved! Ready to copy or open in WhatsApp.');
      openDetail(detail.enquiry.id);
      loadEnquiries();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleRejectReply = async (replyId) => {
    try {
      await api.post(`/replies/${replyId}/reject`);
      toast.success('Draft rejected');
      openDetail(detail.enquiry.id);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleAiClassify = async () => {
    if (!detail?.enquiry) return;
    setAiBusy(true);
    try {
      await api.post('/ai/classify', { enquiryId: detail.enquiry.id });
      toast.success('AI classification complete');
      openDetail(detail.enquiry.id);
      loadEnquiries();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'AI unavailable — you can classify manually.'));
    } finally {
      setAiBusy(false);
    }
  };

  const handleAiGenerateReply = async (instruction = '') => {
    if (!detail?.enquiry) return;
    setAiBusy(true);
    try {
      await api.post('/ai/generate-reply', {
        enquiryId: detail.enquiry.id,
        language: detail.enquiry.language || 'english',
        instruction: instruction || undefined,
      });
      toast.success('AI reply draft created');
      openDetail(detail.enquiry.id);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'AI unavailable — write a manual reply below.'));
    } finally {
      setAiBusy(false);
    }
  };

  const buildWhatsAppLink = (text) => {
    const encoded = encodeURIComponent(text);
    // In demo/sample mode, always use WhatsApp's numberless share sheet (never target a direct phone).
    if (business?.isSampleData) {
      return `https://wa.me/?text=${encoded}`;
    }
    const raw = (detail?.enquiry?.customerContact || detail?.businessWhatsapp || '').replace(
      /\D/g,
      '',
    );
    return raw.length >= 10 && raw.length <= 15
      ? `https://wa.me/${raw}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/enquiries/${deleteTarget.id}`);
      toast.success('Enquiry deleted');
      setDeleteTarget(null);
      if (detail?.enquiry?.id === deleteTarget.id) setDrawerOpen(false);
      loadEnquiries();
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">Enquiries Inbox</h1>
          <p className="text-sm text-ink-muted">
            Paste WhatsApp messages or review incoming customer queries with grounded AI replies.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          New / Paste WhatsApp Enquiry
        </Button>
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
              placeholder="Search customer or message..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by priority"
            className="px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>

          <select
            value={languageFilter}
            onChange={(e) => {
              setLanguageFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by language"
            className="px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
          >
            <option value="all">All Languages</option>
            <option value="english">English</option>
            <option value="tamil">Tamil</option>
            <option value="tanglish">Tanglish</option>
            <option value="other">Other</option>
          </select>
        </div>

        {selectedIds.length > 0 && (
          <div className="mt-3 pt-3 border-t border-borderWarm flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-ink">
              {selectedIds.length} selected
            </span>
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-borderWarm bg-white text-xs"
            >
              <option value="new">new</option>
              <option value="pending">pending</option>
              <option value="in_progress">in_progress</option>
              <option value="resolved">resolved</option>
              <option value="rejected">rejected</option>
            </select>
            <Button size="sm" onClick={handleBulkStatus}>
              Update Status
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
              Clear
            </Button>
          </div>
        )}
      </Card>

      {error && (
        <Card className="border-rubyStatus/30 bg-rose-50/40">
          <div className="flex items-center justify-between">
            <span className="text-sm text-rubyStatus">{error}</span>
            <Button size="sm" variant="secondary" onClick={loadEnquiries}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {loading ? (
        <TableSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No enquiries found"
          description="Log a walk-in question or paste a WhatsApp enquiry to classify and draft a reply."
          actionLabel="New Enquiry"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <Card padding="p-4">
          <Table>
            <thead className="bg-ivory border-b border-borderWarm text-xs uppercase text-ink-muted">
              <tr>
                <th className="py-3 px-3 w-10">
                  <span className="sr-only">Select</span>
                </th>
                <th className="py-3 px-3 font-semibold">Customer & Message</th>
                <th className="py-3 px-3 font-semibold">Category</th>
                <th className="py-3 px-3 font-semibold">Language</th>
                <th className="py-3 px-3 font-semibold">Priority</th>
                <th className="py-3 px-3 font-semibold">Status</th>
                <th className="py-3 px-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderWarm">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-ivory/50">
                  <td className="py-3 px-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => toggleSelect(item.id)}
                      aria-label={`Select enquiry from ${item.customerName || 'customer'}`}
                    />
                  </td>
                  <td className="py-3 px-3 max-w-md">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-ink">
                        {item.customerName || 'Walk-in / WhatsApp'}
                      </span>
                      {item.isOverdue && <Badge tone="danger">Overdue</Badge>}
                      {item.possibleDuplicateOf && <Badge tone="warning">Possible duplicate</Badge>}
                      {item.needsHumanReview && <Badge tone="danger">Human review</Badge>}
                    </div>
                    <p className="text-xs text-ink-muted line-clamp-2 mt-0.5">{item.message}</p>
                  </td>
                  <td className="py-3 px-3 text-xs text-ink-muted">
                    {item.category.replace(/_/g, ' ')}
                  </td>
                  <td className="py-3 px-3">
                    <Badge tone="gold">{item.language}</Badge>
                  </td>
                  <td className="py-3 px-3">
                    <Badge tone={PRIORITY_TONE[item.priority] || 'neutral'}>{item.priority}</Badge>
                  </td>
                  <td className="py-3 px-3">
                    <Badge tone={STATUS_TONE[item.status] || 'neutral'}>
                      {item.status.replace(/_/g, ' ')}
                    </Badge>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button size="sm" variant="secondary" onClick={() => openDetail(item.id)}>
                        Open & Reply
                      </Button>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label="Delete enquiry"
                          className="p-1.5 rounded-lg text-ink-muted hover:text-rubyStatus hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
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

      {/* New Enquiry Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Customer Enquiry"
      >
        <form onSubmit={handleCreateEnquiry} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Customer Name (optional)
              </label>
              <input
                type="text"
                value={newEnquiry.customerName}
                onChange={(e) => setNewEnquiry((s) => ({ ...s, customerName: e.target.value }))}
                placeholder="e.g. Murugan"
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Phone / WhatsApp (optional)
              </label>
              <input
                type="text"
                value={newEnquiry.customerContact}
                onChange={(e) => setNewEnquiry((s) => ({ ...s, customerContact: e.target.value }))}
                placeholder="Contact label or phone (optional)"
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Source</label>
            <select
              value={newEnquiry.source}
              onChange={(e) => setNewEnquiry((s) => ({ ...s, source: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
            >
              <option value="whatsapp_paste">WhatsApp Paste</option>
              <option value="manual">Phone / Walk-in Manual Entry</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Customer Message (English, Tamil, or Tanglish) *
            </label>
            <textarea
              rows={4}
              value={newEnquiry.message}
              onChange={(e) => setNewEnquiry((s) => ({ ...s, message: e.target.value }))}
              placeholder="e.g. 1 inch PVC pipe stock irukka? rate enna?"
              className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Save Enquiry
            </Button>
          </div>
        </form>
      </Modal>

      {/* Slide-over Enquiry Detail Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-indigoNight-deep/50">
          <div className="w-full max-w-2xl bg-ivory h-full shadow-2xl border-l border-borderWarm flex flex-col">
            <div className="px-6 py-4 bg-white border-b border-borderWarm flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">Enquiry Workbench</h2>
                <p className="text-xs text-ink-muted">
                  Review classification, verify facts, and approve reply before WhatsApp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close drawer"
                className="p-2 rounded-xl text-ink-muted hover:bg-ivory"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {detailLoading || !detail ? (
                <TableSkeleton rows={4} />
              ) : (
                <>
                  <Card>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="font-semibold text-ink">
                        {detail.enquiry.customerName || 'Walk-in / WhatsApp Customer'}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {detail.enquiry.isOverdue && <Badge tone="danger">Overdue</Badge>}
                        {detail.enquiry.possibleDuplicateOf && (
                          <Badge tone="warning">Possible duplicate</Badge>
                        )}
                        <Badge tone={STATUS_TONE[detail.enquiry.status] || 'neutral'}>
                          {detail.enquiry.status}
                        </Badge>
                      </div>
                    </div>
                    {detail.enquiry.customerContact && (
                      <p className="text-xs text-ink-muted mb-2">
                        Contact: {detail.enquiry.customerContact}
                      </p>
                    )}
                    <p className="text-sm text-ink bg-ivory p-3.5 rounded-xl border border-borderWarm">
                      {detail.enquiry.message}
                    </p>

                    {/* Editable Classification / Priority / Status */}
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                          Priority (AI suggestion)
                        </label>
                        <select
                          value={detail.enquiry.priority}
                          onChange={(e) => handleUpdateField({ priority: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-borderWarm bg-white text-xs"
                        >
                          <option value="low">low</option>
                          <option value="medium">medium</option>
                          <option value="high">high</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                          Language
                        </label>
                        <select
                          value={detail.enquiry.language}
                          onChange={(e) => handleUpdateField({ language: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-borderWarm bg-white text-xs"
                        >
                          <option value="english">english</option>
                          <option value="tamil">tamil</option>
                          <option value="tanglish">tanglish</option>
                          <option value="other">other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                          Status
                        </label>
                        <select
                          value={detail.enquiry.status}
                          onChange={(e) => handleUpdateField({ status: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-borderWarm bg-white text-xs"
                        >
                          <option value="new">new</option>
                          <option value="pending">pending</option>
                          <option value="in_progress">in_progress</option>
                          <option value="resolved">resolved</option>
                          <option value="rejected">rejected</option>
                        </select>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col gap-2">
                      <input
                        type="text"
                        value={replyInstruction}
                        onChange={(e) => setReplyInstruction(e.target.value)}
                        placeholder="Optional AI reply instruction (e.g. shorter, extra polite, Tanglish)..."
                        className="w-full px-3 py-1.5 rounded-lg border border-borderWarm bg-white text-xs"
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={handleAiClassify}
                          loading={aiBusy}
                        >
                          <Sparkles className="h-3.5 w-3.5 text-amethyst" />
                          {detail.classification ? 'Re-classify with AI' : 'Classify with AI'}
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleAiGenerateReply(replyInstruction)}
                          loading={aiBusy}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Generate AI Reply
                        </Button>
                        {!health.aiConfigured && (
                          <span className="text-[11px] text-amberStatus self-center">
                            AI key not configured — manual fallback active
                          </span>
                        )}
                      </div>
                    </div>
                  </Card>

                  {/* Classification + Matched Verified Product */}
                  {detail.classification && (
                    <Card>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span className="text-sm font-semibold text-ink">AI Analysis</span>
                        <AIBadge variant="suggestion" />
                      </div>
                      <div className="text-xs text-ink-muted space-y-1">
                        <p>
                          <strong className="text-ink">Intent:</strong>{' '}
                          {detail.classification.intent} ({Math.round(detail.classification.confidence * 100)}% confidence)
                        </p>
                        <p>
                          <strong className="text-ink">Summary:</strong>{' '}
                          {detail.classification.summary}
                        </p>
                        <p>
                          <strong className="text-ink">Reason:</strong>{' '}
                          {detail.classification.reason}
                        </p>
                      </div>

                      {detail.matchedProduct && (
                        <div className="mt-3 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs">
                          <p className="font-semibold text-emeraldStatus">
                            Verified Catalog Match: {detail.matchedProduct.name}
                          </p>
                          <p className="text-ink mt-0.5">
                            Live Price: <strong>₹{detail.matchedProduct.sellingPrice}</strong> •
                            Stock: <strong>{detail.matchedProduct.stockQuantity} units</strong> (
                            {detail.matchedProduct.isAvailable ? 'Available' : 'Unavailable'})
                          </p>
                        </div>
                      )}
                    </Card>
                  )}

                  {/* Generated & Manual Replies */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-ink">Replies History</h3>

                    {detail.replies.map((r) => {
                      const currentText = replyEditMap[r.id] ?? r.editedText ?? r.draftText;
                      return (
                        <Card key={r.id}>
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              {r.tone !== 'manual' && <AIBadge variant="draft" />}
                              <Badge
                                tone={
                                  r.status === 'approved'
                                    ? 'success'
                                    : r.status === 'rejected'
                                      ? 'danger'
                                      : 'gold'
                                }
                              >
                                {r.status}
                              </Badge>
                            </div>
                            <span className="text-[11px] text-ink-muted">{r.language}</span>
                          </div>

                          {r.missingFacts?.length > 0 && (
                            <div className="mb-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amberStatus flex items-start gap-2">
                              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                              <div>
                                <strong>Needs confirmation:</strong> {r.missingFacts.join(', ')}
                              </div>
                            </div>
                          )}

                          {r.needsHumanFollowup && (
                            <div className="mb-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rubyStatus">
                              Human follow-up recommended for this complaint / issue.
                            </div>
                          )}

                          <textarea
                            rows={4}
                            value={currentText}
                            onChange={(e) =>
                              setReplyEditMap((m) => ({ ...m, [r.id]: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
                          />

                          {r.sources?.length > 0 && (
                            <div className="mt-3 space-y-2">
                              <p className="text-[11px] font-semibold uppercase text-ink-muted">
                                Knowledge Base Sources
                              </p>
                              {r.sources.map((src, idx) => (
                                <SourceCard key={idx} source={src} />
                              ))}
                            </div>
                          )}

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {r.status !== 'approved' && (
                              <Button size="sm" onClick={() => handleApproveReply(r.id)}>
                                <Check className="h-3.5 w-3.5" />
                                Approve Reply
                              </Button>
                            )}
                            {r.status === 'draft' && (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => handleRejectReply(r.id)}
                              >
                                Reject
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                navigator.clipboard?.writeText(currentText);
                                toast.success('Reply copied to clipboard');
                              }}
                            >
                              <Copy className="h-3.5 w-3.5" />
                              Copy
                            </Button>
                            <a
                              href={buildWhatsAppLink(currentText)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emeraldStatus text-white hover:opacity-95"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Open in WhatsApp
                            </a>
                          </div>
                        </Card>
                      );
                    })}

                    {/* Manual Reply Fallback Box (always works!) */}
                    <Card>
                      <p className="text-xs font-semibold text-ink mb-2">
                        Write a manual reply (always available)
                      </p>
                      <textarea
                        rows={3}
                        value={manualReplyText}
                        onChange={(e) => setManualReplyText(e.target.value)}
                        placeholder="Type your response to the customer..."
                        className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
                      />
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleSaveManualReply(false)}
                        >
                          Save Draft
                        </Button>
                        <Button size="sm" onClick={() => handleSaveManualReply(true)}>
                          Save & Approve
                        </Button>
                      </div>
                    </Card>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Enquiry"
        message="Delete this enquiry and its reply history? This action cannot be undone."
        confirmLabel="Delete"
        loading={deleting}
      />
    </div>
  );
}
