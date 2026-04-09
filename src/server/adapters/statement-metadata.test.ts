// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { toStatementMetadata } from './statement-metadata';

describe('toStatementMetadata', () => {
  it('maps a dynamodb record and signed URL into statement metadata', () => {
    const metadata = toStatementMetadata(
      {
        org_id: 'org-1',
        file_name: 'statement.pdf',
        file_id: 'file-1',
        s3_bucket: 'bucket',
        s3_key: 'statements/statement.pdf',
      },
      'https://example.com/signed.pdf',
    );

    expect(metadata).toEqual({
      org_id: 'org-1',
      file_name: 'statement.pdf',
      file_id: 'file-1',
      pdf: {
        bucket: 'bucket',
        key: 'statements/statement.pdf',
        signedUrl: 'https://example.com/signed.pdf',
      },
    });
  });
});
