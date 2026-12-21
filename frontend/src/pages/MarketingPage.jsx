import React, { useCallback, useEffect, useState } from 'react';
import { Copy, Megaphone, Sparkles, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { api, getApiErrorMessage } from '../lib/api';
import { AIBadge } from '../components/ui/AIBadge';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';

export function MarketingPage() {
  const { role } = useAuth();
  const isOwner = role === 'owner';

  const [products, setProducts] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [generating, setGenerating] = useState(false);

  const [form, setForm] = useState({
    productId: '',
    productName: '',
    details: '',
    verifiedDiscount: '',
    targetAudience: 'Local homeowners & plumbers',
    language: 'english',
    contentType: 'whatsapp_promo',
    tone: 'friendly and clear',
  });

  const loadAll = useCallback(async () => {
    try {
      const [prodRes, draftRes] = await Promise.all([
        api.get('/products?limit=100'),
        api.get('/promotions'),
      ]);
      setProducts(prodRes.data.items || []);
      setDrafts(draftRes.data.items || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      await api.post('/ai/generate-promotion', {
        productId: form.productId || null,
        productName: form.productName || undefined,
        details: form.details || undefined,
        verifiedDiscount: form.verifiedDiscount.trim() || '',
        targetAudience: form.targetAudience,
        language: form.language,
        contentType: form.contentType,
        tone: form.tone,
        saveDraft: true,
      });
      toast.success('Marketing draft generated & saved');
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/promotions/${id}`);
      toast.success('Draft deleted');
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">Marketing Studio</h1>
        <p className="text-sm text-ink-muted">
          Create honest WhatsApp promos, social captions, and product descriptions grounded in live
          prices. Drafts are never auto-published.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader title="Generate Draft" subtitle="Leave discount blank to prevent discount claims" />
          <form onSubmit={handleGenerate} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Product from Catalog (auto-fills live price)
              </label>
              <select
                value={form.productId}
                onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              >
                <option value="">Custom product / announcement</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (₹{p.sellingPrice})
                  </option>
                ))}
              </select>
            </div>

            {!form.productId && (
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Title / Subject</label>
                <input
                  type="text"
                  value={form.productName}
                  onChange={(e) => setForm((f) => ({ ...f, productName: e.target.value }))}
                  placeholder="e.g. Weekend Plumbing Stock Arrival"
                  className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Extra Verified Details
              </label>
              <textarea
                rows={2}
                value={form.details}
                onChange={(e) => setForm((f) => ({ ...f, details: e.target.value }))}
                placeholder="Optional factual notes..."
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Verified Discount (optional — leave blank for NONE)
              </label>
              <input
                type="text"
                value={form.verifiedDiscount}
                onChange={(e) => setForm((f) => ({ ...f, verifiedDiscount: e.target.value }))}
                placeholder="e.g. 5% off on orders above ₹5,000"
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Content Type</label>
                <select
                  value={form.contentType}
                  onChange={(e) => setForm((f) => ({ ...f, contentType: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-xs"
                >
                  <option value="whatsapp_promo">WhatsApp Promo</option>
                  <option value="product_description">Product Description</option>
                  <option value="social_caption">Social Caption</option>
                  <option value="festival_offer">Festival Offer</option>
                  <option value="customer_announcement">Announcement</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Language</label>
                <select
                  value={form.language}
                  onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-xs"
                >
                  <option value="english">English</option>
                  <option value="tanglish">Tanglish</option>
                  <option value="tamil">Tamil</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={form.targetAudience}
                onChange={(e) => setForm((f) => ({ ...f, targetAudience: e.target.value }))}
                placeholder="Target audience"
                className="px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-xs"
              />
              <input
                type="text"
                value={form.tone}
                onChange={(e) => setForm((f) => ({ ...f, tone: e.target.value }))}
                placeholder="Tone"
                className="px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-xs"
              />
            </div>

            <Button type="submit" className="w-full" loading={generating}>
              <Sparkles className="h-4 w-4" />
              Generate Promotional Draft
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-3 space-y-4">
          {drafts.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="No saved drafts yet"
              description="Generate a verified WhatsApp or social draft on the left to review and copy."
            />
          ) : (
            drafts.map((d) => (
              <Card key={d.id}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-sm text-ink">{d.title}</h3>
                    <Badge tone="gold">{d.language}</Badge>
                    <Badge tone="neutral">{d.contentType.replace('_', ' ')}</Badge>
                  </div>
                  <AIBadge variant="draft" />
                </div>
                <p className="text-sm text-ink bg-ivory p-3.5 rounded-xl border border-borderWarm whitespace-pre-wrap">
                  {d.draftText}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-ink-muted">
                    Discount: {d.verifiedDiscount || 'None (verified)'}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        navigator.clipboard?.writeText(d.draftText);
                        toast.success('Copied to clipboard');
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </Button>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => handleDelete(d.id)}
                        aria-label="Delete draft"
                        className="p-1.5 rounded-lg text-ink-muted hover:text-rubyStatus hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
