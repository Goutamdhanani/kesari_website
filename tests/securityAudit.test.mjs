import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kesari-sec-audit-'));
process.env.MONGODB_URI = '';
process.env.DATA_DIR = tmpDir;
process.env.KESARI_NO_LISTEN = '1';
process.env.ADMIN_PASSWORD = 'test-admin-sec-123';
process.env.RAZORPAY_KEY_ID = 'rzp_test_sec_123';
process.env.RAZORPAY_KEY_SECRET = 'test_rzp_sec_secret';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_wh_sec_secret';

const { dbService, MAA_DA_LAADLA_OFFER_TIERS } = await import('../server/db.mjs');
const { app } = await import('../server/index.mjs');

function signRazorpay(rzpOrderId, rzpPaymentId) {
  return crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${rzpOrderId}|${rzpPaymentId}`)
    .digest('hex');
}

test('Security audit fixes (items 1-8)', async (t) => {
  await dbService.init();

  let rzpSeq = 0;
  app.locals.createRazorpayOrder = async ({ amount, currency, receipt, notes }) => {
    rzpSeq += 1;
    return { id: `order_sec_${rzpSeq}`, amount, currency, receipt, notes, status: 'created' };
  };

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(async () => {
    delete process.env.NODE_ENV;
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  // Seed events: one with tiers, one with SVG image, one with PNG image
  const tieredEventId = 'evt-sec-tiered';
  await dbService.saveEvent(
    {
      id: tieredEventId,
      title: 'Tiered Security Test Event',
      category: 'Comedy',
      date: '2026-12-25',
      time: '19:00',
      venue: 'Kesari Studio',
      basePrice: 349,
      allInPricing: true,
      tiers: MAA_DA_LAADLA_OFFER_TIERS,
      capacity: 50,
      sold: 0,
      isLive: true,
    },
    tieredEventId
  );

  const svgEventId = 'evt-sec-svg';
  const svgB64 = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>').toString('base64');
  await dbService.saveEvent(
    {
      id: svgEventId,
      title: 'SVG Event',
      category: 'Music',
      date: '2026-12-26',
      time: '19:00',
      venue: 'Kesari Studio',
      basePrice: 299,
      imageUrl: `data:image/svg+xml;base64,${svgB64}`,
      capacity: 20,
      sold: 0,
      isLive: true,
    },
    svgEventId
  );

  const pngEventId = 'evt-sec-png';
  const png1x1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  await dbService.saveEvent(
    {
      id: pngEventId,
      title: 'PNG Event',
      category: 'Music',
      date: '2026-12-27',
      time: '19:00',
      venue: 'Kesari Studio',
      basePrice: 299,
      imageUrl: `data:image/png;base64,${png1x1}`,
      capacity: 20,
      sold: 0,
      isLive: true,
    },
    pngEventId
  );

  // 1. POST /api/cafe-orders: require valid available menu item, ignore client price/name
  const menu = await dbService.getCafeMenu();
  const availableItem = menu.find((m) => m.available !== false && Number(m.price) > 0);
  assert.ok(availableItem, 'Expected at least one available cafe menu item');

  const badCafeRes = await fetch(`${baseUrl}/api/cafe-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Attacker',
      customerPhone: '9876543210',
      items: [{ id: 'nonexistent-item', name: 'Free Coffee', price: 1, qty: 1 }],
    }),
  });
  assert.equal(badCafeRes.status, 400);

  const goodCafeRes = await fetch(`${baseUrl}/api/cafe-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Patron One',
      customerPhone: '9876543210',
      items: [{ id: availableItem.id, name: 'Spoofed Name', price: 1, qty: 2 }],
    }),
  });
  assert.equal(goodCafeRes.status, 201);
  const cafeOrder1 = (await goodCafeRes.json()).order;
  assert.equal(cafeOrder1.totalAmount, Number(availableItem.price) * 2);
  assert.equal(cafeOrder1.items[0].name, availableItem.name);

  // 2. POST /api/cafe-orders/:id/test-confirm: reject in production & non-loopback socket
  const prevNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  const prodTestConfirm = await fetch(`${baseUrl}/api/cafe-orders/${cafeOrder1.id}/test-confirm`, {
    method: 'POST',
    headers: { Host: 'localhost' },
  });
  assert.equal(prodTestConfirm.status, 403);
  process.env.NODE_ENV = prevNodeEnv || 'test';

  // Non-loopback socket address check via direct handler invocation with mocked req/res
  let mockStatus = 0;
  let mockBody = null;
  const testConfirmLayer = app._router.stack.find(
    (l) => l.route?.path === '/api/cafe-orders/:id/test-confirm' && l.route?.methods?.post
  );
  assert.ok(testConfirmLayer);
  const testConfirmHandler = testConfirmLayer.route.stack[testConfirmLayer.route.stack.length - 1].handle;
  await testConfirmHandler(
    {
      params: { id: cafeOrder1.id },
      hostname: 'localhost',
      socket: { remoteAddress: '203.0.113.42' },
    },
    {
      status(code) {
        mockStatus = code;
        return this;
      },
      json(body) {
        mockBody = body;
        return this;
      },
    }
  );
  assert.equal(mockStatus, 403);
  assert.equal(mockBody?.ok, false);

  // 3. Razorpay create-order & verify-payment: require orderId, enforce fetchRazorpayPayment, captured, amount, INR, uniqueness
  const noOrderCreate = await fetch(`${baseUrl}/api/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 100 }),
  });
  assert.equal(noOrderCreate.status, 400);

  const noOrderVerify = await fetch(`${baseUrl}/api/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      razorpay_order_id: 'order_sec_1',
      razorpay_payment_id: 'pay_missing_order',
      razorpay_signature: signRazorpay('order_sec_1', 'pay_missing_order'),
    }),
  });
  assert.equal(noOrderVerify.status, 400);

  const rzpCafe1 = await (
    await fetch(`${baseUrl}/api/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: cafeOrder1.id }),
    })
  ).json();

  // Failed status on CAFE-* must be rejected (400)
  app.locals.fetchRazorpayPayment = async (id) => ({
    id,
    order_id: rzpCafe1.order_id,
    amount: cafeOrder1.totalAmount * 100,
    currency: 'INR',
    status: 'failed',
  });
  const failedCafeVerify = await fetch(`${baseUrl}/api/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: cafeOrder1.id,
      razorpay_order_id: rzpCafe1.order_id,
      razorpay_payment_id: 'pay_cafe_fail_1',
      razorpay_signature: signRazorpay(rzpCafe1.order_id, 'pay_cafe_fail_1'),
    }),
  });
  assert.equal(failedCafeVerify.status, 400);
  assert.equal((await dbService.getCafeOrderById(cafeOrder1.id)).paymentStatus, 'pending');

  // Amount mismatch on CAFE-* must be rejected (400)
  app.locals.fetchRazorpayPayment = async (id) => ({
    id,
    order_id: rzpCafe1.order_id,
    amount: 100,
    currency: 'INR',
    status: 'captured',
  });
  const amtMismatchVerify = await fetch(`${baseUrl}/api/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: cafeOrder1.id,
      razorpay_order_id: rzpCafe1.order_id,
      razorpay_payment_id: 'pay_cafe_amt_1',
      razorpay_signature: signRazorpay(rzpCafe1.order_id, 'pay_cafe_amt_1'),
    }),
  });
  assert.equal(amtMismatchVerify.status, 400);

  // Valid capture on CAFE-* succeeds
  const sharedPayId = 'pay_unique_shared_1';
  app.locals.fetchRazorpayPayment = async (id) => ({
    id,
    order_id: rzpCafe1.order_id,
    amount: cafeOrder1.totalAmount * 100,
    currency: 'INR',
    status: 'captured',
  });
  const okCafeVerify = await fetch(`${baseUrl}/api/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: cafeOrder1.id,
      razorpay_order_id: rzpCafe1.order_id,
      razorpay_payment_id: sharedPayId,
      razorpay_signature: signRazorpay(rzpCafe1.order_id, sharedPayId),
    }),
  });
  assert.equal(okCafeVerify.status, 200);
  assert.equal((await dbService.getCafeOrderById(cafeOrder1.id)).paymentStatus, 'paid');

  // Reusing same razorpayPaymentId on a second cafe order -> 409
  const cafeOrder2 = (
    await (
      await fetch(`${baseUrl}/api/cafe-orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Patron Two',
          customerPhone: '9876543211',
          items: [{ id: availableItem.id, qty: 1 }],
        }),
      })
    ).json()
  ).order;
  const rzpCafe2 = await (
    await fetch(`${baseUrl}/api/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: cafeOrder2.id }),
    })
  ).json();
  app.locals.fetchRazorpayPayment = async (id) => ({
    id,
    order_id: rzpCafe2.order_id,
    amount: cafeOrder2.totalAmount * 100,
    currency: 'INR',
    status: 'captured',
  });
  const replayCafeVerify = await fetch(`${baseUrl}/api/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: cafeOrder2.id,
      razorpay_order_id: rzpCafe2.order_id,
      razorpay_payment_id: sharedPayId,
      razorpay_signature: signRazorpay(rzpCafe2.order_id, sharedPayId),
    }),
  });
  assert.equal(replayCafeVerify.status, 409);

  // 4. POST /api/orders/:id/payment and /verify reject terminal statuses (409)
  const termOrder = (
    await (
      await fetch(`${baseUrl}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: tieredEventId,
          tier: 'Solo Pass',
          quantity: 1,
          idempotencyKey: 'sec-term-1',
        }),
      })
    ).json()
  ).order;
  await fetch(`${baseUrl}/api/orders/${termOrder.id}/abandon`, { method: 'POST' });

  const payAbandoned = await fetch(`${baseUrl}/api/orders/${termOrder.id}/payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ utr: '123456789012' }),
  });
  assert.equal(payAbandoned.status, 409);

  const verifyAbandoned = await fetch(`${baseUrl}/api/orders/${termOrder.id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ utr: '123456789012' }),
  });
  assert.equal(verifyAbandoned.status, 409);

  // 5. POST /api/orders: disallow TIER_MULTIPLIERS fallback on tiered event, strip PII on reuse, cap held seats
  const badTierRes = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventId: tieredEventId,
      tier: 'GA',
      quantity: 1,
    }),
  });
  assert.equal(badTierRes.status, 400);

  const ownerVisitorId = crypto.randomUUID();
  const piiOrderRes = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventId: tieredEventId,
      tier: 'Solo Pass',
      quantity: 1,
      customerPhone: '9988776655',
      customerEmail: 'alice@secret.test',
      idempotencyKey: 'sec-pii-key',
      tracking: { visitorId: ownerVisitorId, sessionId: 'ses-owner-1111-2222' },
    }),
  });
  assert.equal(piiOrderRes.status, 201);
  const piiOrder = (await piiOrderRes.json()).order;

  // Different / missing visitorId -> PII stripped
  const strangerReuse = await (
    await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventId: tieredEventId,
        tier: 'Solo Pass',
        quantity: 1,
        idempotencyKey: 'sec-pii-key',
      }),
    })
  ).json();
  assert.equal(strangerReuse.reused, true);
  assert.equal(strangerReuse.order.customerPhone, undefined);
  assert.equal(strangerReuse.order.customerEmail, undefined);
  assert.equal(strangerReuse.order.passCode, undefined);

  // Matching visitorId -> PII preserved
  const ownerReuse = await (
    await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventId: tieredEventId,
        tier: 'Solo Pass',
        quantity: 1,
        idempotencyKey: 'sec-pii-key',
        tracking: { visitorId: ownerVisitorId, sessionId: 'ses-owner-1111-2222' },
      }),
    })
  ).json();
  assert.equal(ownerReuse.reused, true);
  assert.equal(ownerReuse.order.customerEmail, 'alice@secret.test');

  // Seat-exhaustion cap (> 12 active awaiting_payment seats per visitor/IP -> 429)
  const capRes1 = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventId: tieredEventId,
      tier: 'Squad Pass (For Four)',
      quantity: 3, // 12 seats + 1 already held from piiOrder = 13 > 12
    }),
  });
  assert.equal(capRes1.status, 429);

  // 6. POST /api/ticket-analytics/purchase-match: 404 for nonexistent orderId
  const badMatch = await fetch(`${baseUrl}/api/ticket-analytics/purchase-match`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId: 'ORD-DOES-NOT-EXIST', marketing: true }),
  });
  assert.equal(badMatch.status, 404);

  const okMatch = await fetch(`${baseUrl}/api/ticket-analytics/purchase-match`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId: piiOrder.id, marketing: false }),
  });
  assert.equal(okMatch.status, 200);

  // 7. POST /api/bookings & POST /api/artists/register validation
  const badBookingNoContact = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Custom', hoursOrMonths: 1, rate: 500 }),
  });
  assert.equal(badBookingNoContact.status, 400);

  const badBookingZeroRate = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Custom',
      hoursOrMonths: 1,
      customerPhone: '9876543210',
      rate: 0,
    }),
  });
  assert.equal(badBookingZeroRate.status, 400);

  const okBooking = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      serviceId: 'space-grove',
      hoursOrMonths: 2,
      customerName: 'Booking Patron',
      customerPhone: '9876543210',
    }),
  });
  assert.equal(okBooking.status, 201);

  const badArtistEmail = await fetch(`${baseUrl}/api/artists/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Artist',
      phone: '9876543210',
      email: 'not-an-email',
      city: 'Bangalore',
      costPerEvent: 5000,
    }),
  });
  assert.equal(badArtistEmail.status, 400);

  const badArtistRate = await fetch(`${baseUrl}/api/artists/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Artist',
      phone: '9876543210',
      email: 'artist@example.com',
      city: 'Bangalore',
      costPerEvent: 0,
    }),
  });
  assert.equal(badArtistRate.status, 400);

  const nonDriveArtist = await fetch(`${baseUrl}/api/artists/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Non Drive Artist',
      phone: '9876543210',
      email: 'artist@example.com',
      city: 'Bangalore',
      costPerEvent: 5000,
      photoUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/',
      videoUrl: 'https://youtube.com/watch?v=sample123',
    }),
  });
  assert.equal(nonDriveArtist.status, 400);

  const okArtist = await fetch(`${baseUrl}/api/artists/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Valid Artist',
      phone: '9876543210',
      email: 'artist@example.com',
      city: 'Bangalore',
      costPerEvent: 5000,
      singerWithGuitarist: true,
      photoUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/',
      videoUrl: 'https://drive.google.com/file/d/1AbCDefGhIjKlMnOpQrStUvWxYz/view?usp=sharing',
      instagram: '@should_be_ignored',
    }),
  });
  assert.equal(okArtist.status, 201);
  const okArtistJson = await okArtist.json();
  assert.equal(okArtistJson.artist.displayName, 'Kesari Artist');
  assert.equal(okArtistJson.artist.singerWithGuitarist, true);
  assert.equal('name' in okArtistJson.artist, false);
  assert.equal('instagram' in okArtistJson.artist, false);
  assert.equal('phone' in okArtistJson.artist, false);
  assert.equal('email' in okArtistJson.artist, false);

  // 8. /api/events/:id/image: disallow image/svg+xml, allow raster image/png
  const svgImgRes = await fetch(`${baseUrl}/api/events/${svgEventId}/image`);
  assert.equal(svgImgRes.status, 404);

  const pngImgRes = await fetch(`${baseUrl}/api/events/${pngEventId}/image`);
  assert.equal(pngImgRes.status, 200);
  assert.equal(pngImgRes.headers.get('content-type'), 'image/png');

  // 9. /api/enquiries must reject anonymous enquiries without contact info, and save full contact data
  const anonEnqRes = await fetch(`${baseUrl}/api/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'organise_event',
      title: 'Live Gig · Grove Hall',
      detail: 'Stand-Up Comedy',
    }),
  });
  assert.equal(anonEnqRes.status, 400);

  const validOrgEnqRes = await fetch(`${baseUrl}/api/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'organise_event',
      title: 'Live Gig · Grove Hall (120 Seating / 30 Dance)',
      detail: 'Stand-Up Comedy & Storytelling Shows (Up to 120 guests)',
      customerName: 'Rohan Sharma',
      customerPhone: '9876543210',
      customerEmail: 'rohan@example.com',
      eventType: 'Live Gig',
      preferredDate: '2026-12-30',
      guestCount: 'Up to 120',
    }),
  });
  assert.equal(validOrgEnqRes.status, 201);
  const validOrgEnqJson = await validOrgEnqRes.json();
  assert.equal(validOrgEnqJson.enquiry.customerName, 'Rohan Sharma');
  assert.equal(validOrgEnqJson.enquiry.customerPhone, '9876543210');
  assert.equal(validOrgEnqJson.enquiry.customerEmail, 'rohan@example.com');
  assert.equal(validOrgEnqJson.enquiry.guestCount, 'Up to 120');

  // 10. Artist booking enquiry resolves artistId internally without leaking artist contact info publicly, and admin can assign artist
  const artistEnqRes = await fetch(`${baseUrl}/api/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'artist_booking',
      artistId: okArtistJson.artist.id,
      title: 'Book Artist: Kesari Artist (Live Band)',
      detail: 'Concert / Live Gig · 2026-12-31 · Mumbai',
      customerName: 'Event Client',
      customerPhone: '9876543210',
      customerEmail: 'client@example.com',
      eventType: 'Concert / Live Gig',
      preferredDate: '2026-12-31',
    }),
  });
  assert.equal(artistEnqRes.status, 201);
  const artistEnqJson = await artistEnqRes.json();
  assert.equal(artistEnqJson.enquiry.artistId, okArtistJson.artist.id);
  assert.equal('requestedArtistName' in artistEnqJson.enquiry, false);
  assert.equal('requestedArtistPhone' in artistEnqJson.enquiry, false);
  assert.equal(artistEnqJson.enquiry.title, 'Book Artist: Kesari Artist (Singer / Vocalist)');

  const adminLoginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: process.env.ADMIN_PASSWORD }),
  });
  assert.equal(adminLoginRes.status, 200);
  const adminToken = (await adminLoginRes.json()).token;

  const adminDataWithArtistEnqRes = await fetch(`${baseUrl}/api/admin/data`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const adminDataWithArtistEnqJson = await adminDataWithArtistEnqRes.json();
  const savedArtistEnq = adminDataWithArtistEnqJson.enquiries.find((e) => e.id === artistEnqJson.enquiry.id);
  assert.ok(savedArtistEnq);
  assert.equal(savedArtistEnq.requestedArtistName, 'Valid Artist');
  assert.equal(savedArtistEnq.requestedArtistPhone, '9876543210');

  const assignRes = await fetch(`${baseUrl}/api/admin/enquiries/${encodeURIComponent(artistEnqJson.enquiry.id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      assignedArtistId: okArtistJson.artist.id,
      assignmentStatus: 'confirmed',
    }),
  });
  assert.equal(assignRes.status, 200);
  const assignJson = await assignRes.json();
  assert.equal(assignJson.enquiry.assignedArtistId, okArtistJson.artist.id);
  assert.equal(assignJson.enquiry.assignedArtistName, 'Valid Artist');
  assert.equal(assignJson.enquiry.assignmentStatus, 'confirmed');
});
