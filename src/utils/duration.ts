/**
 * 演目の長さ・経過時刻（いずれも秒）の表示用ヘルパー
 */

export const DEFAULT_DURATION_SEC = 5 * 60;

/** 秒を「分」と「秒」に分ける */
export function splitDuration(totalSec: number): { minutes: number; seconds: number } {
    const safe = Math.max(0, Math.round(totalSec));
    return { minutes: Math.floor(safe / 60), seconds: safe % 60 };
}

/** 長さの表示: 300 → "5分", 270 → "4分30秒", 45 → "45秒", 3750 → "1時間2分30秒" */
export function formatDuration(totalSec: number): string {
    const safe = Math.max(0, Math.round(totalSec));
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    const s = safe % 60;
    const parts: string[] = [];
    if (h > 0) parts.push(`${h}時間`);
    if (m > 0) parts.push(`${m}分`);
    if (s > 0 || parts.length === 0) parts.push(`${s}秒`);
    return parts.join('');
}

/** 開始からの経過時刻の表示: 300 → "0:05", 270 → "0:04:30"（秒があるときだけ秒を出す） */
export function formatClock(totalSec: number): string {
    const safe = Math.max(0, Math.round(totalSec));
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    const s = safe % 60;
    const base = `${h}:${m.toString().padStart(2, '0')}`;
    return s > 0 ? `${base}:${s.toString().padStart(2, '0')}` : base;
}
