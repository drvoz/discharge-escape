import { PHASES } from './scenario.js';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const $ = (sel, root = document) => root.querySelector(sel);
export const money = (n) => `$${Number(n || 0).toFixed(2)}`;

/** Replace a node's HTML only when it changed (keeps focus/typing elsewhere intact). */
export function patch(el, html) {
  if (!el) return;
  if (el.__html !== html) {
    el.__html = html;
    el.innerHTML = html;
  }
}

export const phaseIndex = (id) => PHASES.findIndex((p) => p.id === id);
export const phaseById = (id) => PHASES.find((p) => p.id === id) || PHASES[0];

export function countdown(session) {
  const p = phaseById(session?.phase);
  if (!p.minutes) return { text: '', over: false };
  const left = Math.round((session.phaseStartedAt + p.minutes * 60000 - Date.now()) / 1000);
  const over = left <= 0;
  const a = Math.abs(left);
  return { text: `${over ? '+' : ''}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`, over };
}

/** Run fn every second while mounted; returns stop(). */
export function ticker(fn) {
  fn();
  const id = setInterval(fn, 1000);
  return () => clearInterval(id);
}

export function header(subtitle = '') {
  return `<header class="topbar">
    <a class="brand" href="#/"><span class="eyebrow">UICOMP · EQUIMED</span><span class="brand-title">Erica&#39;s Interactive</span></a>
    <div class="topbar-right">${subtitle}</div>
  </header>`;
}

export function genCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 5 }, () => A[Math.floor(Math.random() * A.length)]).join('');
}

export function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

export function riskClass(r) {
  return r >= 55 ? 'bad' : r >= 30 ? 'warn' : 'good';
}

export const FLAG_LABEL = {
  unsafe: 'Unsafe choice',
  jobLost: 'Job lost',
  missedFollowUp: 'No 7-day follow-up',
};
