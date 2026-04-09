import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export class S3PdfService {
  constructor(
    private readonly client: S3Client,
    private readonly expiresIn = 900,
  ) {}

  async getSignedUrl(bucket: string, key: string) {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
      {
        expiresIn: this.expiresIn,
      },
    );
  }
}
