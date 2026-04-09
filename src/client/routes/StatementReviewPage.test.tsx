import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { StatementReviewPage } from '@/client/routes/StatementReviewPage';

const reviewResponse = {
  statement: {
    org_id: 'org-1',
    file_name: 'statement.pdf',
    file_id: 'file-1',
  },
  pdf: {
    bucket: 'bucket',
    key: 'statement.pdf',
    signedUrl: 'https://example.com/statement.pdf',
  },
  transactions: [
    {
      id: 'txn-1',
      organization_id: 'org-1',
      file_name: 'statement.pdf',
      file_id: 'file-1',
      name: 'OpenAI',
      description: 'OPENAI *CHATGPT',
      category: 'Software & Subscriptions',
      date: '2025-01-14',
      deposit: 0,
      withdrawal: 20,
      bank_name: 'svb',
      account_number: 'x7800',
      misc: '',
      matched: '',
      matched_score: '',
      answer: '',
      question: '',
      r_d_eligible: true,
      r_d_reasoning: '',
      r_d_confidence: 0.6,
    },
    {
      id: 'txn-2',
      organization_id: 'org-1',
      file_name: 'statement.pdf',
      file_id: 'file-1',
      name: 'Vercel',
      description: 'VERCEL INC.',
      category: 'Software & Subscriptions',
      date: '2025-01-26',
      deposit: 0,
      withdrawal: 80,
      bank_name: 'svb',
      account_number: 'x7800',
      misc: '',
      matched: '',
      matched_score: '',
      answer: '',
      question: '',
      r_d_eligible: true,
      r_d_reasoning: '',
      r_d_confidence: 0.6,
    },
  ],
};

describe('StatementReviewPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('loads statement transactions, auto-selects the first row, and updates detail panes on click', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => reviewResponse,
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <StatementReviewPage />
      </MemoryRouter>,
    );

    await userEvent.type(screen.getByLabelText(/organization id/i), 'org-1');
    await userEvent.type(screen.getByLabelText(/file name/i), 'statement.pdf');
    await userEvent.click(screen.getByRole('button', { name: /load statement/i }));

    expect(await screen.findByRole('button', { name: /select txn-1/i })).toBeInTheDocument();
    expect(screen.getByDisplayValue('OPENAI *CHATGPT')).toBeInTheDocument();
    expect(screen.getByTitle(/statement pdf/i)).toHaveAttribute('src', 'https://example.com/statement.pdf');

    await userEvent.click(screen.getByRole('button', { name: /select txn-2/i }));

    expect(screen.getByDisplayValue('VERCEL INC.')).toBeInTheDocument();
    expect(screen.getByText(/selected transaction/i)).toHaveTextContent('txn-2');
  });

  it('keeps the edited form dirty when save fails', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => reviewResponse,
      })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Write failed' }),
      });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <StatementReviewPage />
      </MemoryRouter>,
    );

    await userEvent.type(screen.getByLabelText(/organization id/i), 'org-1');
    await userEvent.type(screen.getByLabelText(/file name/i), 'statement.pdf');
    await userEvent.click(screen.getByRole('button', { name: /load statement/i }));

    const description = await screen.findByLabelText(/description/i);
    await userEvent.clear(description);
    await userEvent.type(description, 'OPENAI UPDATED');
    await userEvent.click(screen.getByRole('button', { name: /save transaction/i }));

    expect(await screen.findByText('Write failed')).toBeInTheDocument();
    expect(screen.getByDisplayValue('OPENAI UPDATED')).toBeInTheDocument();
  });

  it('renders a missing-pdf state without blocking transaction review', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ...reviewResponse,
        pdf: null,
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <StatementReviewPage />
      </MemoryRouter>,
    );

    await userEvent.type(screen.getByLabelText(/organization id/i), 'org-1');
    await userEvent.type(screen.getByLabelText(/file name/i), 'statement.pdf');
    await userEvent.click(screen.getByRole('button', { name: /load statement/i }));

    expect(await screen.findByRole('button', { name: /select txn-1/i })).toBeInTheDocument();
    expect(screen.getByText(/pdf unavailable/i)).toBeInTheDocument();
  });
});
