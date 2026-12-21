import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../lib/api';
import { Button } from '../components/ui/Button';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    businessName: '',
    businessCategory: 'Hardware & Plumbing',
    whatsappNumber: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (form.name.trim().length < 2) nextErrors.name = 'Enter your name (min 2 chars)';
    if (!form.email.includes('@')) nextErrors.email = 'Enter a valid email address';
    if (form.password.length < 8) nextErrors.password = 'Password must be at least 8 characters';
    if (form.businessName.trim().length < 2) nextErrors.businessName = 'Enter your business name';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register(form);
      toast.success('Business workspace created!');
      navigate('/overview');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-white border border-borderWarm rounded-[16px] shadow-card p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-champagne-light/60 text-champagne-deep text-xs font-semibold">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          BizAssist AI Setup
        </div>
        <h1 className="mt-3 font-display text-2xl font-bold text-ink">
          Create your business workspace
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Start with an Owner account and configure your shop profile anytime.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-semibold text-ink mb-1">
                Your full name
              </label>
              <input
                id="reg-name"
                type="text"
                value={form.name}
                onChange={handleChange('name')}
                placeholder="Karthik Sundaram"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
              {errors.name && <p className="mt-1 text-xs text-rubyStatus">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-ink mb-1">
                Work email
              </label>
              <input
                id="reg-email"
                type="email"
                value={form.email}
                onChange={handleChange('email')}
                placeholder="owner@shop.in"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
              {errors.email && <p className="mt-1 text-xs text-rubyStatus">{errors.email}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold text-ink mb-1">
              Password (min 8 chars)
            </label>
            <input
              id="reg-password"
              type="password"
              value={form.password}
              onChange={handleChange('password')}
              placeholder="At least 8 characters"
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
            />
            {errors.password && <p className="mt-1 text-xs text-rubyStatus">{errors.password}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-biz" className="block text-xs font-semibold text-ink mb-1">
                Business name
              </label>
              <input
                id="reg-biz"
                type="text"
                value={form.businessName}
                onChange={handleChange('businessName')}
                placeholder="Kaveri Hardware"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
              {errors.businessName && (
                <p className="mt-1 text-xs text-rubyStatus">{errors.businessName}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-cat" className="block text-xs font-semibold text-ink mb-1">
                Category
              </label>
              <input
                id="reg-cat"
                type="text"
                value={form.businessCategory}
                onChange={handleChange('businessCategory')}
                placeholder="Hardware / Boutique / Clinic"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-wa" className="block text-xs font-semibold text-ink mb-1">
              WhatsApp number (optional, with country code)
            </label>
            <input
              id="reg-wa"
              type="text"
              value={form.whatsappNumber}
              onChange={handleChange('whatsappNumber')}
              placeholder="Your business WhatsApp (optional, blank for demo)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
            />
          </div>

          <Button type="submit" className="w-full" size="lg" loading={submitting}>
            Create workspace
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-ink-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-amethyst hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
