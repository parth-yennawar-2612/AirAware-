import type { ReactNode } from 'react';

interface GlassPanelProps {
  children: ReactNode;
  className?: string;
  elevated?: boolean;
}

export function GlassPanel({ children, className = '', elevated = false }: GlassPanelProps) {
  return (
    <div
      className={`${elevated ? 'glass-panel-elevated' : 'glass-panel'} rounded-3xl ${className}`}
    >
      {children}
    </div>
  );
}
