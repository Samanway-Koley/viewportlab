import React from 'react';

export function EmptyState({ icon: Icon, title, description, actions }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '44px 20px',
        background: 'var(--bg-surface)',
        border: '1px dashed var(--border-default)',
        borderRadius: 'var(--radius-lg)',
        gap: 10
      }}
    >
      {Icon && (
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: 'var(--accent-primary-soft)',
            color: 'var(--accent-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Icon size={22} />
        </div>
      )}
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{title}</h2>
      <p
        style={{
          margin: 0,
          maxWidth: 490,
          color: 'var(--text-secondary)',
          fontSize: 13,
          lineHeight: 1.55
        }}
      >
        {description}
      </p>
      {actions && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6, justifyContent: 'center' }}>
          {actions}
        </div>
      )}
    </div>
  );
}
