import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { api } from '@/client/api';
import type { PdfInfo, StatementMetadata, Transaction } from '@/shared/types';

const emptyDraft = {
  date: '',
  description: '',
  category: '',
  deposit: 0,
  withdrawal: 0,
  bank_name: '',
  account_number: '',
  misc: '',
  name: '',
  answer: '',
  question: '',
  r_d_reasoning: '',
  r_d_confidence: 0,
  r_d_eligible: false,
  user_defined_r_d: '',
};

const toDraft = (transaction: Transaction) => ({
  date: transaction.date,
  description: transaction.description,
  category: transaction.category,
  deposit: transaction.deposit,
  withdrawal: transaction.withdrawal,
  bank_name: transaction.bank_name,
  account_number: transaction.account_number,
  misc: transaction.misc,
  name: transaction.name,
  answer: transaction.answer,
  question: transaction.question,
  r_d_reasoning: transaction.r_d_reasoning,
  r_d_confidence: transaction.r_d_confidence,
  r_d_eligible: transaction.r_d_eligible,
  user_defined_r_d: transaction.user_defined_r_d ?? '',
});

export const StatementReviewPage = () => {
  const [orgId, setOrgId] = useState('');
  const [fileName, setFileName] = useState('');
  const [statement, setStatement] = useState<StatementMetadata | null>(null);
  const [pdf, setPdf] = useState<PdfInfo | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [status, setStatus] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const selected = useMemo(
    () => transactions.find((transaction) => transaction.id === selectedId) ?? null,
    [selectedId, transactions],
  );

  useEffect(() => {
    if (selected) {
      setDraft(toDraft(selected));
      setSaveError('');
    }
  }, [selected]);

  const loadStatement = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);
    setLoadError('');
    setStatus('');

    try {
      const response = await api.getStatementReview(orgId, fileName);
      setStatement(response.statement);
      setPdf(response.pdf);
      setTransactions(response.transactions);
      setSelectedId(response.transactions[0]?.id ?? null);
      setStatus(`${response.transactions.length} transactions loaded`);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to load statement');
    } finally {
      setIsLoading(false);
    }
  };

  const onDraftChange = (field: string, value: string | number | boolean) => {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const saveTransaction = async () => {
    if (!selected) {
      return;
    }

    setIsSaving(true);
    setSaveError('');
    setStatus('');

    try {
      const updated = await api.updateTransaction(selected.id, draft);
      setTransactions((current) =>
        current.map((transaction) => (transaction.id === updated.id ? updated : transaction)),
      );
      setStatus(`Transaction ${updated.id} saved`);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Unable to save transaction');
    } finally {
      setIsSaving(false);
    }
  };

  const addTransaction = async () => {
    setIsCreating(true);
    setSaveError('');

    try {
      const created = await api.createTransaction({
        organization_id: orgId,
        file_name: fileName,
        date: draft.date || new Date().toISOString().slice(0, 10),
        description: draft.description || 'New transaction',
        category: draft.category || 'Miscellaneous',
        deposit: Number(draft.deposit),
        withdrawal: Number(draft.withdrawal),
        bank_name: draft.bank_name || 'unknown',
        account_number: draft.account_number || 'unknown',
        misc: draft.misc,
        name: draft.name || draft.description || 'New transaction',
        answer: draft.answer,
        question: draft.question,
        r_d_eligible: draft.r_d_eligible,
        r_d_reasoning: draft.r_d_reasoning,
        r_d_confidence: Number(draft.r_d_confidence),
      });
      setTransactions((current) => [...current, created].sort((left, right) => left.date.localeCompare(right.date) || left.id.localeCompare(right.id)));
      setSelectedId(created.id);
      setStatus(`Transaction ${created.id} created`);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Unable to create transaction');
    } finally {
      setIsCreating(false);
    }
  };

  const signedAmount = selected ? selected.deposit - selected.withdrawal : 0;

  return (
    <section className="workspace">
      <header className="workspace-header">
        <div>
          <span className="eyebrow">Statement Review</span>
          <h2>Repair transaction data against the source statement.</h2>
        </div>
        <p>Load one statement by organization and file name, inspect every extracted row, then edit the graph in place.</p>
      </header>

      <form className="toolbar" onSubmit={loadStatement}>
        <label>
          Organization ID
          <input value={orgId} onChange={(event) => setOrgId(event.target.value)} />
        </label>
        <label>
          File Name
          <input value={fileName} onChange={(event) => setFileName(event.target.value)} />
        </label>
        <button type="submit" disabled={isLoading}>
          {isLoading ? 'Loading…' : 'Load statement'}
        </button>
      </form>

      {loadError ? <p className="status error">{loadError}</p> : null}
      {status ? <p className="status">{status}</p> : null}

      <div className="review-grid">
        <section className="panel panel-list">
          <div className="panel-heading">
            <h3>Transactions</h3>
            <span>{transactions.length}</span>
          </div>
          <div className="transaction-list">
            {transactions.length === 0 ? <p className="empty">Load a statement to inspect its transactions.</p> : null}
            {transactions.map((transaction) => (
              <button
                key={transaction.id}
                type="button"
                className={`transaction-row${transaction.id === selectedId ? ' is-active' : ''}`}
                onClick={() => setSelectedId(transaction.id)}
                aria-label={`Select ${transaction.id}`}
              >
                <strong>{transaction.name}</strong>
                <span>{transaction.date}</span>
                <span>{transaction.deposit > 0 ? `+${transaction.deposit.toFixed(2)}` : `-${transaction.withdrawal.toFixed(2)}`}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h3>Details</h3>
            <span>{selected ? `Selected transaction: ${selected.id}` : 'No selection'}</span>
          </div>
          {selected ? (
            <dl className="detail-grid">
              <div>
                <dt>Name</dt>
                <dd>{selected.name}</dd>
              </div>
              <div>
                <dt>Signed amount</dt>
                <dd>{signedAmount.toFixed(2)}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{selected.category}</dd>
              </div>
              <div>
                <dt>Matched</dt>
                <dd>{selected.matched || 'Unmatched'}</dd>
              </div>
              <div className="detail-span">
                <dt>Description</dt>
                <dd>{selected.description}</dd>
              </div>
              <div className="detail-span">
                <dt>R&D reasoning</dt>
                <dd>{selected.r_d_reasoning || 'No reasoning stored.'}</dd>
              </div>
              <div className="detail-span">
                <dt>Matching</dt>
                <dd>
                  <Link to={`/matching?transactionId=${selected.id}`}>Open candidate review</Link>
                </dd>
              </div>
            </dl>
          ) : (
            <p className="empty">No transaction selected.</p>
          )}
        </section>

        <section className="panel panel-pdf">
          <div className="panel-heading">
            <h3>Source PDF</h3>
            <span>{statement?.file_name ?? 'No file loaded'}</span>
          </div>
          {pdf ? (
            <iframe title="Statement PDF" src={pdf.signedUrl} className="pdf-frame" />
          ) : (
            <div className="empty-state">
              <p>PDF unavailable</p>
              <span>DynamoDB or S3 metadata is missing for this statement.</span>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h3>Edit transaction</h3>
            <span>{selected?.id ?? 'Draft only'}</span>
          </div>
          <div className="editor-grid">
            <label>
              Name
              <input value={draft.name} onChange={(event) => onDraftChange('name', event.target.value)} />
            </label>
            <label>
              Date
              <input value={draft.date} onChange={(event) => onDraftChange('date', event.target.value)} />
            </label>
            <label className="editor-span">
              Description
              <textarea
                aria-label="Description"
                value={draft.description}
                onChange={(event) => onDraftChange('description', event.target.value)}
              />
            </label>
            <label>
              Category
              <input value={draft.category} onChange={(event) => onDraftChange('category', event.target.value)} />
            </label>
            <label>
              Deposit
              <input
                type="number"
                value={draft.deposit}
                onChange={(event) => onDraftChange('deposit', Number(event.target.value))}
              />
            </label>
            <label>
              Withdrawal
              <input
                type="number"
                value={draft.withdrawal}
                onChange={(event) => onDraftChange('withdrawal', Number(event.target.value))}
              />
            </label>
            <label>
              Bank
              <input value={draft.bank_name} onChange={(event) => onDraftChange('bank_name', event.target.value)} />
            </label>
            <label>
              Account
              <input
                value={draft.account_number}
                onChange={(event) => onDraftChange('account_number', event.target.value)}
              />
            </label>
            <label className="editor-span">
              Misc
              <textarea value={draft.misc} onChange={(event) => onDraftChange('misc', event.target.value)} />
            </label>
          </div>

          <div className="editor-actions">
            <button type="button" onClick={saveTransaction} disabled={!selected || isSaving}>
              {isSaving ? 'Saving…' : 'Save transaction'}
            </button>
            <button type="button" className="secondary" onClick={addTransaction} disabled={isCreating || !orgId || !fileName}>
              {isCreating ? 'Creating…' : 'Add blank transaction'}
            </button>
          </div>

          {saveError ? <p className="status error">{saveError}</p> : null}
        </section>
      </div>
    </section>
  );
};
