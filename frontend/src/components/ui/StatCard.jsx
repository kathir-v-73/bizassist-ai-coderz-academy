import React from 'react';

export function StatCard({ title, value, subtitle, icon: Icon, trend }) {
  return (
    <div className="rounded-[16px] bg-gradient-to-br from-indigoNight-kpiStart to-indigoNight-kpiEnd p-5 text-white shadow-card hover:shadow-cardHover transition-all duration-200 border border-white/10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-champagne-light/80 font-medium">
            {title}
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-white/75">{subtitle}</p>}
        </div>
        {Icon && (
          <div className="h-10 w-10 rounded-xl bg-champagne/20 border border-champagne/40 flex items-center justify-center text-champagne-light shrink-0">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>
      {trend && (
        <div className="mt-3 pt-2.5 border-t border-white/10 text-xs text-champagne-light">
          {trend}
        </div>
      )}
    </div>
  );
}
