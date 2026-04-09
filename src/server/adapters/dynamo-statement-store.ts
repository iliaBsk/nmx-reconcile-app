import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';

import type { StatementRecord } from './statement-metadata';

export class DynamoStatementStore {
  constructor(
    private readonly client: DynamoDBDocumentClient,
    private readonly tableName: string,
  ) {}

  async getStatementRecord(orgId: string, fileName: string): Promise<StatementRecord | null> {
    const response = await this.client.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'org_id = :orgId AND file_name = :fileName',
        ExpressionAttributeValues: {
          ':orgId': orgId,
          ':fileName': fileName,
        },
        Limit: 1,
      }),
    );

    const item = response.Items?.[0];

    if (!item) {
      return null;
    }

    return item as StatementRecord;
  }
}
