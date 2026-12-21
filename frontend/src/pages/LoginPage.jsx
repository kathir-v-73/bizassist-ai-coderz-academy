import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../lib/api';
import { Button } from '../components/ui/Button';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!email.trim()) nextErrors.email = 'Email is required';
    if (!password) nextErrors.password = 'Password is required';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      toast.success('Welcome back!');
      navigate('/overview');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Invalid credentials'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (roleType) => {
    if (roleType === 'owner') {
      setEmail('owner@kaverihardware.example');
      setPassword('DemoOwner123!');
    } else {
      setEmail('staff@kaverihardware.example');
      setPassword('DemoStaff123!');
    }
  };

  return (
    <div className="min-h-screen bg-ivory flex flex-col lg:flex-row">
      <div className="lg:w-5/12 bg-gradient-to-br from-indigoNight to-indigoNight-deep text-white p-8 sm:p-12 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-champagne/15 border border-champagne/30 text-champagne-light text-xs font-medium">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            BizAssist AI • Local Business Suite
          </div>
          <h1 className="mt-6 font-display text-3xl sm:text-4xl font-bold leading-tight">
            Fast, grounded replies in English, Tamil & Tanglish.
          </h1>
          <p className="mt-4 text-sm text-white/75 leading-relaxed max-w-md">
            Classify incoming customer enquiries, pull live stock and prices from your catalog,
            retrieve verified shop policies, and review every reply before opening WhatsApp.
          </p>
        </div>

        <div className="mt-8 rounded-2xl bg-white/5 border border-white/10 p-4 text-xs text-white/80 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-champagne-light">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Responsible AI Guarantee
          </div>
          <p>
            No message is ever auto-sent. Every price, stock count, and policy answer comes
            strictly from your verified business database.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white border border-borderWarm rounded-[16px] shadow-card p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold text-ink">Sign in to your workspace</h2>
          <p className="text-sm text-ink-muted mt-1">
            Manage enquiries, inventory, and AI-assisted customer replies.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-ink mb-1">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@yourbusiness.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
              {errors.email && <p className="mt-1 text-xs text-rubyStatus">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-ink mb-1">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
              />
              {errors.password && <p className="mt-1 text-xs text-rubyStatus">{errors.password}</p>}
            </div>

            <Button type="submit" className="w-full" size="lg" loading={submitting}>
              Sign in
            </Button>
          </form>

          <div className="mt-5 pt-5 border-t border-borderWarm">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-champagne-deep mb-2">
              Sample Data Demo Logins (after seeding)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" size="sm" onClick={() => fillDemo('owner')}>
                Fill Demo Owner
              </Button>
              <Button variant="secondary" size="sm" onClick={() => fillDemo('staff')}>
                Fill Demo Staff
              </Button>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-ink-muted">
            New business?{' '}
            <Link to="/register" className="font-semibold text-amethyst hover:underline">
              Create your business workspace
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
