import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  showTrafficLights?: boolean;
  windowTitle?: string;
  headerRight?: React.ReactNode;
  onClick?: () => void;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  interactive = false,
  showTrafficLights = false,
  windowTitle,
  headerRight,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`${interactive ? 'glass-card-interactive cursor-pointer' : 'glass-card'} ${className}`}
    >
      {(showTrafficLights || windowTitle || headerRight) && (
        <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            {showTrafficLights && (
              <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                <span className="h-3 w-3 rounded-full bg-[#ff5f56] ring-1 ring-black/10" />
                <span className="h-3 w-3 rounded-full bg-[#ffbd2e] ring-1 ring-black/10" />
                <span className="h-3 w-3 rounded-full bg-[#27c93f] ring-1 ring-black/10" />
              </div>
            )}
            {windowTitle && (
              <h3 className="truncate text-sm font-semibold text-[#1d1d1f]">{windowTitle}</h3>
            )}
          </div>
          {headerRight && <div className="flex items-center gap-2 shrink-0">{headerRight}</div>}
        </div>
      )}
      {children}
    </div>
  );
};
