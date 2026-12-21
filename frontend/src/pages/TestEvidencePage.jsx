import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FlaskConical, Play, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../lib/api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/Skeleton';
import { StatCard } from '../components/ui/StatCard';
import { Table } from '../components/ui/Table';

export function TestEvidencePage() {
  const [data, setData] = useState({ latest: null, history: [], datasetSize: 35 });
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [filterMode, setFilterMode] = useState('all');

  const loadResults = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/evaluation/results');
      setData(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const handleRun = async (limit) => {
    setRunning(true);
    toast(`Running live Gemini evaluation (${limit} cases)... this may take ~30–90 seconds.`);
    try {
      await api.post('/evaluation/run', { limit });
      toast.success('Evaluation completed and saved to MySQL!');
      loadResults();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  const latest = data.latest;
  const results = latest?.results || [];
  const filteredResults =
    filterMode === 'failed'
      ? results.filter((r) => !r.passed)
      : filterMode === 'passed'
        ? results.filter((r) => r.passed)
        : results;

  const langStats = ['english', 'tanglish', 'tamil'].map((lang) => {
    const subset = results.filter((r) => r.expectedLanguage === lang);
    const catOk = subset.filter((r) => r.categoryMatch).length;
    const langOk = subset.filter((r) => r.languageMatch).length;
    return { lang, count: subset.length, catOk, langOk };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Test & Evidence Lab
          </h1>
          <p className="text-sm text-ink-muted">
            Honest live evaluation against our {data.datasetSize}-case labelled English/Tamil/Tanglish
            test set.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => handleRun(10)} loading={running}>
            <Play className="h-4 w-4" />
            Run Quick (10 cases)
          </Button>
          <Button onClick={() => handleRun(35)} loading={running}>
            <FlaskConical className="h-4 w-4" />
            Run Full (35 cases)
          </Button>
        </div>
      </div>

      <Card className="bg-amber-50/70 border-amber-200">
        <div className="flex items-start gap-2.5 text-xs text-amberStatus">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p>
            <strong>Honesty Notice:</strong> These numbers come from a small internal fictional
            sample set ({data.datasetSize} cases), NOT proof of general production accuracy. Genuine
            failures and limitations are intentionally displayed below.
          </p>
        </div>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : !latest ? (
        <EmptyState
          icon={FlaskConical}
          title="No evaluation run recorded yet"
          description="Click Run Quick (10) or Run Full (35) to call the live Gemini classifier and record real accuracy metrics."
          actionLabel="Run Quick Evaluation"
          onAction={() => handleRun(10)}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Sample Size" value={latest.sampleSize} subtitle={`Model: ${latest.modelUsed}`} icon={FlaskConical} />
            <StatCard title="Category Accuracy" value={`${latest.categoryAccuracy}%`} subtitle="Exact category match" icon={CheckCircle2} />
            <StatCard title="Language Accuracy" value={`${latest.languageAccuracy}%`} subtitle="English / Tamil / Tanglish" icon={CheckCircle2} />
            <StatCard title="Priority Accuracy" value={`${latest.priorityAccuracy}%`} subtitle="Low / Medium / High" icon={CheckCircle2} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <CardHeader title="Accuracy by Language" subtitle="Live breakdown from latest run" />
              <div className="space-y-2.5">
                {langStats.map((ls) => (
                  <div
                    key={ls.lang}
                    className="flex items-center justify-between text-xs p-3 rounded-xl bg-ivory border border-borderWarm"
                  >
                    <span className="capitalize font-semibold text-ink">{ls.lang} ({ls.count} cases)</span>
                    <span className="text-ink-muted">
                      Category: <strong className="text-ink">{ls.count ? Math.round((ls.catOk / ls.count) * 100) : 0}%</strong> • Language: <strong className="text-ink">{ls.count ? Math.round((ls.langOk / ls.count) * 100) : 0}%</strong>
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader title="Known Limitations" />
              <ul className="list-disc list-inside text-xs text-ink-muted space-y-1.5 leading-relaxed">
                <li>Small fictional sample ({latest.sampleSize} items) cannot guarantee real-world edge-case performance.</li>
                <li>Ambiguous Tanglish phrases combining price & availability (e.g. &ldquo;stock irukka? rate enna?&rdquo;) can flip between <code>price_enquiry</code> and <code>availability_enquiry</code>.</li>
                <li>MySQL 8.0 stores 768-dim JSON vectors; cosine search runs in TypeScript over tenant-scoped SQL rows rather than native pgvector HNSW.</li>
                <li>Gemini free-tier RPM/RPD limits can throttle rapid bulk runs (handled gracefully via fallback).</li>
              </ul>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Detailed Test Case Log"
              subtitle={`Showing ${filteredResults.length} of ${results.length} cases`}
              action={
                <div className="flex gap-1.5">
                  <Button size="sm" variant={filterMode === 'all' ? 'primary' : 'secondary'} onClick={() => setFilterMode('all')}>All</Button>
                  <Button size="sm" variant={filterMode === 'passed' ? 'primary' : 'secondary'} onClick={() => setFilterMode('passed')}>Passed</Button>
                  <Button size="sm" variant={filterMode === 'failed' ? 'primary' : 'secondary'} onClick={() => setFilterMode('failed')}>Mismatches</Button>
                </div>
              }
            />
            <Table>
              <thead className="bg-ivory border-b border-borderWarm text-xs uppercase text-ink-muted">
                <tr>
                  <th className="py-2.5 px-3">ID</th>
                  <th className="py-2.5 px-3">Input</th>
                  <th className="py-2.5 px-3">Expected</th>
                  <th className="py-2.5 px-3">Actual</th>
                  <th className="py-2.5 px-3">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderWarm text-xs">
                {filteredResults.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-3 font-semibold">{r.id}</td>
                    <td className="py-2.5 px-3 max-w-xs">{r.message}</td>
                    <td className="py-2.5 px-3 text-ink-muted">
                      {r.expectedCategory} / {r.expectedLanguage} / {r.expectedPriority}
                    </td>
                    <td className="py-2.5 px-3">
                      {r.actualCategory} / {r.actualLanguage} / {r.actualPriority}
                    </td>
                    <td className="py-2.5 px-3">
                      {r.passed ? (
                        <Badge tone="success"><CheckCircle2 className="h-3 w-3" /> Pass</Badge>
                      ) : (
                        <Badge tone="danger"><XCircle className="h-3 w-3" /> Miss</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </>
      )}
    </div>
  );
}
