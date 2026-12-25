import { CopyObjectCommand, HeadObjectCommand, ListObjectsV2Command, S3Client } from '@aws-sdk/client-s3';
import { IMMUTABLE_CACHE_CONTROL, r2StorageConfig } from '../src/cms/r2';
import { MEDIA_PREFIX } from '../src/lib/cdn';

// Backfills Cache-Control on existing content-hashed WebP files under R2 `media/`.
// Dry-run by default; pass `--apply` to update objects in place.
const apply = process.argv.includes('--apply');
const CONCURRENCY = 16;
const storage = r2StorageConfig();
const client = new S3Client(storage.config);

async function main() {
  const keys: string[] = [];
  let token: string | undefined;

  do {
    const page = await client.send(new ListObjectsV2Command({
      Bucket: storage.bucket,
      Prefix: `${MEDIA_PREFIX}/`,
      ContinuationToken: token,
    }));
    for (const obj of page.Contents || []) {
      if (obj.Key && obj.Key.endsWith('.webp')) keys.push(obj.Key);
    }
    token = page.NextContinuationToken;
  } while (token);

  let scanned = 0;
  let missing = 0;
  let updated = 0;
  let cursor = 0;

  async function worker() {
    while (true) {
      const index = cursor++;
      if (index >= keys.length) return;
      const key = keys[index];
      const head = await client.send(new HeadObjectCommand({ Bucket: storage.bucket, Key: key }));
      scanned += 1;
      if (head.CacheControl !== IMMUTABLE_CACHE_CONTROL) {
        missing += 1;
        if (apply) {
          const copySource = `${storage.bucket}/${key.split('/').map(encodeURIComponent).join('/')}`;
          await client.send(new CopyObjectCommand({
            Bucket: storage.bucket,
            Key: key,
            CopySource: copySource,
            MetadataDirective: 'REPLACE',
            ContentType: head.ContentType || 'image/webp',
            CacheControl: IMMUTABLE_CACHE_CONTROL,
          }));
          updated += 1;
        }
      }
      if (scanned % 500 === 0) {
        console.log(`Progress (${apply ? 'apply' : 'dry-run'}): ${scanned}/${keys.length} scanned, ${missing} missing, ${updated} updated`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, keys.length || 1) }, () => worker()));
  console.log(`R2 media Cache-Control backfill (${apply ? 'apply' : 'dry-run'}): scanned=${scanned}, missing=${missing}, updated=${updated}`);
}

main().finally(() => client.destroy());
