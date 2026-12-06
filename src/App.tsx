import { ErrorBoundary } from './app/ErrorBoundary.jsx';
import { App as ViewportLabApp } from './app/App.jsx';

export function App() {
  return (
    <ErrorBoundary>
      <ViewportLabApp />
    </ErrorBoundary>
  );
}

export default App;
