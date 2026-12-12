import { ENTRY_STYLE_LABELS, ENTRY_STYLE_OPTIONS, normalizeEntryStyle } from '../utils/entryStyle';
import type { EntryStyle } from '../types';

interface EntryStyleSelectorProps {
    value: EntryStyle | undefined;
    onChange: (value: EntryStyle | undefined) => void;
}

/** 音先 / 板付 / 未設定 のいずれか1つを選ぶ */
export function EntryStyleSelector({ value, onChange }: EntryStyleSelectorProps) {
    return (
        <div className="flex gap-sm" role="radiogroup" aria-label="音先・板付" style={{ flexWrap: 'wrap' }}>
            {ENTRY_STYLE_OPTIONS.map((option) => {
                const selected = option.value === value;
                return (
                    <button
                        key={option.label}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`tag entry-style-option ${selected ? 'tag-active' : 'tag-inactive'}`}
                        onClick={() => onChange(option.value)}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}

/** 音先 / 板付 のバッジ。未設定なら何も表示しない */
export function EntryStyleBadge({ value }: { value: unknown }) {
    const entryStyle = normalizeEntryStyle(value);
    if (!entryStyle) return null;
    return <span className={`entry-style-badge ${entryStyle}`}>{ENTRY_STYLE_LABELS[entryStyle]}</span>;
}
