import { CopyObjectCommand, S3Client } from '@aws-sdk/client-s3';
import './environment';

export const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

export function r2StorageConfig() {
  const required = ['MASON_CMS_R2_ENDPOINT', 'MASON_CMS_R2_BUCKET', 'MASON_CMS_R2_ACCESS_KEY_ID', 'MASON_CMS_R2_SECRET_ACCESS_KEY'] as const;
  for (const key of required) {
    if (!process.env[key]) throw new Error(`${key} is required. Website images are stored in Cloudflare R2 only.`);
  }
  const endpoint = process.env.MASON_CMS_R2_ENDPOINT!;
  if (!/^https:\/\/[a-f0-9]{32}\.r2\.cloudflarestorage\.com$/.test(endpoint)) {
    throw new Error('MASON_CMS_R2_ENDPOINT must be a Cloudflare R2 S3 endpoint.');
  }
  return {
    bucket: process.env.MASON_CMS_R2_BUCKET!,
    config: {
      endpoint,
      region: 'auto',
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.MASON_CMS_R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.MASON_CMS_R2_SECRET_ACCESS_KEY!,
      },
    },
  };
}

let cachedClient: S3Client | undefined;

// @payloadcms/storage-s3 omits CacheControl on putObject; apply immutable cache headers to content-hashed media files.
export async function setImmutableMediaCacheControl(keys: string[]) {
  if (!keys.length) return;
  const storage = r2StorageConfig();
  if (storage.bucket === 'ci-no-uploads' || storage.config.endpoint === `https://${'0'.repeat(32)}.r2.cloudflarestorage.com`) return;
  cachedClient ??= new S3Client(storage.config);
  const uniqueKeys = [...new Set(keys.filter(Boolean))];
  await Promise.all(uniqueKeys.map(async (key) => {
    try {
      const encodedCopySource = `${storage.bucket}/${key.split('/').map(encodeURIComponent).join('/')}`;
      await cachedClient!.send(new CopyObjectCommand({
        Bucket: storage.bucket,
        Key: key,
        CopySource: encodedCopySource,
        MetadataDirective: 'REPLACE',
        ContentType: 'image/webp',
        CacheControl: IMMUTABLE_CACHE_CONTROL,
      }));
    } catch (error) {
      console.error(`Failed to set Cache-Control on R2 object ${key}`, error);
    }
  }));
}
