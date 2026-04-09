import type { Invoice, MatchCandidate, Transaction } from '../../shared/types';

const DAY = 24 * 60 * 60 * 1000;

const tokenize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1);

const overlapScore = (left: string, right: string) => {
  const leftTokens = new Set(tokenize(left));
  const rightTokens = new Set(tokenize(right));

  if (!leftTokens.size || !rightTokens.size) {
    return 0;
  }

  let overlap = 0;

  for (const token of leftTokens) {
    if (rightTokens.has(token)) {
      overlap += 1;
    }
  }

  return overlap / Math.max(leftTokens.size, rightTokens.size);
};

const transactionAmount = (transaction: Transaction) => transaction.deposit > 0 ? transaction.deposit : transaction.withdrawal;

const dateDistanceDays = (left: string, right: string) => {
  if (!left || !right) {
    return 365;
  }

  return Math.abs((new Date(left).getTime() - new Date(right).getTime()) / DAY);
};

export const rankInvoiceCandidates = (
  transaction: Transaction,
  invoices: Invoice[],
): MatchCandidate[] => {
  const signedAmount = transactionAmount(transaction);
  const transactionText = [transaction.name, transaction.description].filter(Boolean).join(' ');

  return invoices
    .filter((invoice) => !invoice.matched)
    .map((invoice) => {
      const amountDiff = Math.abs(signedAmount - invoice.total);
      const amountScore = Math.max(0, 1 - amountDiff / Math.max(signedAmount || 1, invoice.total || 1));
      const dateScore = Math.max(
        0,
        1 - Math.min(dateDistanceDays(transaction.date, invoice.date), dateDistanceDays(transaction.date, invoice.due_date)) / 30,
      );
      const vendorScore = Math.max(
        overlapScore(transactionText, invoice.vendor_name),
        overlapScore(transactionText, invoice.name),
        overlapScore(transactionText, `${invoice.summary} ${invoice.invoice_id}`),
      );
      const categoryScore = transaction.category && invoice.category && transaction.category === invoice.category ? 1 : 0;
      const totalScore = amountScore * 0.4 + dateScore * 0.2 + vendorScore * 0.3 + categoryScore * 0.1;

      return {
        invoice,
        score: Number(totalScore.toFixed(4)),
        explanation: `amount ${amountScore.toFixed(2)}, vendor ${vendorScore.toFixed(2)}, date ${dateScore.toFixed(2)}, category ${categoryScore.toFixed(2)}`,
        breakdown: {
          amount: Number(amountScore.toFixed(4)),
          vendor: Number(vendorScore.toFixed(4)),
          date: Number(dateScore.toFixed(4)),
          category: categoryScore,
        },
      };
    })
    .sort((left, right) => right.score - left.score)
    .slice(0, 3);
};
