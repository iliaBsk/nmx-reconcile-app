import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { S3Client } from '@aws-sdk/client-s3';
import neo4j from 'neo4j-driver';

import { LiveTransactionRepository } from './adapters/live-transaction-repository';
import { DynamoStatementStore } from './adapters/dynamo-statement-store';
import { S3PdfService } from './adapters/s3-pdf-service';
import { createApp } from './app';
import { createMaintenanceService } from './services/maintenance-service';

const required = (name: string) => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

const port = Number(process.env.PORT ?? 3000);
const region = process.env.AWS_REGION ?? 'us-east-1';
const driver = neo4j.driver(
  required('NEO4J_URI'),
  neo4j.auth.basic(required('NEO4J_USERNAME'), required('NEO4J_PASSWORD')),
);
const dynamoClient = DynamoDBDocumentClient.from(new DynamoDBClient({ region }));
const s3Client = new S3Client({ region });
const repository = new LiveTransactionRepository(
  driver,
  new DynamoStatementStore(dynamoClient, required('DYNAMODB_TABLE')),
  new S3PdfService(s3Client),
);
const service = createMaintenanceService({ repository });

createApp({ service }).listen(port, () => {
  console.log(`Numix maintenance backend listening on ${port}`);
});
