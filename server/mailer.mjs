import nodemailer from 'nodemailer';
import QRCode from 'qrcode';

let cachedTransporter = null;

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isEmail(val) {
  return typeof val === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}

function getAdminEmail() {
  return (
    process.env.SMTP_ADMIN_NOTIFY_EMAIL ||
    process.env.SMTP_FROM_EMAIL ||
    'ceo@thekesari.com'
  );
}

function formatINR(n) {
  const num = Number(n) || 0;
  return `₹${num.toLocaleString('en-IN')}`;
}

export function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS,
  );
}

export function getMailer() {
  if (!isSmtpConfigured()) return null;
  if (cachedTransporter) return cachedTransporter;

  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return cachedTransporter;
}

export async function sendStudioEmail({ to, subject, text, html, replyTo, attachments }) {
  const transporter = getMailer();
  if (!transporter) {
    return { ok: false, skipped: true, reason: 'SMTP not configured' };
  }
  if (!isEmail(to)) {
    return { ok: false, skipped: true, reason: 'Invalid recipient email' };
  }

  const fromEmail = process.env.SMTP_FROM_EMAIL || 'ceo@thekesari.com';
  const fromName = process.env.SMTP_FROM_NAME || 'Kesari - The Memory Studio';

  const info = await transporter.sendMail({
    from: `"${fromName}" <${fromEmail}>`,
    to: to.trim(),
    subject,
    text,
    html,
    ...(replyTo && isEmail(replyTo) ? { replyTo: replyTo.trim() } : {}),
    ...(Array.isArray(attachments) && attachments.length > 0 ? { attachments } : {}),
  });

  return { ok: true, messageId: info.messageId };
}

function wrapEmailLayout({ eyebrow, title, bodyHtml }) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#050507;font-family:Arial,Helvetica,sans-serif;color:#f4f5f8;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#050507;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background:#0b0c10;border:1px solid #262932;border-radius:20px;overflow:hidden;">
            <tr>
              <td style="padding:22px 24px 16px;border-bottom:1px solid #1e2028;">
                <div style="font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#d8ff48;">${esc(eyebrow)}</div>
                <h1 style="margin:6px 0 0;font-size:21px;line-height:1.25;color:#ffffff;">${esc(title)}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 24px;font-size:13px;line-height:1.55;color:#d4d7de;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 24px;border-top:1px solid #1e2028;font-size:11px;color:#8e93a0;text-align:center;">
                Kesari – The Memory Studio · #33, 60 Feet Road, Koramangala, Bengaluru<br/>
                Call / WhatsApp: +91 77605 39955 · <a href="https://thekesari.com" style="color:#d8ff48;text-decoration:none;">thekesari.com</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildDetailsRows(pairs) {
  const rows = pairs
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(
      ([k, v]) => `
        <tr>
          <td style="padding:6px 0;color:#8e93a0;font-size:12px;width:38%;vertical-align:top;">${esc(k)}</td>
          <td style="padding:6px 0;color:#ffffff;font-size:12px;font-weight:600;vertical-align:top;">${esc(v)}</td>
        </tr>`,
    )
    .join('');
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:12px 0;background:#12141b;border:1px solid #22252f;border-radius:12px;padding:12px 14px;">${rows}</table>`;
}

export async function sendTicketConfirmationEmail(order) {
  if (!order || !isSmtpConfigured()) return;
  const passCode = order.reference || order.orderCode || order.id;
  const qrPayload = JSON.stringify({
    code: passCode,
    orderId: order.id,
    event: order.eventTitle,
    qty: order.quantity,
    tier: order.tier,
  });

  let qrAttachment = null;
  try {
    const pngBuffer = await QRCode.toBuffer(qrPayload, {
      type: 'png',
      width: 260,
      margin: 2,
      color: { dark: '#07070A', light: '#FFFFFF' },
    });
    qrAttachment = {
      filename: `${passCode}-qr.png`,
      content: pngBuffer,
      cid: 'kesari-pass-qr',
      contentType: 'image/png',
    };
  } catch (err) {
    console.warn('[Mailer] QR generation skipped:', err.message);
  }

  const detailsHtml = buildDetailsRows([
    ['Pass Code', passCode],
    ['Event', order.eventTitle],
    ['Name', order.customerName],
    ['Phone', order.customerPhone],
    ['Tier & Qty', `${order.quantity}× ${order.tier}`],
    ['Total Paid', formatINR(order.totalAmount)],
    ['Payment Ref', order.utr || 'Confirmed'],
  ]);

  const qrBlock = qrAttachment
    ? `<div style="text-align:center;margin:16px 0 8px;">
         <div style="display:inline-block;padding:10px;background:#ffffff;border-radius:14px;">
           <img src="cid:kesari-pass-qr" alt="Ticket QR Code" width="180" height="180" style="display:block;"/>
         </div>
         <p style="margin:8px 0 0;font-size:11px;color:#8e93a0;">Show this QR pass at the Kesari Studio entrance.</p>
       </div>`
    : '';

  const html = wrapEmailLayout({
    eyebrow: 'Booking Confirmed · QR Pass',
    title: order.eventTitle || 'Your Kesari Event Pass',
    bodyHtml: `<p style="margin:0 0 10px;">Hi ${esc(order.customerName || 'Guest')}, your tickets are confirmed!</p>${qrBlock}${detailsHtml}`,
  });

  const text = `Kesari Studio - Booking Confirmed!\nPass Code: ${passCode}\nEvent: ${order.eventTitle}\nName: ${order.customerName}\nPhone: ${order.customerPhone}\nTickets: ${order.quantity}x ${order.tier}\nTotal Paid: ${formatINR(order.totalAmount)}`;

  const tasks = [];
  if (isEmail(order.customerEmail)) {
    tasks.push(
      sendStudioEmail({
        to: order.customerEmail,
        subject: `Confirmed: ${order.eventTitle} · Pass #${passCode}`,
        text,
        html,
        attachments: qrAttachment ? [qrAttachment] : [],
      }).catch((e) => console.warn('[Mailer] Ticket customer email failed:', e.message)),
    );
  }

  tasks.push(
    sendStudioEmail({
      to: getAdminEmail(),
      subject: `[Ticket Sold] ${order.eventTitle} · ${order.quantity}x (${formatINR(order.totalAmount)})`,
      text,
      html,
      replyTo: order.customerEmail,
      attachments: qrAttachment ? [qrAttachment] : [],
    }).catch((e) => console.warn('[Mailer] Ticket admin email failed:', e.message)),
  );

  await Promise.all(tasks);
}

export async function sendEnquiryEmails(enquiry) {
  if (!enquiry || !isSmtpConfigured()) return;

  const typeLabel =
    enquiry.type === 'corporate_callback'
      ? 'Corporate Callback Request'
      : enquiry.type === 'space'
        ? 'Venue / Space Rental Enquiry'
        : enquiry.type === 'organise_event'
          ? 'Organise Event / Venue Enquiry'
          : enquiry.type === 'artist_booking'
            ? 'Book Artist Enquiry'
            : enquiry.type === 'contact'
              ? 'Contact Page Enquiry'
              : enquiry.type === 'gift' || enquiry.type === 'hamper' || enquiry.type === 'custom_gift_hamper'
                ? 'Gift Hamper Enquiry'
                : enquiry.type || 'Venue Enquiry';

  const sharedFieldPairs = [
    ['Reference', enquiry.bookingCode || enquiry.id],
    ['Type', typeLabel],
    ['Name', enquiry.customerName],
    ['Phone', enquiry.customerPhone],
    ['Email', enquiry.customerEmail],
    ['Event / Space', enquiry.eventType || (enquiry.type === 'artist_booking' ? 'Artist Booking' : enquiry.title)],
    ...(enquiry.type === 'artist_booking'
      ? [['Artist Ref', enquiry.artistId]]
      : [['Title', enquiry.title]]),
    ['Preferred Date', enquiry.preferredDate],
    ['Guests', enquiry.guestCount],
    ['Budget / Price', enquiry.budget],
    ['Quantity / Tier', enquiry.quantityTier],
    ['Company / Occasion', enquiry.companyOrOccasion],
    ['Message / Query', enquiry.detail || enquiry.notes],
  ];

  const adminOnlyPairs = [
    ...(enquiry.type === 'artist_booking' ? [['Title', enquiry.title]] : []),
    ['Requested Artist', enquiry.requestedArtistName],
    ['Artist Phone', enquiry.requestedArtistPhone],
    ['Artist City', enquiry.requestedArtistCity],
    [
      'Artist Min Fee',
      enquiry.requestedArtistFee ? formatINR(enquiry.requestedArtistFee) : undefined,
    ],
    ['Artist Sample', enquiry.requestedArtistVideoUrl],
  ];

  const adminDetailsHtml = buildDetailsRows([...sharedFieldPairs, ...adminOnlyPairs]);
  const customerDetailsHtml = buildDetailsRows(sharedFieldPairs);
  const phoneDigits = String(enquiry.customerPhone || '').replace(/\D/g, '').slice(-10);
  const artistPhoneDigits = String(enquiry.requestedArtistPhone || '').replace(/\D/g, '').slice(-10);
  const actionLinksHtml =
    phoneDigits.length === 10 || artistPhoneDigits.length === 10
      ? `<div style="margin-top:14px;">
           ${phoneDigits.length === 10 ? `<a href="tel:+91${phoneDigits}" style="display:inline-block;padding:9px 16px;background:#d8ff48;color:#050507;font-size:12px;font-weight:700;border-radius:999px;text-decoration:none;margin-right:8px;">Call Client +91 ${phoneDigits}</a>` : ''}
           ${phoneDigits.length === 10 ? `<a href="https://wa.me/91${phoneDigits}" style="display:inline-block;padding:9px 16px;background:#25d366;color:#050507;font-size:12px;font-weight:700;border-radius:999px;text-decoration:none;margin-right:8px;">WhatsApp Client</a>` : ''}
           ${artistPhoneDigits.length === 10 ? `<a href="https://wa.me/91${artistPhoneDigits}" style="display:inline-block;padding:9px 16px;background:#ffffff;color:#050507;font-size:12px;font-weight:700;border-radius:999px;text-decoration:none;">WhatsApp Artist (${esc(enquiry.requestedArtistName || 'Artist')})</a>` : ''}
         </div>`
      : '';

  // 1. Admin notification email
  const adminHtml = wrapEmailLayout({
    eyebrow: `New ${typeLabel}`,
    title: enquiry.title || typeLabel,
    bodyHtml: `<p style="margin:0 0 8px;">A new enquiry was submitted on thekesari.com:</p>${adminDetailsHtml}${actionLinksHtml}`,
  });
  const adminText = [
    `New ${typeLabel}`,
    ...[...sharedFieldPairs, ...adminOnlyPairs]
      .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
      .map(([k, v]) => `${k}: ${v}`),
  ].join('\n');

  const tasks = [
    sendStudioEmail({
      to: getAdminEmail(),
      subject: `[${typeLabel}] ${enquiry.requestedArtistName ? `${enquiry.requestedArtistName} · ` : ''}${enquiry.customerPhone || enquiry.customerName} (#${enquiry.bookingCode || enquiry.id})`,
      text: adminText,
      html: adminHtml,
      replyTo: enquiry.customerEmail,
    }).catch((e) => console.warn('[Mailer] Enquiry admin email failed:', e.message)),
  ];

  // 2. Customer confirmation email (never leaks private artist identity)
  if (isEmail(enquiry.customerEmail)) {
    const custHtml = wrapEmailLayout({
      eyebrow: 'Enquiry Received',
      title: `Thanks, ${enquiry.customerName || 'there'}!`,
      bodyHtml: `<p style="margin:0 0 10px;">We've received your ${esc(typeLabel.toLowerCase())} at Kesari – The Memory Studio. Our team will reach out shortly with availability and final pricing.</p>${customerDetailsHtml}`,
    });
    const custText = `Hi ${enquiry.customerName || 'Guest'},\nWe received your ${typeLabel} (Ref: ${enquiry.bookingCode || enquiry.id}). Our team will reach out shortly.\nCall/WhatsApp: +91 77605 39955`;

    tasks.push(
      sendStudioEmail({
        to: enquiry.customerEmail,
        subject: `Enquiry Received · #${enquiry.bookingCode || enquiry.id} | Kesari Studio`,
        text: custText,
        html: custHtml,
      }).catch((e) => console.warn('[Mailer] Enquiry customer email failed:', e.message)),
    );
  }

  await Promise.all(tasks);
}

export async function sendServiceBookingEmails(booking) {
  if (!booking || !isSmtpConfigured()) return;

  const code = booking.bookingCode || booking.id;
  let qrAttachment = null;
  try {
    const pngBuffer = await QRCode.toBuffer(
      JSON.stringify({ code, kind: booking.kind, title: booking.title }),
      { type: 'png', width: 240, margin: 2, color: { dark: '#07070A', light: '#FFFFFF' } },
    );
    qrAttachment = {
      filename: `${code}-qr.png`,
      content: pngBuffer,
      cid: 'kesari-booking-qr',
      contentType: 'image/png',
    };
  } catch (err) {
    console.warn('[Mailer] Booking QR generation skipped:', err.message);
  }

  const detailsHtml = buildDetailsRows([
    ['Booking Code', code],
    ['Service', booking.title],
    ['Type', booking.kind],
    ['Details', booking.detail],
    ['Total', formatINR(booking.totalPaid)],
    ['Name', booking.customerName],
    ['Phone', booking.customerPhone],
    ['Status', booking.status],
  ]);

  const qrBlock = qrAttachment
    ? `<div style="text-align:center;margin:14px 0 8px;">
         <div style="display:inline-block;padding:10px;background:#ffffff;border-radius:14px;">
           <img src="cid:kesari-booking-qr" alt="Booking QR Code" width="160" height="160" style="display:block;"/>
         </div>
       </div>`
    : '';

  const html = wrapEmailLayout({
    eyebrow: 'Service Booking · Confirmation',
    title: booking.title || 'Kesari Studio Booking',
    bodyHtml: `<p style="margin:0 0 8px;">Your booking reference is <strong>#${esc(code)}</strong>.</p>${qrBlock}${detailsHtml}`,
  });

  const text = `Kesari Studio Booking #${code}\nService: ${booking.title}\nDetails: ${booking.detail}\nTotal: ${formatINR(booking.totalPaid)}\nName: ${booking.customerName}\nPhone: ${booking.customerPhone}`;

  const tasks = [
    sendStudioEmail({
      to: getAdminEmail(),
      subject: `[Booking] ${booking.title} · #${code}`,
      text,
      html,
      replyTo: booking.customerEmail,
      attachments: qrAttachment ? [qrAttachment] : [],
    }).catch((e) => console.warn('[Mailer] Booking admin email failed:', e.message)),
  ];

  if (isEmail(booking.customerEmail)) {
    tasks.push(
      sendStudioEmail({
        to: booking.customerEmail,
        subject: `Booking Confirmation: ${booking.title} · #${code}`,
        text,
        html,
        attachments: qrAttachment ? [qrAttachment] : [],
      }).catch((e) => console.warn('[Mailer] Booking customer email failed:', e.message)),
    );
  }

  await Promise.all(tasks);
}

export async function sendCafeOrderPaidEmail(order) {
  if (!order || !isSmtpConfigured()) return;

  const itemsList = (order.items || [])
    .map((it) => `${it.qty}× ${it.name} (${formatINR(it.itemTotal)})`)
    .join(', ');

  const detailsHtml = buildDetailsRows([
    ['Order Code', order.orderCode],
    ['Guest', order.customerName],
    ['Phone', order.customerPhone],
    ['Table / Seating', order.seatingLocation || '—'],
    ['Slot', order.slotLabel || 'ASAP'],
    ['Items', itemsList],
    ['Note', order.specialNote],
    ['Total Paid', formatINR(order.totalAmount)],
    ['Razorpay Pay ID', order.razorpayPaymentId || '—'],
  ]);

  const html = wrapEmailLayout({
    eyebrow: 'Cafe Order Paid',
    title: `Order #${order.orderCode}`,
    bodyHtml: `<p style="margin:0 0 8px;">New paid cafe order received:</p>${detailsHtml}`,
  });

  await sendStudioEmail({
    to: getAdminEmail(),
    subject: `[Cafe Order #${order.orderCode}] ${formatINR(order.totalAmount)} · ${order.customerName}`,
    text: `Cafe Order #${order.orderCode}\n${order.customerName} (${order.customerPhone})\nItems: ${itemsList}\nTotal: ${formatINR(order.totalAmount)}`,
    html,
  }).catch((e) => console.warn('[Mailer] Cafe order email failed:', e.message));
}
