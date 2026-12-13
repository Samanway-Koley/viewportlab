import React, { useRef } from 'react';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';

/**
 * Pill-style segmented control with a sliding active indicator.
 * `options` = [{ id, label, icon?, title? }]
 */
export function Segmented({ options, value, onChange, ariaLabel, className = '' }) {
  const containerRef = useRef(null);
  const indicatorStyle = useSlidingIndicator(containerRef, value);

  return (
    <div
      ref={containerRef}
      className={`segmented has-indicator ${className}`}
      role="group"
      aria-label={ariaLabel}
    >
      <span className="slide-indicator" style={indicatorStyle} aria-hidden="true" />
      {options.map((option) => {
        const Icon = option.icon;
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            data-slide-active={active ? 'true' : 'false'}
            className={`segmented-item ${active ? 'active' : ''}`}
            aria-pressed={active}
            title={option.title}
            onClick={() => onChange(option.id)}
          >
            {Icon ? <Icon size={13} /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
