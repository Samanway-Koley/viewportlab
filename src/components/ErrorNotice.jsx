import React from 'react';
import { AlertCircle, AlertTriangle, Info, CheckCircle2, X } from '../icons';

export function ErrorNotice({ variant = 'info', title, children, onDismiss, actions }) {
  const Icon =
    variant === 'error'
      ? AlertCircle
      : variant === 'warning'
        ? AlertTriangle
        : variant === 'success'
          ? CheckCircle2
          : Info;

  return (
    <div
      className={`notice notice-${variant}`}
      role={variant === 'error' ? 'alert' : 'status'}
      style={{ justifyContent: 'space-between' }}
    >
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flex: 1, minWidth: 0 }}>
        <Icon
          size={17}
          style={{
            marginTop: 2,
            flexShrink: 0,
            color:
              variant === 'error'
                ? 'var(--status-error)'
                : variant === 'warning'
                  ? 'var(--status-warning)'
                  : variant === 'success'
                    ? 'var(--status-success)'
                    : 'var(--status-info)'
          }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          {title && <div style={{ fontWeight: 600, marginBottom: 3 }}>{title}</div>}
          <div style={{ color: 'var(--text-secondary)', lineHeight: 1.48 }}>{children}</div>
          {actions && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>{actions}</div>}
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={onDismiss}
          aria-label="Dismiss message"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
