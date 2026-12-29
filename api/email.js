import { timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';
import { toNepali } from '../src/lib/nepali.js';

// Sends one "you have news" email. Only the database calls this (supabase/8_email_alerts.sql), with a shared password.
// Vercel settings needed: EMAIL_SECRET, GMAIL_USER and GMAIL_APP_PASSWORD.
const SITE = process.env.SITE_URL || 'https://creators-ghar.vercel.app';

const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
// Names and job titles are typed by strangers: one short line, and nothing in it turns into a link.
const plain = (text, most) => {
  const line = String(text ?? '').replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069\s]+/gu, ' ').trim();
  return (line.length > most ? `${line.slice(0, most - 1)}…` : line).replace(/https?:\/\/|www\./gi, '').replace(/([.@])(?=\S)/g, '$1\u2060');
};
const html = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function write({ lang, news }) {
  const t = (text) => (lang === 'ne' ? toNepali(text) : text);
  const items = news.slice(0, 10).map((n) => ({ title: plain(t(String(n.title ?? '')), 120), body: plain(t(String(n.body ?? '')), 200) }));
  const subject = news.length > 1 ? t('{n} new things on Creators Ghar').replace('{n}', news.length) : items[0].title;
  const link = `${SITE}/#me`, button = t('Open Creators Ghar'), why = t('You get this because you have an account on Creators Ghar. You can turn these emails off in your dashboard.');
  return {
    subject,
    text: `${items.map((n) => [n.title, n.body].filter(Boolean).join('\n')).join('\n\n')}\n\n${button}: ${link}\n\n${why}`,
    html: `<!doctype html><html lang="${lang === 'ne' ? 'ne' : 'en'}"><body style="margin:0;padding:24px 12px;background:#f3f0ea;color:#14181f;font:16px/1.6 Helvetica,Arial,sans-serif"><div style="max-width:520px;margin:0 auto;padding:28px;border-radius:14px;background:#fff"><p style="margin:0 0 20px;font:22px Georgia,serif">Creators <span style="color:#a8762c">Ghar</span></p>${items.map((n) => `<p style="margin:0 0 18px"><strong>${html(n.title)}</strong>${n.body ? `<br>${html(n.body)}` : ''}</p>`).join('')}<p style="margin:26px 0"><a href="${link}" style="display:inline-block;padding:13px 24px;border-radius:999px;background:#e9b872;color:#14181f;font-weight:bold;text-decoration:none">${html(button)}</a></p><p style="margin:0;color:#5d6470;font-size:13px">${html(why)}</p></div></body></html>`,
  };
}

export default async function handler(req, res) {
  const { EMAIL_SECRET, GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Not allowed' });
  if (!EMAIL_SECRET || !GMAIL_USER || !GMAIL_APP_PASSWORD) return res.status(503).json({ error: 'Not set up' });
  if (!same(req.headers.authorization || '', `Bearer ${EMAIL_SECRET.trim()}`)) return res.status(401).json({ error: 'Not allowed' });
  const { to, lang, news } = req.body || {};
  if (typeof to !== 'string' || !/^[^@\s,;<>"]+@[^@\s,;<>"]+$/.test(to) || !Array.isArray(news) || !news.length) return res.status(400).json({ error: 'Bad request' });

  // Google shows the app password in groups of four; the spaces are not part of it.
  const mail = nodemailer.createTransport({ host: process.env.SMTP_HOST || 'smtp.gmail.com', port: Number(process.env.SMTP_PORT || 465), secure: !process.env.SMTP_HOST, auth: { user: GMAIL_USER.trim(), pass: GMAIL_APP_PASSWORD.replace(/\s/g, '') }, connectionTimeout: 8000, socketTimeout: 12000 });
  try {
    await mail.sendMail({ from: { name: 'Creators Ghar', address: GMAIL_USER.trim() }, to: { name: '', address: to }, ...write({ lang, news }) });
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Email not sent:', error.code || error.message); // never the address
    return res.status(502).json({ error: 'Not sent' });
  } finally { mail.close(); }
}
