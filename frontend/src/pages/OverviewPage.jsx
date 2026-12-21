import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Inbox,
  Package,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, getApiErrorMessage } from '../lib/api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/Skeleton';
import { StatCard } from '../components/ui/StatCard';

export function OverviewPage() {
  const { business, health } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recentEnquiries, setRecentEnquiries] = useState([]);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [stats, setStats] = useState({
    totalEnquiries: 0,
    openEnquiries: 0,
    highPriority: 0,
    totalProducts: 0,
    acceptanceRatePct: null,
    avgReplyMins: null,
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const ovRes = await api.get('/analytics/overview?range=all');
      const ov = ovRes.data;
      setRecentEnquiries(ov.recentEnquiries || []);
      setLowStockProducts(ov.lowStockProducts || []);
      setStats({
        totalEnquiries: ov.totalEnquiries ?? 0,
        openEnquiries: ov.statusCounts?.new ?? 0,
        highPriority: ov.highPriorityCount ?? 0,
        totalProducts: ov.totalProducts ?? 0,
        acceptanceRatePct: ov.aiDraftAcceptance?.acceptanceRatePct ?? null,
        avgReplyMins: ov.avgTimeToFirstApprovedReplyMinutes ?? null,
      });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Welcome Banner Hero Card */}
      <section className="rounded-[16px] bg-gradient-to-r from-indigoNight via-indigoNight-kpiStart to-indigoNight-kpiEnd text-white p-6 sm:p-8 shadow-card border border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div>
            <p className="text-xs uppercase tracking-widest text-champagne-light font-semibold">
              {today}
            </p>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
              {business?.name || 'Your Business Suite'}
            </h1>
            <p className="mt-2 text-sm text-white/80 max-w-2xl">
              Respond quickly to English, Tamil, and Tanglish customer questions using live
              product facts and verified shop policies.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="gold" onClick={() => navigate('/enquiries')}>
              <Plus className="h-4 w-4" />
              New Enquiry
            </Button>
            <Button
              variant="secondary"
              className="!bg-white/10 !border-white/20 !text-white hover:!bg-white/20"
              onClick={() => navigate('/products')}
            >
              <Package className="h-4 w-4" />
              Manage Products
            </Button>
          </div>
        </div>
      </section>

      {error && (
        <Card className="border-rubyStatus/30 bg-rose-50/50">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-rubyStatus font-medium">{error}</p>
            <Button size="sm" variant="secondary" onClick={loadData}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            title="Total Enquiries"
            value={stats.totalEnquiries}
            subtitle="All channels combined"
            icon={Inbox}
          />
          <StatCard
            title="New Enquiries"
            value={stats.openEnquiries}
            subtitle="Awaiting classification or reply"
            icon={CheckCircle2}
          />
          <StatCard
            title="High Priority"
            value={stats.highPriority}
            subtitle="Complaints & urgent requests"
            icon={AlertTriangle}
          />
          <StatCard
            title="AI Acceptance Rate"
            value={stats.acceptanceRatePct !== null ? `${stats.acceptanceRatePct}%` : `${stats.totalProducts}`}
            subtitle={
              stats.acceptanceRatePct !== null
                ? `Avg reply: ${stats.avgReplyMins ?? '—'}m • ${stats.totalProducts} products`
                : health.aiConfigured
                  ? 'Gemini AI Connected'
                  : 'Manual Fallback Mode'
            }
            icon={Package}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Enquiries */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent Customer Enquiries"
            subtitle="Latest incoming questions across manual, WhatsApp paste, and web form"
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/enquiries')}>
                View all <ArrowRight className="h-4 w-4" />
              </Button>
            }
          />
          {recentEnquiries.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No enquiries yet"
              description="Log a walk-in or paste a WhatsApp message to see AI classification and grounded replies."
              actionLabel="Add first enquiry"
              onAction={() => navigate('/enquiries')}
            />
          ) : (
            <div className="divide-y divide-borderWarm">
              {recentEnquiries.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-ink">
                        {item.customerName || 'Walk-in / WhatsApp Customer'}
                      </span>
                      <Badge tone={item.priority === 'high' ? 'danger' : 'neutral'}>
                        {item.priority}
                      </Badge>
                      <Badge tone="gold">{item.language}</Badge>
                    </div>
                    <p className="text-xs text-ink-muted truncate mt-1">{item.message}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge tone={item.status === 'resolved' ? 'success' : 'info'}>
                      {item.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Low Stock + How AI Is Used Here */}
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Low Stock Alerts"
              subtitle="Products with 1–10 units remaining"
            />
            {lowStockProducts.length === 0 ? (
              <p className="text-xs text-ink-muted">No low-stock products right now.</p>
            ) : (
              <ul className="space-y-2.5">
                {lowStockProducts.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-ivory border border-borderWarm"
                  >
                    <span className="font-medium text-ink truncate pr-2">{p.name}</span>
                    <Badge tone="warning">{p.stockQuantity} left</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="bg-gradient-to-br from-white to-ivory">
            <div className="flex items-center gap-2 text-amethyst font-semibold text-sm mb-2">
              <Bot className="h-4 w-4" aria-hidden="true" />
              How AI is used here
            </div>
            <ul className="space-y-2 text-xs text-ink-muted leading-relaxed">
              <li className="flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-emeraldStatus shrink-0 mt-0.5" />
                <span>
                  <strong className="text-ink">Human-in-the-loop:</strong> AI drafts suggestions;
                  staff/owners always review and click WhatsApp manually.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-emeraldStatus shrink-0 mt-0.5" />
                <span>
                  <strong className="text-ink">Live DB Facts:</strong> Prices and stock are read
                  from SQL at reply time, never guessed by the model.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-emeraldStatus shrink-0 mt-0.5" />
                <span>
                  <strong className="text-ink">Safe Fallbacks:</strong> If Gemini is offline or
                  rate-limited, manual classification and replies stay available.
                </span>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
