import type { StatementMetadata } from '../../shared/types';

export type StatementRecord = {
  org_id: string;
  file_name: string;
  file_id: string;
  s3_bucket: string;
  s3_key: string;
};

export const toStatementMetadata = (
  record: StatementRecord,
  signedUrl: string,
): StatementMetadata => ({
  org_id: record.org_id,
  file_name: record.file_name,
  file_id: record.file_id,
  pdf: {
    bucket: record.s3_bucket,
    key: record.s3_key,
    signedUrl,
  },
});
