import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kesari-ta-real-'));
process.env.MONGODB_URI = '';
process.env.DATA_DIR = tmpDir;
process.env.KESARI_NO_LISTEN = '1';
process.env.ADMIN_PASSWORD = 'test-admin-pass-123';
process.env.META_PIXEL_ID = '123456789012345';
process.env.META_CAPI_ACCESS_TOKEN = 'test_capi_token_server_only';
process.env.META_TEST_EVENT_CODE = 'TEST599';
process.env.RAZORPAY_KEY_ID = 'rzp_test_local_123';
process.env.RAZORPAY_KEY_SECRET = 'test_rzp_secret_key';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret_key';

const { dbService, MAA_DA_LAADLA_OFFER_TIERS } = await import('../server/db.mjs');
const { app } = await import('../server/index.mjs');

function signRazorpayPayment(rzpOrderId, rzpPaymentId) {
  return crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${rzpOrderId}|${rzpPaymentId}`)
    .digest('hex');
}

function signWebhookPayload(rawBody) {
  return crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');
}

test('Real HTTP routes: all-in tiers (349/599/999), lookup failure stays pending, 599 Duo 2-seat callback+webhook idempotency, delayed sold-out capture, and /admin attribution', async (t) => {
  await dbService.init();

  const eventId = 'evt-1796712836132';
  await dbService.saveEvent(
    {
      id: eventId,
      title: 'Maa Da Laadla by Parminder Singh | Bangalore',
      category: 'Comedy',
      date: '2026-12-20',
      time: '17:00',
      venue: 'Kesari – The Memory Studio',
      basePrice: 349,
      allInPricing: true,
      tiers: MAA_DA_LAADLA_OFFER_TIERS,
      capacity: 10,
      sold: 0,
      isLive: true,
    },
    eventId
  );

  // Mock Razorpay order creation & Meta Graph CAPI HTTP calls
  let rzpOrderSeq = 0;
  app.locals.createRazorpayOrder = async ({ amount, currency, receipt, notes }) => {
    rzpOrderSeq += 1;
    return {
      id: `order_rzp_${rzpOrderSeq}`,
      amount,
      currency,
      receipt,
      notes,
      status: 'created',
    };
  };

  const metaCalls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('graph.facebook.com')) {
      metaCalls.push({ url: String(url), body: JSON.parse(String(init?.body || '{}')) });
      return new Response(JSON.stringify({ events_received: 1 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return originalFetch(url, init);
  };

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  t.after(async () => {
    globalThis.fetch = originalFetch;
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  // Verify temp DATA_DIR is used (nothing written to repo server/data)
  assert.equal(fs.existsSync(path.join(tmpDir, 'kesari_local.json')), true);

  const visitorId = 'vis-12345678-aaaa';
  const sessionId = 'ses-12345678-bbbb';

  // Consent + Analytics activity (strip payment fields)
  const prefRes = await originalFetch(`${baseUrl}/api/ticket-analytics/preference`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ visitorId, choice: 'ads' }),
  });
  assert.equal(prefRes.status, 200);

  const actRes = await originalFetch(`${baseUrl}/api/ticket-analytics/activity`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'ticket_button_click',
      visitorId,
      sessionId,
      page: `/event/${eventId}`,
      eventId,
      utmSource: 'meta',
      utmMedium: 'paid_social',
      utmCampaign: 'maa_da_laadla_bengaluru_20261220',
      utmContent: 'crimson_stage',
      upiId: 'never@store',
    }),
  });
  assert.equal(actRes.status, 202);

  // 1. Check all three all-in checkout totals: ₹349 (1 seat), ₹599 (2 seats), ₹999 (4 seats)
  const tierChecks = [
    { tier: 'Solo Pass', expectedTotal: 349, expectedSeats: 1 },
    { tier: 'Duo Pass (For Two)', expectedTotal: 599, expectedSeats: 2 },
    { tier: 'Squad Pass (For Four)', expectedTotal: 999, expectedSeats: 4 },
  ];

  for (const check of tierChecks) {
    const oRes = await originalFetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventId,
        tier: check.tier,
        quantity: 1,
        idempotencyKey: `chk-quote-${check.tier}`,
      }),
    });
    assert.equal(oRes.status, 201);
    const oJson = await oRes.json();
    assert.equal(oJson.order.totalAmount, check.expectedTotal);
    assert.equal(oJson.order.studioFee, 0);
    assert.equal(oJson.order.seatsCount, check.expectedSeats);

    const rzpRes = await originalFetch(`${baseUrl}/api/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: oJson.order.id }),
    });
    assert.equal(rzpRes.status, 201);
    const rzpJson = await rzpRes.json();
    assert.equal(rzpJson.amount, check.expectedTotal * 100);

    // Abandon these quote-check orders so seats are released cleanly
    const abRes = await originalFetch(`${baseUrl}/api/orders/${oJson.order.id}/abandon`, {
      method: 'POST',
    });
    assert.equal(abRes.status, 200);
  }
  assert.equal((await dbService.getEventById(eventId)).sold, 0);

  // 2. Create ₹599 Duo Pass order (reserves 2 seats)
  const duoOrderRes = await originalFetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'KesariTestBrowser/1.0' },
    body: JSON.stringify({
      eventId,
      tier: 'Duo Pass (For Two)',
      quantity: 1,
      idempotencyKey: 'chk-duo-599-main',
      tracking: {
        visitorId,
        sessionId,
        consent: 'ads',
        utmSource: 'meta',
        utmMedium: 'paid_social',
        utmCampaign: 'maa_da_laadla_bengaluru_20261220',
        utmContent: 'crimson_stage',
        fbp: 'fb.1.1700000000000.111222',
        fbc: 'fb.1.1700000000000.IwARcrimson',
      },
    }),
  });
  assert.equal(duoOrderRes.status, 201);
  const duoOrder = (await duoOrderRes.json()).order;
  assert.equal(duoOrder.totalAmount, 599);
  assert.equal(duoOrder.seatsCount, 2);
  assert.equal((await dbService.getEventById(eventId)).sold, 2);

  // Retry with same idempotencyKey -> returns same order, still 2 seats
  const duoRetryRes = await originalFetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventId,
      tier: 'Duo Pass (For Two)',
      quantity: 1,
      idempotencyKey: 'chk-duo-599-main',
    }),
  });
  assert.equal(duoRetryRes.status, 200);
  const duoRetryJson = await duoRetryRes.json();
  assert.equal(duoRetryJson.reused, true);
  assert.equal(duoRetryJson.order.id, duoOrder.id);
  assert.equal((await dbService.getEventById(eventId)).sold, 2);

  const rzpDuoRes = await originalFetch(`${baseUrl}/api/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId: duoOrder.id }),
  });
  const rzpDuo = await rzpDuoRes.json();
  assert.equal(rzpDuo.amount, 59900);

  // 3. Provider lookup failure MUST keep payment pending (NOT captured, 0 Meta Purchases)
  app.locals.fetchRazorpayPayment = async () => {
    throw new Error('Razorpay upstream timeout 504');
  };
  const sigDuo = signRazorpayPayment(rzpDuo.order_id, 'pay_duo_599_1');
  const failLookupRes = await originalFetch(`${baseUrl}/api/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: duoOrder.id,
      razorpay_order_id: rzpDuo.order_id,
      razorpay_payment_id: 'pay_duo_599_1',
      razorpay_signature: sigDuo,
    }),
  });
  assert.equal(failLookupRes.status, 202);
  const failLookupJson = await failLookupRes.json();
  assert.equal(failLookupJson.verified, false);
  assert.equal(failLookupJson.pending, true);
  assert.equal(failLookupJson.order.status, 'pending_verification');
  assert.equal(metaCalls.length, 0);

  // 4. Verified callback -> captures ₹599 order, then duplicate callback & duplicate webhook -> still 1 Meta Purchase
  app.locals.fetchRazorpayPayment = async (paymentId) => ({
    id: paymentId,
    order_id: rzpDuo.order_id,
    amount: 59900,
    currency: 'INR',
    status: 'captured',
  });
  const okVerifyRes = await originalFetch(`${baseUrl}/api/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: duoOrder.id,
      razorpay_order_id: rzpDuo.order_id,
      razorpay_payment_id: 'pay_duo_599_1',
      razorpay_signature: sigDuo,
    }),
  });
  assert.equal(okVerifyRes.status, 200);
  const okVerifyJson = await okVerifyRes.json();
  assert.equal(okVerifyJson.verified, true);
  assert.equal(okVerifyJson.order.status, 'confirmed');
  assert.equal(okVerifyJson.order.paymentStatus, 'captured');

  // Allow background flushMetaPurchases to settle
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(metaCalls.length, 1);
  assert.equal(metaCalls[0].body.data[0].event_id, `kesari-purchase-${duoOrder.id}`);
  assert.equal(metaCalls[0].body.data[0].custom_data.value, 599);
  assert.equal(metaCalls[0].body.data[0].custom_data.currency, 'INR');
  assert.equal(metaCalls[0].body.data[0].custom_data.num_items, 2);

  // Duplicate callback + signed webhook
  const dupCbRes = await originalFetch(`${baseUrl}/api/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: duoOrder.id,
      razorpay_order_id: rzpDuo.order_id,
      razorpay_payment_id: 'pay_duo_599_1',
      razorpay_signature: sigDuo,
    }),
  });
  assert.equal(dupCbRes.status, 200);

  const whPayload = JSON.stringify({
    event: 'payment.captured',
    payload: {
      payment: {
        entity: {
          id: 'pay_duo_599_1',
          order_id: rzpDuo.order_id,
          amount: 59900,
          currency: 'INR',
          status: 'captured',
          notes: { backendOrderId: duoOrder.id },
        },
      },
    },
  });
  const whRes = await originalFetch(`${baseUrl}/api/payments/razorpay/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': signWebhookPayload(whPayload),
    },
    body: whPayload,
  });
  assert.equal(whRes.status, 200);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(metaCalls.length, 1);

  // 5. Reverse order: Webhook first, then Callback (Ivory Editorial poster)
  const ivoryRes = await originalFetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'KesariTestBrowser/1.0' },
    body: JSON.stringify({
      eventId,
      tier: 'Solo Pass',
      quantity: 1,
      idempotencyKey: 'chk-ivory-wh-first',
      tracking: {
        visitorId,
        sessionId: 'ses-12345678-ivory',
        consent: 'ads',
        utmSource: 'meta',
        utmMedium: 'paid_social',
        utmCampaign: 'maa_da_laadla_bengaluru_20261220',
        utmContent: 'ivory_editorial',
        fbp: 'fb.1.1700000000000.333444',
      },
    }),
  });
  const ivoryOrder = (await ivoryRes.json()).order;
  const rzpIvory = await (
    await originalFetch(`${baseUrl}/api/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: ivoryOrder.id }),
    })
  ).json();

  const ivoryWh = JSON.stringify({
    event: 'payment.captured',
    payload: {
      payment: {
        entity: {
          id: 'pay_ivory_349_1',
          order_id: rzpIvory.order_id,
          amount: 34900,
          currency: 'INR',
          status: 'captured',
          notes: { backendOrderId: ivoryOrder.id },
        },
      },
    },
  });
  const ivoryWhRes = await originalFetch(`${baseUrl}/api/payments/razorpay/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': signWebhookPayload(ivoryWh),
    },
    body: ivoryWh,
  });
  assert.equal(ivoryWhRes.status, 200);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(metaCalls.length, 2);

  // Subsequent callback returns verified: true without duplicating Meta Purchase
  const ivoryCbRes = await originalFetch(`${baseUrl}/api/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: ivoryOrder.id,
      razorpay_order_id: rzpIvory.order_id,
      razorpay_payment_id: 'pay_ivory_349_1',
      razorpay_signature: signRazorpayPayment(rzpIvory.order_id, 'pay_ivory_349_1'),
    }),
  });
  assert.equal(ivoryCbRes.status, 200);
  assert.equal((await ivoryCbRes.json()).verified, true);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(metaCalls.length, 2);

  // 6. Delayed capture after seats are released AND event is sold out
  // Currently sold = 3 (2 Duo + 1 Ivory), capacity = 10 -> 7 remaining
  const delayedRes = await originalFetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventId,
      tier: 'Duo Pass (For Two)',
      quantity: 1,
      idempotencyKey: 'chk-delayed-soldout',
    }),
  });
  const delayedOrder = (await delayedRes.json()).order;
  const rzpDelayed = await (
    await originalFetch(`${baseUrl}/api/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: delayedOrder.id }),
    })
  ).json();
  // Abandon so 2 seats are released (back to sold = 3)
  await originalFetch(`${baseUrl}/api/orders/${delayedOrder.id}/abandon`, { method: 'POST' });
  assert.equal((await dbService.getEventById(eventId)).sold, 3);

  // Sell out remaining 7 seats (Squad 4 + Duo 2 + Solo 1 = 7)
  for (const [idx, tier] of ['Squad Pass (For Four)', 'Duo Pass (For Two)', 'Solo Pass'].entries()) {
    const r = await originalFetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId, tier, quantity: 1, idempotencyKey: `chk-sellout-${idx}` }),
    });
    assert.equal(r.status, 201);
  }
  assert.equal((await dbService.getEventById(eventId)).sold, 10);

  // Now delayed webhook arrives for the abandoned order while event is sold out
  const delayedWh = JSON.stringify({
    event: 'payment.captured',
    payload: {
      payment: {
        entity: {
          id: 'pay_delayed_599',
          order_id: rzpDelayed.order_id,
          amount: 59900,
          currency: 'INR',
          status: 'captured',
          notes: { backendOrderId: delayedOrder.id },
        },
      },
    },
  });
  const delayedWhRes = await originalFetch(`${baseUrl}/api/payments/razorpay/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': signWebhookPayload(delayedWh),
    },
    body: delayedWh,
  });
  assert.equal(delayedWhRes.status, 200);
  const delayedAfter = await dbService.getOrderById(delayedOrder.id);
  assert.equal(delayedAfter.status, 'confirmed');
  assert.equal(delayedAfter.paymentStatus, 'captured');
  assert.equal(delayedAfter.oversoldAfterRelease, true);
  assert.equal(delayedAfter.seatsReallocationNeeded, true);

  // 7. Verify /api/admin/ticket-analytics poster attribution (Crimson vs Ivory)
  const loginRes = await originalFetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: process.env.ADMIN_PASSWORD }),
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();

  const adminAnalyticsRes = await originalFetch(
    `${baseUrl}/api/admin/ticket-analytics?days=7&eventId=${eventId}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  assert.equal(adminAnalyticsRes.status, 200);
  const adminData = await adminAnalyticsRes.json();
  const crimson = adminData.variants.find((v) => v.variant === 'crimson_stage');
  const ivory = adminData.variants.find((v) => v.variant === 'ivory_editorial');
  assert.equal(crimson.paidOrders, 1);
  assert.equal(crimson.tickets, 2);
  assert.equal(crimson.revenueInr, 599);
  assert.equal(ivory.paidOrders, 1);
  assert.equal(ivory.tickets, 1);
  assert.equal(ivory.revenueInr, 349);
});
