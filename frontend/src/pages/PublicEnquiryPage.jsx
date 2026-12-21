import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, MapPin, Clock, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../lib/api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export function PublicEnquiryPage() {
  const { slug } = useParams();
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [form, setForm] = useState({
    customerName: '',
    customerContact: '',
    message: '',
    website: '', // honeypot spam field
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get(`/public/${encodeURIComponent(slug || '')}`)
      .then((res) => {
        if (active) setBusiness(res.data.business);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post(`/public/${encodeURIComponent(slug || '')}/enquiries`, form);
      setSubmittedMsg(res.data.message || 'Thank you! Your enquiry has been received.');
      toast.success('Enquiry submitted!');
      setForm({ customerName: '', customerContact: '', message: '', website: '' });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center p-6 text-sm text-ink-muted">
        Loading business enquiry form...
      </div>
    );
  }

  if (notFound || !business) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center p-6">
        <div className="max-w-md bg-white border border-borderWarm rounded-2xl p-8 text-center shadow-card">
          <h1 className="font-display text-2xl font-bold text-ink">Page not found</h1>
          <p className="text-sm text-ink-muted mt-2">
            This business enquiry link is invalid or no longer active.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory py-10 px-4">
      <div className="max-w-xl mx-auto space-y-6">
        <div className="rounded-2xl bg-gradient-to-br from-indigoNight to-indigoNight-kpiEnd text-white p-6 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-champagne-light font-medium">
              <Sparkles className="h-3.5 w-3.5" />
              Customer Enquiry Form
            </span>
            {business.isSampleData && <Badge tone="gold">SAMPLE DATA</Badge>}
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold">{business.name}</h1>
          <p className="text-sm text-white/80 mt-1">{business.category}</p>
          {business.address && (
            <p className="mt-3 text-xs text-white/75 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {business.address}
            </p>
          )}
          {business.openingHours && (
            <p className="mt-1 text-xs text-white/75 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              {business.openingHours}
            </p>
          )}
        </div>

        <div className="bg-white border border-borderWarm rounded-2xl p-6 shadow-card">
          {submittedMsg ? (
            <div className="text-center py-6 space-y-3">
              <CheckCircle2 className="h-10 w-10 text-emeraldStatus mx-auto" />
              <h2 className="font-semibold text-ink text-lg">Enquiry Received!</h2>
              <p className="text-sm text-ink-muted">{submittedMsg}</p>
              <Button variant="secondary" onClick={() => setSubmittedMsg('')}>
                Send another enquiry
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Your Name *</label>
                <input
                  type="text"
                  required
                  value={form.customerName}
                  onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
                  placeholder="Enter your name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Phone / WhatsApp Number *
                </label>
                <input
                  type="text"
                  required
                  value={form.customerContact}
                  onChange={(e) => setForm((f) => ({ ...f, customerContact: e.target.value }))}
                  placeholder="Your email or contact reference"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Your Question (English, Tamil, or Tanglish) *
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  value={form.message}
                  onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                  placeholder="Ask about product availability, price, or delivery..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
                />
              </div>

              {/* Hidden honeypot field to block automated spam bots */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website">Website</label>
                <input
                  id="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                />
              </div>

              <Button type="submit" className="w-full" size="lg" loading={submitting}>
                Send Enquiry
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
