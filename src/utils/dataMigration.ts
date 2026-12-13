import type { Performance } from '../types';
import { DEFAULT_DURATION_SEC } from './duration';
import { normalizeStaff } from './staffRoles';

/**
 * 保存データ・読み込みファイルの演目を現在の形式にそろえる。
 *
 * 旧形式は長さを `duration`（分）で持っていたため、`durationSec`（秒）に変換する。
 * 役割（staff）は不正な値を取り除く。それ以外の項目は従来どおりそのまま引き継ぐ。
 */
export function normalizePerformance(raw: unknown): Performance {
    const source = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
    const { duration: legacyMinutes, ...rest } = source;
    return {
        ...(rest as unknown as Performance),
        durationSec: resolveDurationSec(source.durationSec, legacyMinutes),
        staff: normalizeStaff(source.staff),
    };
}

export function normalizePerformances(raw: unknown): Performance[] {
    return Array.isArray(raw) ? raw.map(normalizePerformance) : [];
}

function resolveDurationSec(durationSec: unknown, legacyMinutes: unknown): number {
    if (isPositiveNumber(durationSec)) return Math.round(durationSec);
    if (isPositiveNumber(legacyMinutes)) return Math.round(legacyMinutes * 60);
    return DEFAULT_DURATION_SEC;
}

function isPositiveNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value > 0;
}
