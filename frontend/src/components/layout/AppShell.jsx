import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareHeart,
  MessagesSquare,
  Package,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Wifi,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { UI_LABELS } from '../../lib/i18n';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

export function AppShell() {
  const { user, business, role, health, uiLang, setUiLang, logout } = useAuth();
  const navigate = useNavigate();
  const labels = UI_LABELS[uiLang] || UI_LABELS.en;

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState({ products: [], enquiries: [] });
  const [notifOpen, setNotifOpen] = useState(false);
  const [alerts, setAlerts] = useState([]);

  const navItems = [
    { to: '/overview', label: labels.overview, icon: LayoutDashboard },
    { to: '/enquiries', label: labels.enquiries, icon: MessagesSquare },
    { to: '/ai-assistant', label: labels.aiAssistant, icon: Bot },
    { to: '/knowledge', label: labels.knowledge, icon: BookOpen },
    { to: '/products', label: labels.products, icon: Package },
    { to: '/feedback', label: labels.feedback, icon: MessageSquareHeart },
    { to: '/marketing', label: labels.marketing, icon: Megaphone },
    { to: '/analytics', label: labels.analytics, icon: BarChart3 },
    { to: '/test-evidence', label: labels.testEvidence, icon: FlaskConical },
    { to: '/settings', label: labels.settings, icon: Settings },
  ];

  // Keyboard shortcut Ctrl+K / Cmd+K for global search
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Load attention notifications (overdue or human review enquiries)
  useEffect(() => {
    let active = true;
    api
      .get('/enquiries?needsHumanReview=true&limit=5')
      .then((res) => {
        if (active) setAlerts(res.data.items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Global search handler
  useEffect(() => {
    if (!searchOpen || searchQuery.trim().length < 2) {
      setSearchResults({ products: [], enquiries: [] });
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const [prodRes, enqRes] = await Promise.all([
          api.get(`/products?search=${encodeURIComponent(searchQuery)}&limit=4`),
          api.get(`/enquiries?search=${encodeURIComponent(searchQuery)}&limit=4`),
        ]);
        setSearchResults({
          products: prodRes.data.items || [],
          enquiries: enqRes.data.items || [],
        });
      } catch {
        // Ignore transient search failures
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchOpen, searchQuery]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex h-full flex-col bg-gradient-to-b from-indigoNight to-indigoNight-deep text-white">
      <div className="flex items-center justify-between gap-2 px-4 py-5 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-champagne to-[#B78F36] text-indigoNight-deep flex items-center justify-center font-bold shrink-0 shadow-sm">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-semibold tracking-wide truncate">
                  BizAssist AI
                </span>
              </div>
              <p className="text-[11px] text-champagne-light/80 truncate">
                {business?.name || 'Local Business Suite'}
              </p>
            </div>
          )}
        </div>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {(!collapsed || isMobile) && business?.isSampleData && (
        <div className="mx-3 mt-3 px-3 py-1.5 rounded-lg bg-champagne/15 border border-champagne/30 text-[11px] text-champagne-light flex items-center justify-between">
          <span>SAMPLE DATA</span>
          <span className="opacity-75">Demo mode</span>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-champagne text-indigoNight-deep shadow-sm font-semibold'
                    : 'text-white/75 hover:text-white hover:bg-white/10'
                }`
              }
              title={collapsed && !isMobile ? item.label : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 text-xs text-white/70">
        <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-white/5">
          <ShieldCheck className="h-4 w-4 text-champagne shrink-0" aria-hidden="true" />
          {(!collapsed || isMobile) && (
            <span className="truncate">Human-reviewed AI • No auto-send</span>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-ivory text-ink">
      {/* Desktop fixed sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[74px]' : 'w-[252px]'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[260px] h-full shadow-2xl">
            <SidebarContent isMobile />
          </div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-ivory/90 backdrop-blur-md border-b border-borderWarm px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl border border-borderWarm bg-white text-ink hover:bg-ivory"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl border border-borderWarm bg-white text-xs sm:text-sm text-ink-muted hover:border-amethyst/40 w-44 sm:w-72 text-left transition-colors"
              aria-label="Open global search"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{labels.searchPlaceholder}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-borderWarm text-xs">
              <span className="font-medium text-ink truncate max-w-[140px]">
                {business?.name}
              </span>
              <Badge tone="gold">{role === 'owner' ? 'Owner' : 'Staff'}</Badge>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-borderWarm text-xs">
              <Wifi
                className={`h-3.5 w-3.5 ${
                  health.status === 'ok' ? 'text-emeraldStatus' : 'text-amberStatus'
                }`}
                aria-hidden="true"
              />
              <span>{health.aiConfigured ? labels.aiReady : labels.aiFallback}</span>
            </div>

            <button
              type="button"
              onClick={() => setUiLang(uiLang === 'en' ? 'ta' : 'en')}
              className="px-2.5 py-1.5 rounded-xl border border-borderWarm bg-white text-xs font-medium hover:bg-ivory"
              aria-label="Toggle UI language"
              title="Switch UI labels between English and Tamil"
            >
              {uiLang === 'en' ? 'EN / தமிழ்' : 'தமிழ் / EN'}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative p-2 rounded-xl border border-borderWarm bg-white text-ink hover:bg-ivory"
              >
                <Bell className="h-4 w-4" />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-rubyStatus text-white text-[10px] font-bold flex items-center justify-center">
                    {alerts.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white border border-borderWarm shadow-xl p-3 z-40">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-ink">Attention needed</span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-amethyst hover:underline"
                    >
                      Close
                    </button>
                  </div>
                  {alerts.length === 0 ? (
                    <p className="text-xs text-ink-muted py-2">No urgent reviews pending.</p>
                  ) : (
                    <ul className="space-y-2 max-h-60 overflow-y-auto">
                      {alerts.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate('/enquiries');
                            }}
                            className="w-full text-left p-2 rounded-xl hover:bg-ivory text-xs"
                          >
                            <p className="font-medium text-ink truncate">
                              {item.customerName || 'Customer'} • {item.priority}
                            </p>
                            <p className="text-ink-muted truncate">{item.message}</p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="hidden sm:block text-right">
              <p className="text-xs font-semibold text-ink leading-tight">{user?.name}</p>
              <p className="text-[11px] text-ink-muted leading-tight">{user?.email}</p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              aria-label={labels.logout}
              title={labels.logout}
              className="p-2 rounded-xl border border-borderWarm bg-white text-ink-muted hover:text-rubyStatus hover:border-rubyStatus/40"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Ctrl+K Global Search Modal */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Quick Search (Products & Enquiries)"
        maxWidth="max-w-xl"
      >
        <input
          type="search"
          autoFocus
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Type at least 2 characters (e.g., PVC pipe, Ramesh)..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-borderWarm bg-ivory text-sm focus:border-amethyst"
        />
        <div className="mt-4 space-y-4">
          {searchResults.products.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase text-ink-muted mb-2">Products</p>
              <div className="space-y-1.5">
                {searchResults.products.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate('/products');
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl border border-borderWarm hover:bg-ivory text-left text-sm"
                  >
                    <span className="font-medium text-ink">{p.name}</span>
                    <span className="text-xs text-ink-muted">
                      ₹{p.sellingPrice} • Stock: {p.stockQuantity}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {searchResults.enquiries.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase text-ink-muted mb-2">Enquiries</p>
              <div className="space-y-1.5">
                {searchResults.enquiries.map((eq) => (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate('/enquiries');
                    }}
                    className="w-full p-2.5 rounded-xl border border-borderWarm hover:bg-ivory text-left text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-ink">{eq.customerName || 'Walk-in / WhatsApp'}</span>
                      <Badge tone={eq.priority === 'high' ? 'danger' : 'neutral'}>{eq.status}</Badge>
                    </div>
                    <p className="text-xs text-ink-muted truncate mt-0.5">{eq.message}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {searchQuery.trim().length >= 2 &&
            searchResults.products.length === 0 &&
            searchResults.enquiries.length === 0 && (
              <p className="text-xs text-ink-muted text-center py-4">No matching products or enquiries found.</p>
            )}
        </div>
      </Modal>
    </div>
  );
}
