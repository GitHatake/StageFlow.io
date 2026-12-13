import type { StaffAssignments, StaffRole, Warning } from '../types';

export const STAFF_ROLES: { role: StaffRole; label: string }[] = [
    { role: 'sound', label: '音響' },
    { role: 'camera', label: 'カメラ' },
    { role: 'mc', label: 'MC' },
];

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
    sound: '音響',
    camera: 'カメラ',
    mc: 'MC',
};

/** 割り当てられている役割の担当者 ID（重複なし） */
export function staffMembers(staff: StaffAssignments | undefined, role: StaffRole): string[] {
    return [...new Set(staff?.[role] ?? [])];
}

export function hasAnyStaff(staff: StaffAssignments | undefined): boolean {
    return STAFF_ROLES.some(({ role }) => staffMembers(staff, role).length > 0);
}

/**
 * 読み込んだデータ・入力中のデータを保存用の形にそろえる。
 * 不明な役割・文字列以外の ID・重複・空の役割を取り除き、何も割り当てがなければ undefined。
 */
export function normalizeStaff(raw: unknown): StaffAssignments | undefined {
    if (typeof raw !== 'object' || raw === null) return undefined;
    const source = raw as Record<string, unknown>;
    const result: StaffAssignments = {};
    for (const { role } of STAFF_ROLES) {
        const ids = source[role];
        if (!Array.isArray(ids)) continue;
        const valid = [...new Set(ids.filter((id): id is string => typeof id === 'string' && id.length > 0))];
        if (valid.length > 0) result[role] = valid;
    }
    return Object.keys(result).length > 0 ? result : undefined;
}

/** 警告の説明文（「田中（連続出演）」の括弧内） */
export function describeWarning(warning: Warning): string {
    if (warning.kind === 'consecutive') return '連続出演';
    const role = STAFF_ROLE_LABELS[warning.role];
    if (warning.timing === 'before') return `出演直前に${role}`;
    if (warning.timing === 'after') return `出演直後に${role}`;
    return `出演中に${role}`;
}
