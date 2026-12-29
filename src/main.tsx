import { Component, ComponentChildren, options, render } from 'preact';
import { App } from './App';
import './styles/global.css';

interface ErrorBoundaryState {
  errorMessage: string | null;
}

class ErrorBoundary extends Component<{ children: ComponentChildren }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { errorMessage: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message = error instanceof Error ? error.message : String(error || 'Unexpected error');
    return { errorMessage: message };
  }

  componentDidCatch(error: unknown) {
    console.error('Top-level render error:', error);
  }

  render() {
    if (this.state.errorMessage) {
      return (
        <div
          style={{
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            boxSizing: 'border-box',
            backgroundColor: '#FFF8F2',
            color: '#5B2A4E',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          <div
            style={{
              maxWidth: '340px',
              width: '100%',
              backgroundColor: '#ffffff',
              border: '3px solid #5B2A4E',
              borderRadius: '18px',
              boxShadow: '0 4px 0 #5B2A4E',
              padding: '18px',
              textAlign: 'center',
            }}
          >
            <h1 style={{ fontSize: '18px', margin: '0 0 8px 0' }}>Oops, Lovey Game hit a snag</h1>
            <p
              style={{
                fontSize: '13px',
                lineHeight: 1.45,
                margin: '0 0 12px 0',
                wordBreak: 'break-word',
                color: '#8E5B7B',
              }}
            >
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                minHeight: '42px',
                padding: '8px 20px',
                borderRadius: '999px',
                border: '3px solid #5B2A4E',
                backgroundColor: '#FF6B9A',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '14px',
                cursor: 'pointer',
              }}
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Normalize React-style camelCase SVG attributes to standard hyphenated SVG DOM attributes
const SVG_CAMEL_ATTRS: Record<string, string> = {
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin',
  strokeDasharray: 'stroke-dasharray',
  strokeDashoffset: 'stroke-dashoffset',
  strokeMiterlimit: 'stroke-miterlimit',
  strokeOpacity: 'stroke-opacity',
  fillOpacity: 'fill-opacity',
  fillRule: 'fill-rule',
  clipRule: 'clip-rule',
  clipPath: 'clip-path',
  textAnchor: 'text-anchor',
  dominantBaseline: 'dominant-baseline',
  alignmentBaseline: 'alignment-baseline',
  pointerEvents: 'pointer-events',
  stopColor: 'stop-color',
  stopOpacity: 'stop-opacity',
  fontSize: 'font-size',
  fontWeight: 'font-weight',
  fontFamily: 'font-family',
  letterSpacing: 'letter-spacing',
};

const prevVNodeHook = options.vnode;
options.vnode = (vnode) => {
  if (typeof vnode.type === 'string' && vnode.props) {
    const props = vnode.props as Record<string, unknown>;
    for (const key in props) {
      const mapped = SVG_CAMEL_ATTRS[key];
      if (mapped && props[key] !== undefined) {
        props[mapped] = props[key];
        delete props[key];
      }
    }
  }
  if (prevVNodeHook) prevVNodeHook(vnode);
};

let lastViewportW = 0;
let stableViewportH = 0;

const syncViewportVars = () => {
  const w = window.innerWidth || document.documentElement.clientWidth || 360;
  const innerH = window.innerHeight || document.documentElement.clientHeight || 640;
  const vvH = window.visualViewport ? Math.round(window.visualViewport.height) : innerH;
  const rawH = Math.min(innerH, vvH);
  const activeTag = document.activeElement?.tagName;
  const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

  if (w !== lastViewportW) {
    lastViewportW = w;
    stableViewportH = rawH;
  } else if (!isTyping || rawH > stableViewportH) {
    stableViewportH = rawH;
  }

  const h = stableViewportH || rawH;
  const boardSize = Math.max(220, Math.min(w - 20, h - 180, 440));
  const docStyle = document.documentElement.style;
  docStyle.setProperty('--app-height', `${h}px`);
  docStyle.setProperty('--board-size', `${boardSize}px`);
};

syncViewportVars();
window.addEventListener('resize', syncViewportVars);
window.addEventListener('orientationchange', syncViewportVars);
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', syncViewportVars);
}

const root = document.getElementById('app');
if (root) {
  render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>,
    root
  );
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

