import { NavLink, Navigate, Route, Routes } from 'react-router-dom';

import { MatchingPage } from '@/client/routes/MatchingPage';
import { StatementReviewPage } from '@/client/routes/StatementReviewPage';

export const App = () => {
  return (
    <div className="shell">
      <aside className="shell-nav">
        <div className="shell-brand">
          <span className="shell-brand-kicker">Numix</span>
          <h1>Maintenance Console</h1>
          <p>Graph repair, statement review, and invoice matching in one operator workspace.</p>
        </div>

        <nav className="shell-links" aria-label="Primary">
          <NavLink to="/statement-review">Statement Review</NavLink>
          <NavLink to="/matching">Matching</NavLink>
        </nav>
      </aside>

      <main className="shell-main">
        <Routes>
          <Route path="/" element={<Navigate to="/statement-review" replace />} />
          <Route path="/statement-review" element={<StatementReviewPage />} />
          <Route path="/matching" element={<MatchingPage />} />
        </Routes>
      </main>
    </div>
  );
};
