import express from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ZodError } from 'zod';

import type { MaintenanceService } from './services/maintenance-service';

type CreateAppOptions = {
  service: MaintenanceService;
  clientDistPath?: string;
};

export const createApp = ({ service, clientDistPath }: CreateAppOptions) => {
  const app = express();
  const staticDir =
    clientDistPath ?? path.resolve(process.cwd(), 'dist');

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/statements/review', async (req, res) => {
    try {
      const orgId = String(req.query.orgId ?? '');
      const fileName = String(req.query.fileName ?? '');
      const result = await service.getStatementReview(orgId, fileName);

      res.json({
        statement: result.metadata,
        transactions: result.transactions,
        pdf: result.pdf,
      });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.get('/api/transactions/:transactionId', async (req, res) => {
    const transaction = await service.getTransaction(req.params.transactionId);

    if (!transaction) {
      res.status(404).json({ error: 'Transaction not found' });
      return;
    }

    res.json(transaction);
  });

  app.patch('/api/transactions/:transactionId', async (req, res) => {
    try {
      const updated = await service.updateTransaction(req.params.transactionId, req.body);

      if (!updated) {
        res.status(404).json({ error: 'Transaction not found' });
        return;
      }

      res.json(updated);
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({ error: error.issues[0]?.message ?? 'Validation failed' });
        return;
      }

      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.post('/api/transactions', async (req, res) => {
    try {
      const created = await service.createTransaction(req.body);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({ error: error.issues[0]?.message ?? 'Validation failed' });
        return;
      }

      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.get('/api/transactions/:transactionId/match-candidates', async (req, res) => {
    try {
      const candidates = await service.getMatchCandidates(req.params.transactionId);
      res.json({ candidates });
    } catch (error) {
      res.status(404).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.post('/api/transactions/:transactionId/confirm-match', async (req, res) => {
    try {
      const invoiceId = String(req.body.invoiceId ?? '');
      const result = await service.confirmMatch(req.params.transactionId, invoiceId);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      res.status(message.includes('organization') ? 400 : 404).json({ error: message });
    }
  });

  if (existsSync(staticDir)) {
    app.use(express.static(staticDir));

    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  return app;
};
