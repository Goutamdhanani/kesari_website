import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const BACKUP_FILE = path.join(ROOT, 'server', 'data', 'live_backup.json');
const LOCAL_FILE = path.join(ROOT, 'server', 'data', 'kesari_local.json');

async function main() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME || 'kesari_studio';

  if (!uri || !uri.trim()) {
    console.error('Error: MONGODB_URI is not set in environment or .env');
    process.exit(1);
  }

  let sourceData = null;
  if (fs.existsSync(BACKUP_FILE)) {
    sourceData = JSON.parse(fs.readFileSync(BACKUP_FILE, 'utf8'));
    console.log(`Loaded backup from ${BACKUP_FILE} (captured ${sourceData.capturedAt})`);
  } else if (fs.existsSync(LOCAL_FILE)) {
    sourceData = JSON.parse(fs.readFileSync(LOCAL_FILE, 'utf8'));
    console.log(`Loaded local data from ${LOCAL_FILE}`);
  } else {
    console.error('No backup or local JSON file found.');
    process.exit(1);
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  const db = client.db(dbName);
  console.log(`Connected to MongoDB Atlas (${dbName})`);

  // 1. Settings (upsert main doc)
  if (sourceData.settings && Object.keys(sourceData.settings).length > 0) {
    await db.collection('settings').updateOne(
      { _id: 'main' },
      { $set: { ...sourceData.settings, _id: 'main' } },
      { upsert: true }
    );
    console.log('Synced settings');
  }

  // 2. Cafe Menu (replace only if cafeMenu array is non-empty, preserving exact 59 items & availability)
  if (Array.isArray(sourceData.cafeMenu) && sourceData.cafeMenu.length > 0) {
    for (const item of sourceData.cafeMenu) {
      if (!item?.id) continue;
      await db.collection('cafe_menu').updateOne(
        { id: item.id },
        { $set: item },
        { upsert: true }
      );
    }
    console.log(`Synced ${sourceData.cafeMenu.length} cafe_menu items`);
  }

  // 3. Events
  if (Array.isArray(sourceData.events) && sourceData.events.length > 0) {
    for (const evt of sourceData.events) {
      if (!evt?.id) continue;
      await db.collection('events').updateOne(
        { id: evt.id },
        { $set: evt },
        { upsert: true }
      );
    }
    console.log(`Synced ${sourceData.events.length} events`);
  }

  // 4. Artists
  if (Array.isArray(sourceData.artists) && sourceData.artists.length > 0) {
    for (const artist of sourceData.artists) {
      if (!artist?.id) continue;
      await db.collection('artists').updateOne(
        { id: artist.id },
        { $set: artist },
        { upsert: true }
      );
    }
    console.log(`Synced ${sourceData.artists.length} artists`);
  }

  await client.close();
  console.log('Done! MongoDB Atlas is now seeded with your live data.');
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
