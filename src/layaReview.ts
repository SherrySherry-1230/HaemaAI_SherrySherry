import type { LayaTag, LayaVerdict } from './types/jjum.ts';

export function isLayaReviewText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '' && value.length <= 500;
}

function validTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const parts = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!parts || !Number.isFinite(Date.parse(value))) return false;
  const [, year, month, day, hour, minute, second, zone] = parts;
  const date = new Date(0);
  date.setUTCFullYear(Number(year), Number(month) - 1, Number(day));
  if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() !== Number(month) - 1
    || date.getUTCDate() !== Number(day) || Number(hour) > 23 || Number(minute) > 59
    || Number(second) > 59) return false;
  return zone === 'Z' || (Number(zone.slice(1, 3)) <= 23 && Number(zone.slice(4)) <= 59);
}

function isVerdict(value: unknown): value is LayaVerdict {
  return value === '정상' || value === '이상함' || value === '정보 부족';
}

export function isLayaTag(value: unknown): value is LayaTag {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const tag = value as Record<string, unknown>;
  if (!isLayaReviewText(tag.reason) || !validTimestamp(tag.timestamp)) return false;
  if (tag.state === 'reviewed') return isVerdict(tag.verdict);
  return (tag.state === 'pending' || tag.state === 'failed') && !Object.hasOwn(tag, 'verdict');
}

/** 같은 순간을 한국 시간의 날짜·시각과 명시적인 시간대로 표시한다. */
function reviewTimestamp(now: number): string {
  return new Date(now + 9 * 60 * 60 * 1_000).toISOString().replace(/Z$/, '+09:00');
}

export function pendingLayaTag(now: number, reason = 'The memory has changed and needs another review.'): LayaTag {
  if (!Number.isFinite(now) || now < 0 || !isLayaReviewText(reason)) {
    throw new Error('Invalid Laya review timestamp or reason');
  }
  return { state: 'pending', reason, timestamp: reviewTimestamp(now) };
}
