import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { Inbox } from 'lucide-react';
import { AppShell } from './components/AppShell';
import { EmptyState, PageHeader } from './components/ui';
import { AppProvider } from './context/AppContext';
import { AIWriterPage } from './pages/AIWriter';
import { Analytics } from './pages/Analytics';
import { CalendarPage } from './pages/Calendar';
import { CampaignEditorPage } from './pages/CampaignEditor';
import { Contacts } from './pages/Contacts';
import { Dashboard } from './pages/Dashboard';
import { PrintSummary } from './pages/PrintSummary';
import { Settings } from './pages/Settings';
import { Templates } from './pages/Templates';

function NotFound() {
  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Page not found"
        title="We couldn't find that page."
        subtitle="The link may be out of date, or the page may have moved."
      />
      <div className="card card-pad">
        <EmptyState
          icon={Inbox}
          title="Lost your place?"
          description="Use the navigation to return to your campaigns, calendar, or audience."
          action={
            <Link to="/" className="btn btn-primary">
              Back to dashboard
            </Link>
          }
        />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Routes>
          <Route path="/campaigns/:id/print" element={<PrintSummary />} />
          <Route element={<AppShell />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/campaigns/new" element={<CampaignEditorPage />} />
            <Route path="/campaigns/:id/edit" element={<CampaignEditorPage />} />
            <Route path="/writer" element={<AIWriterPage />} />
            <Route path="/templates" element={<Templates />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/contacts" element={<Contacts />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AppProvider>
    </BrowserRouter>
  );
}
