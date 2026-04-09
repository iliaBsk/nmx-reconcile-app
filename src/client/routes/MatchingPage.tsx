import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { api } from '@/client/api';
import type { MatchCandidate } from '@/shared/types';

export const MatchingPage = () => {
  const [searchParams] = useSearchParams();
  const [transactionId, setTransactionId] = useState(searchParams.get('transactionId') ?? '');
  const [candidates, setCandidates] = useState<MatchCandidate[]>([]);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [confirmingId, setConfirmingId] = useState('');

  const loadCandidates = async () => {
    setIsLoading(true);
    setError('');
    setStatus('');

    try {
      const response = await api.getMatchCandidates(transactionId);
      setCandidates(response.candidates);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load candidates');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (searchParams.get('transactionId')) {
      void loadCandidates();
    }
  }, []);

  const confirmMatch = async (invoiceId: string) => {
    setConfirmingId(invoiceId);
    setError('');

    try {
      const response = await api.confirmMatch(transactionId, invoiceId);
      setStatus(`Confirmed match: ${response.transaction.matched}`);
      setCandidates((current) =>
        current.map((candidate) =>
          candidate.invoice.id === invoiceId
            ? {
                ...candidate,
                invoice: {
                  ...candidate.invoice,
                  matched: response.invoice.matched,
                },
              }
            : candidate,
        ),
      );
    } catch (confirmError) {
      setError(confirmError instanceof Error ? confirmError.message : 'Unable to confirm match');
    } finally {
      setConfirmingId('');
    }
  };

  return (
    <section className="workspace">
      <header className="workspace-header">
        <div>
          <span className="eyebrow">Matching</span>
          <h2>Rank invoice candidates for one transaction and confirm the graph update.</h2>
        </div>
        <p>Top-three ranking is heuristic and inspectable. Each candidate exposes the reasons it ranked.</p>
      </header>

      <div className="toolbar matching-toolbar">
        <label>
          Transaction ID
          <input value={transactionId} onChange={(event) => setTransactionId(event.target.value)} />
        </label>
        <button type="button" onClick={() => void loadCandidates()} disabled={!transactionId || isLoading}>
          {isLoading ? 'Loading…' : 'Find candidates'}
        </button>
      </div>

      {error ? <p className="status error">{error}</p> : null}
      {status ? <p className="status">{status}</p> : null}

      <div className="candidate-list">
        {candidates.length === 0 ? <p className="empty">No candidates loaded.</p> : null}
        {candidates.map((candidate) => (
          <article key={candidate.invoice.id} className="candidate-card">
            <div className="candidate-topline">
              <strong>{candidate.invoice.invoice_id}</strong>
              <span>{candidate.score.toFixed(2)}</span>
            </div>
            <h3>{candidate.invoice.vendor_name}</h3>
            <p>{candidate.invoice.summary}</p>
            <dl className="candidate-meta">
              <div>
                <dt>Total</dt>
                <dd>{candidate.invoice.total.toFixed(2)} {candidate.invoice.currency}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{candidate.invoice.date}</dd>
              </div>
              <div className="detail-span">
                <dt>Explanation</dt>
                <dd>{candidate.explanation}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => void confirmMatch(candidate.invoice.id)}
              disabled={confirmingId === candidate.invoice.id}
            >
              {confirmingId === candidate.invoice.id ? 'Confirming…' : 'Confirm match'}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
};
