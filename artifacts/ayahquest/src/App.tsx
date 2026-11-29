import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/components/error-boundary';
import AppLayout from '@/components/AppLayout';
import Dashboard from '@/pages/Dashboard';
import Listen from '@/pages/Listen';
import Memorize from '@/pages/Memorize';
import Progress from '@/pages/Progress';
import Settings from '@/pages/Settings';
import NotFound from '@/pages/NotFound';

function App() {
  return <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
    <ErrorBoundary>
      <Routes>
        <Route element={<AppLayout/>}>
          <Route path="/" element={<Dashboard/>}/>
          <Route path="/listen" element={<Listen/>}/>
          <Route path="/memorize" element={<Memorize/>}/>
          <Route path="/progress" element={<Progress/>}/>
          <Route path="/settings" element={<Settings/>}/>
        </Route>
        <Route path="*" element={<NotFound/>}/>
      </Routes>
    </ErrorBoundary>
  </BrowserRouter>;
}

export default App;
