import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, Clock, Inbox, ShieldAlert } from 'lucide-react';
import {
  Area,
  AreaChart,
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
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../lib/api';
import { Badge } from '../components/ui/Badge';
import { Card, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/Skeleton';
import { StatCard } from '../components/ui/StatCard';

const PALETTE = ['#5B45C8', '#D4AF5A', '#138A5B', '#C2334D', '#2F6FDE', '#8A6A12'];

export function AnalyticsPage() {
  const [range, setRange] = useState('all');
  const [overview, setOverview] = useState(null);
  const [enqStats, setEnqStats] = useState(null);
  const [fbStats, setFbStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, enq, fb] = await Promise.all([
        api.get(`/analytics/overview?range=${range}`),
        api.get(`/analytics/enquiries?range=${range}`),
        api.get('/analytics/feedback'),
      ]);
      setOverview(ov.data);
      setEnqStats(enq.data);
      setFbStats(fb.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const acceptanceData = overview
    ? [
        { name: 'Approved As-Is', value: overview.aiDraftAcceptance.approvedWithoutEdit, color: '#138A5B' },
        { name: 'Edited & Approved', value: overview.aiDraftAcceptance.approvedWithEdit, color: '#D4AF5A' },
        { name: 'Rejected', value: overview.aiDraftAcceptance.rejected, color: '#C2334D' },
        { name: 'Pending Draft', value: overview.aiDraftAcceptance.draft, color: '#2F6FDE' },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            SQL Analytics Dashboard
          </h1>
          <p className="text-sm text-ink-muted">
            100% live MySQL aggregates — zero hardcoded numbers.
          </p>
        </div>

        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          aria-label="Filter date range"
          className="px-3.5 py-2 rounded-xl border border-borderWarm bg-white text-sm font-medium"
        >
          <option value="all">All Time</option>
          <option value="7d">Last 7 Days</option>
          <option value="month">This Month</option>
          <option value="year">This Year</option>
        </select>
      </div>

      {loading || !overview ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title="Total Enquiries"
              value={overview.totalEnquiries}
              subtitle={`New: ${overview.statusCounts.new} • Resolved: ${overview.statusCounts.resolved}`}
              icon={Inbox}
            />
            <StatCard
              title="High Priority / Overdue"
              value={`${overview.highPriorityCount} / ${overview.overdueCount}`}
              subtitle={`${overview.needsHumanReviewCount} flagged for human review`}
              icon={ShieldAlert}
            />
            <StatCard
              title="Avg First Approval"
              value={
                overview.avgTimeToFirstApprovedReplyMinutes !== null
                  ? `${overview.avgTimeToFirstApprovedReplyMinutes}m`
                  : '—'
              }
              subtitle="Created → first approved reply"
              icon={Clock}
            />
            <StatCard
              title="AI Acceptance Rate"
              value={
                overview.aiDraftAcceptance.acceptanceRatePct !== null
                  ? `${overview.aiDraftAcceptance.acceptanceRatePct}%`
                  : '—'
              }
              subtitle={`${overview.aiDraftAcceptance.approvedWithoutEdit} unedited • ${overview.aiDraftAcceptance.approvedWithEdit} edited`}
              icon={CheckCircle2}
            />
          </div>

          {overview.totalEnquiries === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No data in selected date range"
              description="Try switching to All Time or add enquiries to populate live charts."
            />
          ) : (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <Card>
                  <CardHeader title="Enquiries by Category" subtitle="Grouped by SQL aggregate" />
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={enqStats?.byCategory || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E8E1D5" />
                        <XAxis
                          dataKey="category"
                          tick={{ fontSize: 10 }}
                          tickFormatter={(v) => String(v).replace('_enquiry', '')}
                        />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                          {(enqStats?.byCategory || []).map((_, idx) => (
                            <Cell key={idx} fill={PALETTE[idx % PALETTE.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card>
                  <CardHeader title="Enquiries Over Time" subtitle="Daily volume trend" />
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={enqStats?.overTime || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E8E1D5" />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="count"
                          stroke="#5B45C8"
                          fill="#EEEBFA"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <Card>
                  <CardHeader title="AI Reply Outcomes" />
                  {acceptanceData.length === 0 ? (
                    <p className="text-xs text-ink-muted py-8 text-center">No replies logged yet.</p>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={acceptanceData} dataKey="value" nameKey="name" outerRadius={72} label>
                            {acceptanceData.map((d, idx) => (
                              <Cell key={idx} fill={d.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </Card>

                <Card>
                  <CardHeader title="Languages" subtitle="English vs Tamil vs Tanglish" />
                  <div className="space-y-2.5 pt-2">
                    {(enqStats?.byLanguage || []).map((row) => (
                      <div key={row.language} className="flex items-center justify-between text-sm">
                        <span className="capitalize text-ink font-medium">{row.language}</span>
                        <Badge tone="gold">{row.count}</Badge>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card>
                  <CardHeader title="Sentiment Summary" subtitle="From analysed feedback" />
                  <div className="space-y-2.5 pt-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span>Positive</span>
                      <Badge tone="success">{fbStats?.sentimentCounts?.positive ?? 0}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Neutral</span>
                      <Badge tone="gold">{fbStats?.sentimentCounts?.neutral ?? 0}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Negative</span>
                      <Badge tone="danger">{fbStats?.sentimentCounts?.negative ?? 0}</Badge>
                    </div>
                  </div>
                </Card>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
