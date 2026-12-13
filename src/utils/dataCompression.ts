import pako from 'pako';
import { v4 as uuidv4 } from 'uuid';
import type { Event, Performance, Member, Block, EntryStyle, StaffAssignments } from '../types';
import { STAFF_ROLES, normalizeStaff, staffMembers } from './staffRoles';

// Optimized types for minification
// m: names only. Re-generate IDs on import.
// b: names only.
// p: [type, title, duration, memberIndices, preferredBlockIndex, entryStyleCode?, staff?]
//    entryStyleCode / staff are written only when set, so QR codes stay small and old codes (5 items) still load.
//    entryStyleCode is 0 when unset but staff follows. staff = [sound, camera, mc] member indices.
// v: format version. 2 = duration in seconds. Missing (codes from older versions) = duration in minutes.
interface MinifiedEvent {
    v?: number; // format version
    n: string; // name
    i?: number; // interval (minimum rest). No longer used; written by older versions only
    m: string[]; // member names
    p: [number, string, number, number[], number, number?, number[][]?][]; // performances
    b: string[]; // block names
}

const FORMAT_VERSION = 2;

const TYPE_MAP: { [key: string]: number } = {
    'team': 0,
    'break': 1,
};

const TYPE_MAP_REV: { [key: number]: 'team' | 'break' } = {
    0: 'team',
    1: 'break',
};

// 0 (or missing) = 未設定
const ENTRY_STYLE_MAP: Record<EntryStyle, number> = {
    otosaki: 1,
    itatsuki: 2,
};

const ENTRY_STYLE_MAP_REV: { [key: number]: EntryStyle } = {
    1: 'otosaki',
    2: 'itatsuki',
};

/** Role assignments as [sound, camera, mc] member indices, or undefined when nobody is assigned */
function encodeStaff(staff: StaffAssignments | undefined, memberIdMap: Map<string, number>): number[][] | undefined {
    const encoded = STAFF_ROLES.map(({ role }) =>
        staffMembers(staff, role).map(id => memberIdMap.get(id) ?? -1).filter(idx => idx !== -1)
    );
    return encoded.some(ids => ids.length > 0) ? encoded : undefined;
}

function decodeStaff(encoded: unknown, members: Member[]): StaffAssignments | undefined {
    if (!Array.isArray(encoded)) return undefined;
    const raw = Object.fromEntries(STAFF_ROLES.map(({ role }, i) => {
        const indices: unknown = encoded[i];
        const ids = Array.isArray(indices) ? indices.map(idx => members[idx as number]?.id) : [];
        return [role, ids];
    }));
    return normalizeStaff(raw);
}

export function compressEventData(event: Event): string {
    // Map members to indices
    const memberIdMap = new Map<string, number>();
    const memberNames = event.members.map((m, i) => {
        memberIdMap.set(m.id, i);
        return m.name;
    });

    // Map blocks to indices
    const blockIdMap = new Map<string, number>();
    const blockNames = event.blocks.map((b, i) => {
        blockIdMap.set(b.id, i);
        return b.name;
    });

    const minified: MinifiedEvent = {
        v: FORMAT_VERSION,
        n: event.name,
        m: memberNames,
        b: blockNames,
        p: event.performances.map((perf): MinifiedEvent['p'][number] => {
            const base: [number, string, number, number[], number] = [
                TYPE_MAP[perf.type] ?? 0,
                perf.title,
                perf.durationSec,
                perf.memberIds.map(id => memberIdMap.get(id) ?? -1).filter(idx => idx !== -1),
                perf.preferredBlock ? (blockIdMap.get(perf.preferredBlock) ?? -1) : -1
            ];
            const entryStyleCode = perf.entryStyle ? ENTRY_STYLE_MAP[perf.entryStyle] : undefined;
            const staff = encodeStaff(perf.staff, memberIdMap);
            if (staff) return [...base, entryStyleCode ?? 0, staff];
            return entryStyleCode ? [...base, entryStyleCode] : base;
        })
    };

    const jsonString = JSON.stringify(minified);
    const compressed = pako.deflate(jsonString); // Default compression level

    // Uint8Array to Binary String
    let binary = '';
    const len = compressed.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(compressed[i]);
    }

    // Binary String to Base64
    return btoa(binary);
}

export function decompressEventData(base64: string): Partial<Event> | null {
    try {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }

        const decompressed = pako.inflate(bytes, { to: 'string' });
        const minified: MinifiedEvent = JSON.parse(decompressed);

        // Reconstruct Members (New IDs)
        const members: Member[] = minified.m.map(name => ({
            id: uuidv4(),
            name
        }));

        // Reconstruct Blocks (New IDs)
        const blocks: Block[] = minified.b.map((name, index) => ({
            id: uuidv4(),
            name,
            order: index
        }));

        // Older codes stored durations in minutes
        const durationToSec = (minified.v ?? 1) >= 2 ? 1 : 60;

        // Reconstruct Performances
        const performances: Performance[] = minified.p.map(([typeCode, title, duration, memberIndices, blockIndex, entryStyleCode, staff], index) => {
            // Map indices back to new IDs
            const memberIds = memberIndices.map(idx => members[idx]?.id).filter(id => !!id);
            const preferredBlock = (blockIndex >= 0 && blocks[blockIndex]) ? blocks[blockIndex].id : '';

            return {
                id: uuidv4(),
                type: TYPE_MAP_REV[typeCode] || 'team',
                title,
                durationSec: Math.round(duration * durationToSec),
                memberIds,
                preferredBlock,
                entryStyle: entryStyleCode !== undefined ? ENTRY_STYLE_MAP_REV[entryStyleCode] : undefined,
                staff: decodeStaff(staff, members),
                order: index
            };
        });

        return {
            id: uuidv4(),
            name: minified.n,
            members,
            performances,
            blocks,
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };

    } catch (error) {
        console.error('Decompression failed:', error);
        return null;
    }
}
