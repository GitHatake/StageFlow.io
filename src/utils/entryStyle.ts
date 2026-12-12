import type { EntryStyle } from '../types';

export const ENTRY_STYLE_LABELS: Record<EntryStyle, string> = {
    otosaki: '音先',
    itatsuki: '板付',
};

/** 選択肢の並び順（undefined = 未設定） */
export const ENTRY_STYLE_OPTIONS: { value: EntryStyle | undefined; label: string }[] = [
    { value: 'otosaki', label: ENTRY_STYLE_LABELS.otosaki },
    { value: 'itatsuki', label: ENTRY_STYLE_LABELS.itatsuki },
    { value: undefined, label: '未設定' },
];

/** 読み込んだファイル由来などの不明な値を、有効な値か未設定（undefined）にそろえる */
export function normalizeEntryStyle(value: unknown): EntryStyle | undefined {
    return value === 'otosaki' || value === 'itatsuki' ? value : undefined;
}
