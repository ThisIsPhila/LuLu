import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Signed OTA archives are published by Hosting for the updater to download.
// They must never be copied into the native bundle: every historical archive
// would be shipped inside the APK/IPA. Keep the manifest, drop the archives.
const updatesDir = fileURLToPath(new URL('../dist/app/updates/', import.meta.url));

let entries = [];
try {
  entries = await readdir(updatesDir);
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const archives = entries.filter((name) => name.endsWith('.zip'));
await Promise.all(archives.map((name) => rm(join(updatesDir, name), { force: true })));
console.log(`Native bundle: excluded ${archives.length} OTA archive(s) from dist/app/updates.`);
