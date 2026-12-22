import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kesari-admin-expiry-'));
process.env.MONGODB_URI = '';
process.env.DATA_DIR = tmpDir;
process.env.KESARI_NO_LISTEN = '1';
process.env.ADMIN_PASSWORD = 'test-admin-expiry-123';

const { dbService } = await import('../server/db.mjs');
const { app } = await import('../server/index.mjs');

test('Admin expiry (1 day after event end), year rollover, and clear/delete APIs', async (t) => {
  await dbService.init();

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  // 1. Year-rollover guard: in Dec 2026, "Sat 9 Jan" must parse as 2027-01-09
  const dec2026Ms = Date.parse('2026-12-22T15:00:00+05:30');
  const janTs = dbService.parseDateTimeISTMs('Sat 9 Jan', '10:00', dec2026Ms);
  assert.ok(janTs > dec2026Ms, 'Sat 9 Jan in Dec 2026 must roll over to Jan 2027');
  assert.equal(new Date(janTs).toISOString(), '2027-01-09T04:30:00.000Z');

  // 2. Seed past (>1d ago), recent (<1d ago), and future events
  const nowMs = Date.now();
  const fmtIsoDate = (ms) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(ms));

  const pastDate = fmtIsoDate(nowMs - 3 * 86400000);
  const futureDate = fmtIsoDate(nowMs + 5 * 86400000);

  await dbService.saveEvent({ id: 'evt-past', title: 'Past Show', dateLabel: pastDate, timeLabel: '18:00', venue: 'Studio', capacity: 50, sold: 5, basePrice: 300, isLive: true }, 'evt-past');
  await dbService.saveEvent({ id: 'evt-future', title: 'Future Show', dateLabel: futureDate, timeLabel: '19:00', venue: 'Studio', capacity: 50, sold: 2, basePrice: 500, isLive: true }, 'evt-future');

  // 3. Seed orders, enquiries, bookings
  const pastOrder = await dbService.createOrder({
    eventId: 'evt-past',
    eventTitle: 'Past Show',
    tier: 'GA',
    quantity: 2,
    totalAmount: 600,
    customerName: 'Alice Past',
    customerPhone: '9000000001',
    status: 'confirmed',
  });
  const futureOrder = await dbService.createOrder({
    eventId: 'evt-future',
    eventTitle: 'Future Show',
    tier: 'GA',
    quantity: 1,
    totalAmount: 500,
    customerName: 'Bob Future',
    customerPhone: '9000000002',
    status: 'confirmed',
  });

  const pastEnq = await dbService.createEnquiry({
    type: 'space',
    title: 'Past Event Space Query',
    customerName: 'Old Lead',
    customerPhone: '9111111111',
    preferredDate: pastDate,
  });
  const spamEnq = await dbService.createEnquiry({
    type: 'contact',
    title: 'Contact Enquiry: Other',
    customerName: 'Oscar Lund',
    customerPhone: '1000000000',
  });

  const pastBooking = await dbService.createBooking({
    kind: 'space',
    title: 'Old Hall Booking',
    detail: 'Past booking',
    hoursOrMonths: 2,
    totalPaid: 2000,
  });
  // Manually attach preferredDate to local record to simulate event-linked booking
  pastBooking.preferredDate = pastDate;
  dbService.saveLocalFile();

  // 4. Unauthenticated clear rejected
  const unauthClear = await fetch(`${baseUrl}/api/admin/orders/clear`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scope: 'all' }),
  });
  assert.equal(unauthClear.status, 401);

  // 5. Login and fetch /api/admin/data (triggers auto-expiry)
  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: process.env.ADMIN_PASSWORD }),
  });
  const { token } = await loginRes.json();
  const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const adminRes = await fetch(`${baseUrl}/api/admin/data`, { headers: authHeaders });
  assert.equal(adminRes.status, 200);
  const adminData = await adminRes.json();

  assert.equal(adminData.orders.find((o) => o.id === pastOrder.id).status, 'expired');
  assert.equal(adminData.orders.find((o) => o.id === futureOrder.id).status, 'awaiting_payment');
  assert.equal(adminData.enquiries.find((e) => e.id === pastEnq.id).status, 'expired');
  assert.equal(adminData.enquiries.find((e) => e.id === spamEnq.id).status, 'pending_review');
  assert.equal(adminData.bookings.find((b) => b.id === pastBooking.id).status, 'expired');

  // 5b. Mark individual notification read and mark all read
  const markOneRes = await fetch(`${baseUrl}/api/admin/enquiries/mark-read`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ id: spamEnq.id }),
  });
  assert.equal(markOneRes.status, 200);
  const enqsAfterRead = await dbService.getEnquiries();
  assert.equal(enqsAfterRead.find((e) => e.id === spamEnq.id).adminRead, true);
  assert.notEqual(enqsAfterRead.find((e) => e.id === pastEnq.id).adminRead, true);

  const markOrdersRes = await fetch(`${baseUrl}/api/admin/orders/mark-read`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({}),
  });
  assert.equal(markOrdersRes.status, 200);
  assert.equal((await dbService.getOrders()).every((o) => o.adminRead === true), true);

  // 6. Check-in on expired pass returns 410
  const expiredCheckinRes = await fetch(`${baseUrl}/api/admin/orders/${pastOrder.id}/checkin`, {
    method: 'POST',
    headers: authHeaders,
  });
  assert.equal(expiredCheckinRes.status, 410);

  // 7. Clear expired enquiries/bookings/orders keeps active records
  const clearExpOrders = await fetch(`${baseUrl}/api/admin/orders/clear`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ scope: 'expired' }),
  });
  assert.equal((await clearExpOrders.json()).deletedCount, 1);
  assert.equal((await dbService.getOrders()).length, 1);

  // 8. Delete single spam enquiry
  const delSpam = await fetch(`${baseUrl}/api/admin/enquiries/${spamEnq.id}`, {
    method: 'DELETE',
    headers: authHeaders,
  });
  assert.equal(delSpam.status, 200);

  // 9. Clear all enquiries & clear all orders with resetEventSold
  await fetch(`${baseUrl}/api/admin/enquiries/clear`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ scope: 'all' }),
  });
  assert.equal((await dbService.getEnquiries()).length, 0);

  await fetch(`${baseUrl}/api/admin/orders/clear`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ scope: 'all', resetEventSold: true }),
  });
  assert.equal((await dbService.getOrders()).length, 0);
  const eventsAfter = await dbService.getEvents();
  assert.equal(eventsAfter.find((e) => e.id === 'evt-past').sold, 0);
  assert.equal(eventsAfter.find((e) => e.id === 'evt-future').sold, 0);

  await fetch(`${baseUrl}/api/admin/bookings/clear`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ scope: 'expired' }),
  });
  assert.equal((await dbService.getBookings()).length, 0);
});
