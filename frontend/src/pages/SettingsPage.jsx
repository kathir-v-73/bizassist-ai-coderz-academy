import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Plus, Trash2, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { api, getApiErrorMessage } from '../lib/api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { ConfirmModal, Modal } from '../components/ui/Modal';

export function SettingsPage() {
  const { role, business, setBusiness } = useAuth();
  const isOwner = role === 'owner';

  const [form, setForm] = useState({
    name: '',
    slug: '',
    category: '',
    description: '',
    address: '',
    phone: '',
    email: '',
    openingHours: '',
    deliveryPolicy: '',
    returnPolicy: '',
    paymentMethods: 'Cash, UPI',
    supportedLanguages: 'English, Tamil, Tanglish',
    preferredReplyTone: 'polite, concise, helpful',
    whatsappNumber: '',
    overdueHours: 4,
  });
  const [saving, setSaving] = useState(false);

  const [members, setMembers] = useState([]);
  const [memberModal, setMemberModal] = useState(false);
  const [memberForm, setMemberForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'staff',
  });
  const [addingMember, setAddingMember] = useState(false);
  const [deleteMember, setDeleteMember] = useState(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await api.post('/dev/reset-demo');
      toast.success('Demo sample data reset! Please sign in again.');
      setResetOpen(false);
      window.location.href = '/login';
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setResetting(false);
    }
  };

  const loadSettings = useCallback(async () => {
    try {
      const res = await api.get('/business');
      const b = res.data.business;
      if (b) {
        setForm({
          name: b.name || '',
          slug: b.slug || '',
          category: b.category || '',
          description: b.description || '',
          address: b.address || '',
          phone: b.phone || '',
          email: b.email || '',
          openingHours: b.openingHours || '',
          deliveryPolicy: b.deliveryPolicy || '',
          returnPolicy: b.returnPolicy || '',
          paymentMethods: (b.paymentMethods || []).join(', '),
          supportedLanguages: (b.supportedLanguages || []).join(', '),
          preferredReplyTone: b.preferredReplyTone || 'polite, concise, helpful',
          whatsappNumber: b.whatsappNumber || '',
          overdueHours: b.overdueHours || 4,
        });
      }
      if (isOwner) {
        const memRes = await api.get('/business/members');
        setMembers(memRes.data.members || []);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }, [isOwner]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!isOwner) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        paymentMethods: form.paymentMethods
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        supportedLanguages: form.supportedLanguages
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        overdueHours: Number(form.overdueHours || 4),
      };
      const res = await api.put('/business', payload);
      setBusiness(res.data.business);
      toast.success('Business profile saved');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setAddingMember(true);
    try {
      await api.post('/business/members', memberForm);
      toast.success('Staff member added');
      setMemberModal(false);
      setMemberForm({ name: '', email: '', password: '', role: 'staff' });
      loadSettings();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!deleteMember) return;
    try {
      await api.delete(`/business/members/${deleteMember.id}`);
      toast.success('Member removed');
      setDeleteMember(null);
      loadSettings();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Business Settings
          </h1>
          <p className="text-sm text-ink-muted">
            Verified shop policies and contact details used by AI replies and your public form.
          </p>
        </div>
        {business?.slug && (
          <a
            href={`/b/${business.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-borderWarm bg-white text-xs font-semibold text-amethyst hover:bg-ivory"
          >
            <ExternalLink className="h-4 w-4" />
            Public Enquiry Page (/b/{business.slug})
          </a>
        )}
      </div>

      {!isOwner && (
        <Card className="bg-amber-50 border-amber-200">
          <p className="text-xs text-amberStatus font-medium">
            You are signed in as Staff. Only the Business Owner can edit business policies or
            manage team members.
          </p>
        </Card>
      )}

      <Card>
        <CardHeader title="Shop Profile & Policies" subtitle="Injected as verified business facts" />
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Business Name</label>
              <input
                type="text"
                disabled={!isOwner}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm disabled:opacity-70"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Public Slug</label>
              <input
                type="text"
                disabled={!isOwner}
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm disabled:opacity-70"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Category</label>
              <input
                type="text"
                disabled={!isOwner}
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm disabled:opacity-70"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Phone</label>
              <input
                type="text"
                disabled={!isOwner}
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm disabled:opacity-70"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">WhatsApp Number</label>
              <input
                type="text"
                disabled={!isOwner}
                value={form.whatsappNumber}
                onChange={(e) => setForm((f) => ({ ...f, whatsappNumber: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm disabled:opacity-70"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                High-priority Overdue SLA (hours)
              </label>
              <input
                type="number"
                disabled={!isOwner}
                value={form.overdueHours}
                onChange={(e) => setForm((f) => ({ ...f, overdueHours: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm disabled:opacity-70"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Address & Hours</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                disabled={!isOwner}
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                placeholder="Shop address"
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm disabled:opacity-70"
              />
              <input
                type="text"
                disabled={!isOwner}
                value={form.openingHours}
                onChange={(e) => setForm((f) => ({ ...f, openingHours: e.target.value }))}
                placeholder="Mon–Sat 9:00 AM – 8:30 PM"
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm disabled:opacity-70"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Delivery Policy</label>
              <textarea
                rows={3}
                disabled={!isOwner}
                value={form.deliveryPolicy}
                onChange={(e) => setForm((f) => ({ ...f, deliveryPolicy: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm disabled:opacity-70"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Return Policy</label>
              <textarea
                rows={3}
                disabled={!isOwner}
                value={form.returnPolicy}
                onChange={(e) => setForm((f) => ({ ...f, returnPolicy: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm disabled:opacity-70"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Payment Methods (comma separated)
              </label>
              <input
                type="text"
                disabled={!isOwner}
                value={form.paymentMethods}
                onChange={(e) => setForm((f) => ({ ...f, paymentMethods: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm disabled:opacity-70"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Supported Languages
              </label>
              <input
                type="text"
                disabled={!isOwner}
                value={form.supportedLanguages}
                onChange={(e) => setForm((f) => ({ ...f, supportedLanguages: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm disabled:opacity-70"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Preferred Reply Tone
              </label>
              <input
                type="text"
                disabled={!isOwner}
                value={form.preferredReplyTone}
                onChange={(e) => setForm((f) => ({ ...f, preferredReplyTone: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm disabled:opacity-70"
              />
            </div>
          </div>

          {isOwner && (
            <div className="flex justify-end">
              <Button type="submit" loading={saving}>
                Save Business Profile
              </Button>
            </div>
          )}
        </form>
      </Card>

      {isOwner && (
        <Card>
          <CardHeader
            title="Team Members"
            subtitle="Staff can view products and approve customer replies, without deleting data or editing settings"
            action={
              <Button size="sm" onClick={() => setMemberModal(true)}>
                <Plus className="h-4 w-4" />
                Add Staff
              </Button>
            }
          />
          <div className="divide-y divide-borderWarm">
            {members.map((m) => (
              <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-amethyst-soft text-amethyst flex items-center justify-center">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">{m.name}</p>
                    <p className="text-xs text-ink-muted">{m.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={m.role === 'owner' ? 'gold' : 'neutral'}>{m.role}</Badge>
                  <button
                    type="button"
                    onClick={() => setDeleteMember(m)}
                    aria-label={`Remove ${m.name}`}
                    className="p-1.5 rounded-lg text-ink-muted hover:text-rubyStatus hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal open={memberModal} onClose={() => setMemberModal(false)} title="Add Team Member">
        <form onSubmit={handleAddMember} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Full Name</label>
            <input
              type="text"
              required
              value={memberForm.name}
              onChange={(e) => setMemberForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Email</label>
            <input
              type="email"
              required
              value={memberForm.email}
              onChange={(e) => setMemberForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Initial Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={memberForm.password}
              onChange={(e) => setMemberForm((f) => ({ ...f, password: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Role</label>
            <select
              value={memberForm.role}
              onChange={(e) => setMemberForm((f) => ({ ...f, role: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
            >
              <option value="staff">staff</option>
              <option value="owner">owner</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setMemberModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={addingMember}>
              Add Member
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteMember)}
        onClose={() => setDeleteMember(null)}
        onConfirm={handleRemoveMember}
        title="Remove Team Member"
        message={`Remove ${deleteMember?.name} from this business workspace?`}
        confirmLabel="Remove"
      />

      {isOwner && business?.isSampleData && (
        <Card className="border-amber-200 bg-amber-50/40">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">Developer Demo Reset</h3>
              <p className="text-xs text-ink-muted">
                Recreates the fictional Kaveri Hardware sample data (disabled in production).
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setResetOpen(true)}>
              Reset Sample Data
            </Button>
          </div>
        </Card>
      )}

      <ConfirmModal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleResetDemo}
        title="Reset Sample Data"
        message="This will wipe and re-seed the demo business (kaveri-hardware) with fresh SAMPLE DATA."
        confirmLabel="Reset Now"
        loading={resetting}
      />
    </div>
  );
}
