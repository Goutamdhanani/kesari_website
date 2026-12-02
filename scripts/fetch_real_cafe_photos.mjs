import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'assets', 'cafe');
fs.mkdirSync(OUT_DIR, { recursive: true });

const QUERIES = {
  'fries.jpg': 'french fries plate food',
  'peri-fries.jpg': 'spicy french fries paprika',
  'maggi.jpg': 'instant noodles bowl yellow',
  'cheese-maggi.jpg': 'ramen noodles cheese bowl',
  'pasta.jpg': 'macaroni and cheese pasta',
  'red-pasta.jpg': 'penne arrabbiata red sauce pasta',
  'nachos.jpg': 'nachos cheese salsa plate',
  'sandwich.jpg': 'grilled cheese sandwich',
  'pav-bhaji.jpg': 'pav bhaji indian street food',
  'chai.jpg': 'masala chai indian tea glass',
  'green-tea.jpg': 'mint tea glass cup',
  'coffee.jpg': 'latte art coffee cup',
  'coke-glass.jpg': 'coca cola glass bottle',
  'coke-plastic.jpg': 'coca cola plastic bottle',
  'diet-coke.jpg': 'diet coke can',
  'thumbs-up.jpg': 'thums up bottle',
  'coca-cola.jpg': 'coca cola can red',
  'fanta.jpg': 'fanta orange can',
  'monster.jpg': 'monster energy drink can',
  'dosa.jpg': 'masala dosa chutney',
  'rice.jpg': 'paneer butter masala rice',
  'chilla.jpg': 'besan chilla indian pancake',
  'soup.jpg': 'tomato soup bowl',
  'bun.jpg': 'bun maska butter bread',
  'popcorn.jpg': 'popcorn bowl',
  'pizza-toast.jpg': 'cheese garlic bread toast',
};

async function searchWikimedia(query) {
  const url =
    'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search' +
    `&gsrsearch=${encodeURIComponent(query)}&gsrnamespace=6&gsrlimit=6` +
    '&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=480';
  const res = await fetch(url, {
    headers: { 'User-Agent': 'KesariStudioMenuBot/1.0 (https://www.thekesari.com)' },
  });
  if (!res.ok) return null;
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});
  for (const p of pages) {
    const info = p?.imageinfo?.[0];
    if (!info) continue;
    if (!/image\/(jpeg|png|webp)/i.test(info.mime || '')) continue;
    const dlUrl = info.thumburl || info.url;
    if (dlUrl) return dlUrl;
  }
  return null;
}

async function downloadFile(url, dest) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'KesariStudioMenuBot/1.0 (https://www.thekesari.com)' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
}

async function main() {
  for (const [filename, query] of Object.entries(QUERIES)) {
    const dest = path.join(OUT_DIR, filename);
    try {
      const imgUrl = await searchWikimedia(query);
      if (!imgUrl) {
        console.log('MISS:', filename);
        continue;
      }
      await downloadFile(imgUrl, dest);
      console.log('OK:', filename, '<-', imgUrl.slice(0, 75));
    } catch (err) {
      console.log('ERR:', filename, err.message);
    }
  }
}

main();
