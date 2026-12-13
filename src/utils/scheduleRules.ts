import type {
    Block,
    Member,
    MemberTimeline,
    Performance,
    PerformanceWithTime,
    StaffRole,
    StaffWarning,
    Warning,
} from '../types';
import { STAFF_ROLES, staffMembers } from './staffRoles';

/**
 * 出演順のルール
 *
 * - 同じメンバーが「隣り合う2つのチーム演目」に続けて出演すると警告（連続出演）
 * - 自分が出演する演目の直前・直後の演目で役割（音響・カメラ・MC）を担当すると警告。
 *   自分が出演する演目そのものの役割も警告（出演中）
 * - 間に休憩を挟めば連続・直前直後とはみなさない（休憩は区切りとして扱い、休憩のメンバー設定は判定に使わない）
 */

function uniqueIds(ids: readonly string[]): string[] {
    return [...new Set(ids)];
}

/** 隣り合う2つの項目で、続けて出演するメンバーの ID（どちらかが休憩なら空） */
export function findConsecutiveMembers(prev: Performance, next: Performance): string[] {
    if (prev.type !== 'team' || next.type !== 'team') return [];
    const prevMembers = new Set(prev.memberIds);
    return uniqueIds(next.memberIds).filter((id) => prevMembers.has(id));
}

interface StaffConflict {
    memberId: string;
    role: StaffRole;
    rolePerformanceId: string;
    ownPerformanceId: string;
    timing: 'before' | 'after';
}

/** 隣り合う2つのチーム演目で、出演の直前・直後に役割を担当するメンバー（どちらかが休憩なら空） */
export function findStaffConflicts(prev: Performance, next: Performance): StaffConflict[] {
    if (prev.type !== 'team' || next.type !== 'team') return [];
    const conflicts: StaffConflict[] = [];
    for (const { role } of STAFF_ROLES) {
        // prev で役割 → next で出演: 出演の直前に役割
        for (const memberId of staffMembers(prev.staff, role)) {
            if (next.memberIds.includes(memberId)) {
                conflicts.push({ memberId, role, rolePerformanceId: prev.id, ownPerformanceId: next.id, timing: 'before' });
            }
        }
        // prev で出演 → next で役割: 出演の直後に役割
        for (const memberId of staffMembers(next.staff, role)) {
            if (prev.memberIds.includes(memberId)) {
                conflicts.push({ memberId, role, rolePerformanceId: next.id, ownPerformanceId: prev.id, timing: 'after' });
            }
        }
    }
    return conflicts;
}

/** prev の直後に next を置いたときに発生する警告の数（自動調整の評価に使う） */
export function adjacencyCost(prev: Performance, next: Performance): number {
    return findConsecutiveMembers(prev, next).length + findStaffConflicts(prev, next).length;
}

/**
 * 各演目に警告を付ける。performances は出演順に並んでいること（calculateTimes の戻り値）。
 * 連続出演の警告は、2つ目の演目の側に付ける。
 */
export function checkWarnings(performances: PerformanceWithTime[], members: Member[]): PerformanceWithTime[] {
    const memberNames = new Map(members.map((m) => [m.id, m.name]));
    const nameOf = (memberId: string) => memberNames.get(memberId) || '不明なメンバー';
    const toStaffWarning = (c: StaffConflict): StaffWarning => ({
        kind: 'staff',
        performanceId: c.rolePerformanceId,
        memberId: c.memberId,
        memberName: nameOf(c.memberId),
        role: c.role,
        timing: c.timing,
        ownPerformanceId: c.ownPerformanceId,
    });

    return performances.map((perf, index) => {
        const prev = index > 0 ? performances[index - 1] : null;
        const next = index < performances.length - 1 ? performances[index + 1] : null;
        const warnings: Warning[] = [];

        if (prev) {
            for (const memberId of findConsecutiveMembers(prev, perf)) {
                warnings.push({
                    kind: 'consecutive',
                    performanceId: perf.id,
                    memberId,
                    memberName: nameOf(memberId),
                    previousPerformanceId: prev.id,
                });
            }
        }

        // 役割の警告は、役割を担当する演目の側に付ける
        if (perf.type === 'team') {
            for (const { role } of STAFF_ROLES) {
                for (const memberId of staffMembers(perf.staff, role)) {
                    if (perf.memberIds.includes(memberId)) {
                        warnings.push({
                            kind: 'staff',
                            performanceId: perf.id,
                            memberId,
                            memberName: nameOf(memberId),
                            role,
                            timing: 'same',
                            ownPerformanceId: perf.id,
                        });
                    }
                }
            }
        }
        const adjacentConflicts = [
            ...(prev ? findStaffConflicts(prev, perf) : []),
            ...(next ? findStaffConflicts(perf, next) : []),
        ].filter((c) => c.rolePerformanceId === perf.id);
        warnings.push(...adjacentConflicts.map(toStaffWarning));

        return { ...perf, warnings };
    });
}

/**
 * メンバーごとの予定（出演と役割）を出演順に並べる。
 * performances は checkWarnings の戻り値（出演順・警告付き）を渡す。休憩は予定に含めない。
 */
export function buildMemberTimelines(performances: PerformanceWithTime[], members: Member[]): MemberTimeline[] {
    return members.map((member) => {
        const entries: MemberTimeline['entries'] = [];
        for (const perf of performances) {
            if (perf.type !== 'team') continue;
            const base = {
                performanceId: perf.id,
                performanceTitle: perf.title,
                startSec: perf.startSec,
                endSec: perf.endSec,
            };
            if (perf.memberIds.includes(member.id)) {
                entries.push({
                    ...base,
                    kind: 'perform',
                    warnings: perf.warnings.filter((w) => w.kind === 'consecutive' && w.memberId === member.id),
                });
            }
            for (const { role } of STAFF_ROLES) {
                if (staffMembers(perf.staff, role).includes(member.id)) {
                    entries.push({
                        ...base,
                        kind: role,
                        warnings: perf.warnings.filter((w) => w.kind === 'staff' && w.memberId === member.id && w.role === role),
                    });
                }
            }
        }
        return {
            memberId: member.id,
            memberName: member.name,
            entries,
            totalAppearances: entries.filter((e) => e.kind === 'perform').length,
            totalRoles: entries.filter((e) => e.kind !== 'perform').length,
        };
    });
}

// 自動調整の探索で調べる並べ方の上限。数十チームでも端末で一瞬（数十ms程度）で終わる量に抑え、
// 上限に達したらそれまでに見つかった最良の並びを使う
const SEARCH_NODE_LIMIT = 200_000;

/**
 * 警告が最小になるようにチームの順番を自動調整し、全項目の ID を新しい順番で返す。
 *
 * - 休憩は今の位置に固定し、チームだけを並び替える
 * - チームは希望ブロック順（ブロックA→B→…→指定なし）にまとめる
 * - 警告が同数なら、今の順番になるべく近い並びを選ぶ
 */
export function autoSortPerformances(performances: Performance[], blocks: Block[]): string[] {
    const ordered = [...performances].sort((a, b) => a.order - b.order);
    const teams = ordered.filter((p) => p.type === 'team');
    if (teams.length <= 1) return ordered.map((p) => p.id);

    // 1. チームを希望ブロック順のグループに分ける（グループ内は今の順番）
    const sortedBlocks = [...blocks].sort((a, b) => a.order - b.order);
    const groupIndexOfBlock = new Map(sortedBlocks.map((b, i) => [b.id, i]));
    const unassignedGroup = sortedBlocks.length;
    const groupOf = (p: Performance) => groupIndexOfBlock.get(p.preferredBlock) ?? unassignedGroup;
    const teamsByGroup = [...teams].sort((a, b) => groupOf(a) - groupOf(b)); // stable sort keeps current order
    const rank = new Map(teams.map((t, i) => [t.id, i])); // current position, used to break ties

    // 2. チーム枠ごとに「置けるグループ」と「直前が休憩で区切られているか」を決める
    const slotGroup = teamsByGroup.map(groupOf);
    const separatedBefore: boolean[] = [];
    let teamSlot = 0;
    let breakSincePrevTeam = true;
    for (const item of ordered) {
        if (item.type === 'team') {
            separatedBefore[teamSlot] = breakSincePrevTeam;
            breakSincePrevTeam = false;
            teamSlot++;
        } else {
            breakSincePrevTeam = true;
        }
    }

    // 3. 隣り合ったときの警告数を前計算する
    const n = teamsByGroup.length;
    const cost: number[][] = teamsByGroup.map((a) => teamsByGroup.map((b) => adjacencyCost(a, b)));
    const candidatesByGroup = new Map<number, number[]>();
    teamsByGroup.forEach((t, i) => {
        const g = groupOf(t);
        if (!candidatesByGroup.has(g)) candidatesByGroup.set(g, []);
        candidatesByGroup.get(g)!.push(i);
    });
    for (const list of candidatesByGroup.values()) {
        list.sort((a, b) => rank.get(teamsByGroup[a].id)! - rank.get(teamsByGroup[b].id)!);
    }

    // 4. 分枝限定法で警告数が最小の並びを探す（貪欲法の結果を初期解にする）
    const used = new Array<boolean>(n).fill(false);
    const current: number[] = [];
    let best: number[] = [];
    let bestCost = Infinity;
    let nodes = 0;

    const stepCost = (slot: number, candidate: number) =>
        slot === 0 || separatedBefore[slot] ? 0 : cost[current[slot - 1]][candidate];

    const orderedCandidates = (slot: number) =>
        candidatesByGroup
            .get(slotGroup[slot])!
            .filter((i) => !used[i])
            .map((i) => ({ i, c: stepCost(slot, i) }))
            .sort((a, b) => a.c - b.c); // stable: ties keep the current order

    // 貪欲法: 各枠で警告が最も少なく、今の順番で先にあるチームを置く
    let greedyCost = 0;
    for (let slot = 0; slot < n; slot++) {
        const { i, c } = orderedCandidates(slot)[0];
        used[i] = true;
        current.push(i);
        greedyCost += c;
    }
    best = [...current];
    bestCost = greedyCost;
    current.length = 0;
    used.fill(false);

    const search = (slot: number, costSoFar: number) => {
        if (costSoFar >= bestCost || nodes >= SEARCH_NODE_LIMIT) return;
        if (slot === n) {
            best = [...current];
            bestCost = costSoFar;
            return;
        }
        for (const { i, c } of orderedCandidates(slot)) {
            if (bestCost === 0) return;
            nodes++;
            used[i] = true;
            current.push(i);
            search(slot + 1, costSoFar + c);
            current.pop();
            used[i] = false;
        }
    };
    if (bestCost > 0) search(0, 0);

    // 5. 休憩は元の位置のまま、チーム枠に結果を詰める
    const result: string[] = [];
    let next = 0;
    for (const item of ordered) {
        result.push(item.type === 'team' ? teamsByGroup[best[next++]].id : item.id);
    }
    return result;
}
