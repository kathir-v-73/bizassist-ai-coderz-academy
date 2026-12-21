import React, { useCallback, useEffect, useState } from 'react';
import { MessageSquareHeart, Plus, Sparkles, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { api, getApiErrorMessage } from '../lib/api';
import { AIBadge } from '../components/ui/AIBadge';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { CardSkeleton } from '../components/ui/Skeleton';

const SENTIMENT_COLORS = {
  positive: '#138A5B',
  neutral: '#D4AF5A',
  negative: '#C2334D',
};

export function FeedbackPage() {
  const { role } = useAuth();
  const isOwner = role === 'owner';

  const [data, setData] = useState({ items: [], aggregates: null });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState('single');
  const [customerName, setCustomerName] = useState('');
  const [message, setMessage] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [rating, setRating] = useState('5');
  const [submitting, setSubmitting] = useState(false);

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/feedback');
      setData(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload =
        mode === 'bulk'
          ? { bulkText, analyzeNow: true }
          : {
              customerName: customerName.trim() || null,
              message: message.trim(),
              rating: Number(rating),
              analyzeNow: true,
            };
      await api.post('/feedback', payload);
      toast.success('Feedback saved and analyzed');
      setModalOpen(false);
      setCustomerName('');
      setMessage('');
      setBulkText('');
      loadFeedback();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnalyzePending = async () => {
    try {
      const res = await api.post('/ai/analyse-feedback');
      toast.success(`Analyzed ${res.data.analyzedCount} feedback item(s)`);
      loadFeedback();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/feedback/${id}`);
      toast.success('Deleted');
      loadFeedback();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const agg = data.aggregates;
  const pieData = agg
    ? [
        { name: 'Positive', value: agg.sentimentCounts.positive, color: SENTIMENT_COLORS.positive },
        { name: 'Neutral', value: agg.sentimentCounts.neutral, color: SENTIMENT_COLORS.neutral },
        { name: 'Negative', value: agg.sentimentCounts.negative, color: SENTIMENT_COLORS.negative },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Customer Feedback Analysis
          </h1>
          <p className="text-sm text-ink-muted">
            Paste customer reviews to spot recurring complaints, sentiment shifts, and action items.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {agg?.sentimentCounts?.unanalyzed > 0 && (
            <Button variant="secondary" onClick={handleAnalyzePending}>
              <Sparkles className="h-4 w-4 text-amethyst" />
              Analyze Pending ({agg.sentimentCounts.unanalyzed})
            </Button>
          )}
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add / Bulk Paste Feedback
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={MessageSquareHeart}
          title="No feedback recorded yet"
          description="Add individual or bulk customer feedback to surface recurring themes with AI."
          actionLabel="Add Feedback"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <CardHeader
                title="Sentiment Distribution"
                subtitle="Built from live analysed feedback records"
                action={<AIBadge variant="suggestion" />}
              />
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={78}
                      label
                    >
                      {pieData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Recurring Themes"
                subtitle="Most frequently mentioned issues & praise"
              />
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={(agg?.recurringThemes || []).slice(0, 6)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8E1D5" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="theme" width={120} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#5B45C8" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {agg?.topSuggestions?.length > 0 && (
            <Card>
              <CardHeader title="Top AI Improvement Suggestions" />
              <ul className="list-disc list-inside text-sm text-ink space-y-1.5">
                {agg.topSuggestions.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.items.map((item) => (
              <Card key={item.id}>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-ink">
                      {item.customerName || 'Anonymous Customer'}
                    </span>
                    {item.sentiment && (
                      <Badge
                        tone={
                          item.sentiment === 'positive'
                            ? 'success'
                            : item.sentiment === 'negative'
                              ? 'danger'
                              : 'gold'
                        }
                      >
                        {item.sentiment}
                      </Badge>
                    )}
                  </div>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label="Delete feedback"
                      className="text-ink-muted hover:text-rubyStatus"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="text-sm text-ink leading-relaxed">{item.message}</p>
                {item.summary && (
                  <p className="mt-2 text-xs text-ink-muted">
                    <strong className="text-ink">Summary:</strong> {item.summary}
                  </p>
                )}
                {item.themes?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {item.themes.map((t, i) => (
                      <Badge key={i} tone="amethyst">
                        {t}
                      </Badge>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Customer Feedback">
        <div className="flex gap-2 mb-4">
          <Button
            size="sm"
            variant={mode === 'single' ? 'primary' : 'secondary'}
            onClick={() => setMode('single')}
          >
            Single Entry
          </Button>
          <Button
            size="sm"
            variant={mode === 'bulk' ? 'primary' : 'secondary'}
            onClick={() => setMode('bulk')}
          >
            Bulk Paste (one per line)
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'single' ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer name (optional)"
                  className="px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
                />
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
                >
                  <option value="5">5 Stars</option>
                  <option value="4">4 Stars</option>
                  <option value="3">3 Stars</option>
                  <option value="2">2 Stars</option>
                  <option value="1">1 Star</option>
                </select>
              </div>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Paste customer feedback in English, Tamil, or Tanglish..."
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
            </>
          ) : (
            <textarea
              rows={6}
              required
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={'One feedback per line...\nDelivery was late yesterday.\nGood pricing and friendly staff!'}
              className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
            />
          )}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Save & Analyze
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
