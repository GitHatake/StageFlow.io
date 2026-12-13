import type { Performance, PerformanceWithTime } from '../types';

/**
 * Calculate cumulative start/end times for all performances
 */
export function calculateTimes(performances: Performance[]): PerformanceWithTime[] {
    const sorted = [...performances].sort((a, b) => a.order - b.order);
    let currentSec = 0;

    return sorted.map((perf) => {
        const startSec = currentSec;
        const endSec = currentSec + perf.durationSec;
        currentSec = endSec;

        return {
            ...perf,
            startSec,
            endSec,
            warnings: [], // Will be populated by checkWarnings
        };
    });
}

/**
 * Generate unique ID
 */
export function generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Parse member names from text (newline or comma separated)
 */
export function parseMemberNames(text: string): string[] {
    return text
        .split(/[\n,]/)
        .map((name) => name.trim())
        .filter((name) => name.length > 0);
}

/**
 * Replace characters that are not allowed in file names
 */
export function sanitizeFilename(name: string): string {
    return name.replace(/[<>:"/\\|?*]+/g, '-').trim();
}

/**
 * Generate standardized export filename
 * Format: StageFlow_{EventName}_{YYYYMMDD_HHmm}{suffix}.json
 */
export function getExportFilename(eventName: string, suffix: string = ''): string {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');

    const safeName = sanitizeFilename(eventName);

    return `StageFlow_${safeName}_${yyyy}${mm}${dd}_${hh}${min}${suffix}.json`;
}
