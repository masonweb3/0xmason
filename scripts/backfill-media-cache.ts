import { CopyObjectCommand, HeadObjectCommand, ListObjectsV2Command, S3Client } from '@aws-sdk/client-s3';
import { IMMUTABLE_CACHE_CONTROL, r2StorageConfig } from '../src/cms/r2';
import { MEDIA_PREFIX } from '../src/lib/cdn';

// Backfills Cache-Control on existing content-hashed WebP files under R2 `media/`.
// Dry-run by default; pass `--apply` to update objects in place.
const apply = process.argv.includes('--apply');
const storage = r2StorageConfig();
const client = new S3Client(storage.config);

async function main() {
  let token: string | undefined;
  let scanned = 0;
  let missing = 0;
  let updated = 0;

  do {
    const page = await client.send(new ListObjectsV2Command({
      Bucket: storage.bucket,
      Prefix: `${MEDIA_PREFIX}/`,
      ContinuationToken: token,
    }));
    for (const obj of page.Contents || []) {
      const key = obj.Key;
      if (!key || !key.endsWith('.webp')) continue;
      scanned += 1;
      const head = await client.send(new HeadObjectCommand({ Bucket: storage.bucket, Key: key }));
      if (head.CacheControl === IMMUTABLE_CACHE_CONTROL) continue;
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
    token = page.NextContinuationToken;
  } while (token);

  console.log(`R2 media Cache-Control backfill (${apply ? 'apply' : 'dry-run'}): scanned=${scanned}, missing=${missing}, updated=${updated}`);
}

main().finally(() => client.destroy());
