import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MatchingPage } from '@/client/routes/MatchingPage';

const candidatesResponse = {
  candidates: [
    {
      score: 0.98,
      explanation: 'amount 1.00, vendor 1.00, date 1.00, category 1.00',
      breakdown: { amount: 1, vendor: 1, date: 1, category: 1 },
      invoice: {
        id: 'inv-1',
        organization_id: 'org-1',
        invoice_id: 'INV-1',
        name: 'OpenAI',
        vendor_name: 'OpenAI',
        summary: 'ChatGPT subscription',
        category: 'Software & Subscriptions',
        date: '2025-01-14',
        due_date: '2025-01-14',
        total: 20,
        subtotal: 20,
        currency: 'USD',
        file_name: 'invoice.pdf',
        file_id: 'invoice-file-1',
        employee: '',
        income: false,
        matched: '',
      },
    },
    {
      score: 0.72,
      explanation: 'amount 1.00, vendor 0.40, date 0.80, category 1.00',
      breakdown: { amount: 1, vendor: 0.4, date: 0.8, category: 1 },
      invoice: {
        id: 'inv-2',
        organization_id: 'org-1',
        invoice_id: 'INV-2',
        name: 'AI Services',
        vendor_name: 'AI Services',
        summary: 'Subscription service invoice',
        category: 'Software & Subscriptions',
        date: '2025-01-19',
        due_date: '2025-01-20',
        total: 20,
        subtotal: 20,
        currency: 'USD',
        file_name: 'invoice-2.pdf',
        file_id: 'invoice-file-2',
        employee: '',
        income: false,
        matched: '',
      },
    },
    {
      score: 0.21,
      explanation: 'amount 0.70, vendor 0.10, date 0.20, category 0.00',
      breakdown: { amount: 0.7, vendor: 0.1, date: 0.2, category: 0 },
      invoice: {
        id: 'inv-3',
        organization_id: 'org-1',
        invoice_id: 'INV-3',
        name: 'DoorDash',
        vendor_name: 'DoorDash',
        summary: 'Meal expense',
        category: 'Meals & Entertainment',
        date: '2025-02-14',
        due_date: '2025-02-15',
        total: 17.93,
        subtotal: 17.93,
        currency: 'USD',
        file_name: 'invoice-3.pdf',
        file_id: 'invoice-file-3',
        employee: '',
        income: false,
        matched: '',
      },
    },
  ],
};

describe('MatchingPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('loads top three candidates and updates visible state after confirmation', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => candidatesResponse,
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          transaction: {
            id: 'txn-1',
            matched: 'inv-1',
          },
          invoice: {
            id: 'inv-1',
            matched: 'txn-1',
          },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <MatchingPage />
      </MemoryRouter>,
    );

    await userEvent.type(screen.getByLabelText(/transaction id/i), 'txn-1');
    await userEvent.click(screen.getByRole('button', { name: /find candidates/i }));

    expect(await screen.findByText('INV-1')).toBeInTheDocument();
    expect(screen.getAllByText(/amount 1.00/i).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /confirm match/i })).toHaveLength(3);

    await userEvent.click(screen.getAllByRole('button', { name: /confirm match/i })[0]);

    expect(await screen.findByText(/confirmed match: inv-1/i)).toBeInTheDocument();
  });
});
