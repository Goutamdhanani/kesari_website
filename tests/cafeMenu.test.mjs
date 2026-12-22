import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kesari-cafe-menu-'));
process.env.MONGODB_URI = '';
process.env.DATA_DIR = tmpDir;
process.env.KESARI_NO_LISTEN = '1';
process.env.ADMIN_PASSWORD = 'test-admin-cafe-123';

const { dbService } = await import('../server/db.mjs');
const { app } = await import('../server/index.mjs');

test('Cafe menu live API, no-store headers, default profile fallback, and extra dish preservation', async (t) => {
  await dbService.init();

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  // 1. Unauthenticated /api/admin/cafe-menu rejected
  const unauthRes = await fetch(`${baseUrl}/api/admin/cafe-menu`);
  assert.equal(unauthRes.status, 401);

  // 2. Login
  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: process.env.ADMIN_PASSWORD }),
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  // 3. Cache-Control: no-store on public and admin cafe menu endpoints
  const pubRes = await fetch(`${baseUrl}/api/cafe-menu`);
  assert.equal(pubRes.status, 200);
  assert.equal(pubRes.headers.get('cache-control'), 'no-store');

  const adminRes = await fetch(`${baseUrl}/api/admin/cafe-menu`, { headers: authHeaders });
  assert.equal(adminRes.status, 200);
  assert.equal(adminRes.headers.get('cache-control'), 'no-store');
  const adminData = await adminRes.json();
  assert.equal(adminData.ok, true);
  assert.ok(Array.isArray(adminData.items) && adminData.items.length > 0);
  assert.equal(adminData.defaultInfo.source, 'builtin-default');

  // 4. Add first extra dish (Khaman Dhokla) with badge
  const add1Res = await fetch(`${baseUrl}/api/admin/cafe-menu`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      name: 'Khaman Dhokla',
      category: 'Mains',
      categoryId: 'mains',
      price: 150,
      badge: 'Hot',
      available: true,
    }),
  });
  assert.equal(add1Res.status, 201);
  const { item: dhokla } = await add1Res.json();
  assert.equal(dhokla.name, 'Khaman Dhokla');
  assert.equal(dhokla.badge, 'Hot');

  // 5. Partial PUT (toggle OFF) must preserve name, price, category, badge
  const toggleOffRes = await fetch(`${baseUrl}/api/admin/cafe-menu/${encodeURIComponent(dhokla.id)}`, {
    method: 'PUT',
    headers: authHeaders,
    body: JSON.stringify({ available: false }),
  });
  assert.equal(toggleOffRes.status, 200);
  const { item: dhoklaOff } = await toggleOffRes.json();
  assert.equal(dhoklaOff.available, false);
  assert.equal(dhoklaOff.name, 'Khaman Dhokla');
  assert.equal(dhoklaOff.price, 150);
  assert.equal(dhoklaOff.badge, 'Hot');

  // Toggle back ON and clear badge explicitly
  const clearBadgeRes = await fetch(`${baseUrl}/api/admin/cafe-menu/${encodeURIComponent(dhokla.id)}`, {
    method: 'PUT',
    headers: authHeaders,
    body: JSON.stringify({ available: true, badge: '' }),
  });
  assert.equal(clearBadgeRes.status, 200);
  const { item: dhoklaCleared } = await clearBadgeRes.json();
  assert.equal(dhoklaCleared.available, true);
  assert.equal(dhoklaCleared.badge, undefined);

  // 6. Save profile named "default" WITHOUT calling set-default (matches live Atlas setup)
  const saveProfRes = await fetch(`${baseUrl}/api/admin/cafe-menu/profiles`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ name: 'default' }),
  });
  assert.equal(saveProfRes.status, 201);
  const saveProfData = await saveProfRes.json();
  assert.equal(saveProfData.profile.name, 'default');
  assert.equal(saveProfData.profile.items, undefined, 'Profile list must strip full items array');

  // Verify GET /api/admin/cafe-menu/profiles is no-store and lightweight
  const listProfRes = await fetch(`${baseUrl}/api/admin/cafe-menu/profiles`, { headers: authHeaders });
  assert.equal(listProfRes.status, 200);
  assert.equal(listProfRes.headers.get('cache-control'), 'no-store');
  const listProfData = await listProfRes.json();
  assert.equal(listProfData.profiles.length, 1);
  assert.equal(listProfData.profiles[0].items, undefined);

  // 7. Public /api/content must NOT expose cafeDefault or cafeProfiles
  const contentRes = await fetch(`${baseUrl}/api/content`);
  assert.equal(contentRes.status, 200);
  const contentData = await contentRes.json();
  assert.equal(contentData.settings?.cafeDefault, undefined);
  assert.equal(contentData.settings?.cafeProfiles, undefined);

  // 8. Add second extra dish AFTER saving "default" profile
  const add2Res = await fetch(`${baseUrl}/api/admin/cafe-menu`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      name: 'Moong dal pakodas',
      category: 'Mains',
      categoryId: 'mains',
      price: 200,
      available: true,
    }),
  });
  assert.equal(add2Res.status, 201);
  const { item: pakoda } = await add2Res.json();

  // Also turn OFF Khaman Dhokla temporarily
  await fetch(`${baseUrl}/api/admin/cafe-menu/${encodeURIComponent(dhokla.id)}`, {
    method: 'PUT',
    headers: authHeaders,
    body: JSON.stringify({ available: false }),
  });

  // 9. Reset to Default -> must resolve profile named "default", keep BOTH extra dishes
  const resetRes = await fetch(`${baseUrl}/api/admin/cafe-menu/reset`, {
    method: 'POST',
    headers: authHeaders,
  });
  assert.equal(resetRes.status, 200);
  const resetData = await resetRes.json();
  assert.equal(resetData.source, 'profile-default');
  assert.equal(resetData.sourceName, 'default');
  assert.equal(resetData.keptOffCount, 1);

  const dhoklaAfterReset = resetData.items.find((i) => i.id === dhokla.id);
  const pakodaAfterReset = resetData.items.find((i) => i.id === pakoda.id);
  assert.ok(dhoklaAfterReset, 'Khaman Dhokla must still exist after reset');
  assert.equal(dhoklaAfterReset.available, true, 'Khaman Dhokla should be turned back ON from default profile');
  assert.ok(pakodaAfterReset, 'Moong dal pakodas must NEVER be deleted on reset');
  assert.equal(pakodaAfterReset.available, false, 'Extra dish added after default should be turned OFF');

  // 10. Explicitly Set Current as Default, add third dish, reset again
  const setDefRes = await fetch(`${baseUrl}/api/admin/cafe-menu/set-default`, {
    method: 'POST',
    headers: authHeaders,
  });
  assert.equal(setDefRes.status, 200);
  const setDefData = await setDefRes.json();
  assert.equal(setDefData.defaultInfo.source, 'saved-default');

  const add3Res = await fetch(`${baseUrl}/api/admin/cafe-menu`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      name: 'Masala Bun',
      category: 'Mains',
      categoryId: 'mains',
      price: 90,
      available: true,
    }),
  });
  assert.equal(add3Res.status, 201);
  const { item: bun } = await add3Res.json();

  const reset2Res = await fetch(`${baseUrl}/api/admin/cafe-menu/reset`, {
    method: 'POST',
    headers: authHeaders,
  });
  assert.equal(reset2Res.status, 200);
  const reset2Data = await reset2Res.json();
  assert.equal(reset2Data.source, 'saved-default');
  assert.ok(reset2Data.items.find((i) => i.id === bun.id), 'Masala Bun must stay in menu after reset');
  assert.equal(reset2Data.items.find((i) => i.id === bun.id).available, false);
  assert.ok(reset2Data.items.find((i) => i.id === pakoda.id), 'Moong dal pakodas must still exist');
  assert.equal(reset2Data.items.find((i) => i.id === pakoda.id).available, false);

  // 11. Apply profile -> must also keep all extra dishes (never delete)
  const applyRes = await fetch(
    `${baseUrl}/api/admin/cafe-menu/profiles/${encodeURIComponent(saveProfData.profile.id)}/apply`,
    { method: 'POST', headers: authHeaders }
  );
  assert.equal(applyRes.status, 200);
  const applyData = await applyRes.json();
  assert.ok(applyData.items.find((i) => i.id === dhokla.id));
  assert.ok(applyData.items.find((i) => i.id === pakoda.id));
  assert.ok(applyData.items.find((i) => i.id === bun.id));
  assert.equal(applyData.items.find((i) => i.id === pakoda.id).available, false);
  assert.equal(applyData.items.find((i) => i.id === bun.id).available, false);
  assert.equal(applyData.items.find((i) => i.id === dhokla.id).available, true);
  assert.equal(applyData.keptOffCount, 2);

  // 12. Invalid price update returns 400
  const badPriceRes = await fetch(`${baseUrl}/api/admin/cafe-menu/${encodeURIComponent(dhokla.id)}`, {
    method: 'PUT',
    headers: authHeaders,
    body: JSON.stringify({ price: 0 }),
  });
  assert.equal(badPriceRes.status, 400);
});
