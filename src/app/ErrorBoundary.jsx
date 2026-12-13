import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected UI error occurred.'
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            background: '#090d16',
            color: '#f1f5f9',
            fontFamily: 'system-ui, sans-serif'
          }}
        >
          <div
            style={{
              maxWidth: 480,
              padding: 24,
              borderRadius: 12,
              background: '#0f1624',
              border: '1px solid #293a57'
            }}
          >
            <h1 style={{ margin: '0 0 8px', fontSize: 18 }}>Unexpected Workspace Error</h1>
            <p style={{ margin: '0 0 16px', color: '#94a3b8', fontSize: 13.5, lineHeight: 1.5 }}>
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.hash = '#workspace';
                window.location.reload();
              }}
              style={{
                padding: '8px 14px',
                borderRadius: 6,
                border: 0,
                background: '#38bdf8',
                color: '#090d16',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Reload Viewport Lab
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
