import { splitDuration } from '../utils/duration';

interface DurationInputProps {
    /** 長さ（秒） */
    valueSec: number;
    onChange: (valueSec: number) => void;
}

// 分の入力上限（999分 ≒ 16時間。1演目の長さとして十分な上限）
const MAX_MINUTES = 999;

function parseNonNegativeInt(text: string, max: number): number {
    const value = parseInt(text, 10);
    if (!Number.isFinite(value) || value < 0) return 0;
    return Math.min(value, max);
}

/** 演目の長さを「分」と「秒」で入力する */
export function DurationInput({ valueSec, onChange }: DurationInputProps) {
    const { minutes, seconds } = splitDuration(valueSec);

    return (
        <div className="flex items-center gap-sm">
            <input
                type="number"
                className="input"
                inputMode="numeric"
                aria-label="分"
                min={0}
                max={MAX_MINUTES}
                value={minutes}
                onFocus={(e) => e.target.select()}
                onChange={(e) => onChange(parseNonNegativeInt(e.target.value, MAX_MINUTES) * 60 + seconds)}
                style={{ width: '90px' }}
            />
            <span>分</span>
            <input
                type="number"
                className="input"
                inputMode="numeric"
                aria-label="秒"
                min={0}
                max={59}
                value={seconds}
                onFocus={(e) => e.target.select()}
                onChange={(e) => onChange(minutes * 60 + parseNonNegativeInt(e.target.value, 59))}
                style={{ width: '90px' }}
            />
            <span>秒</span>
        </div>
    );
}
