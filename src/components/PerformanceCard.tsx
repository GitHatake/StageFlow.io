import { useMemo, type ReactNode } from 'react';
import { AlertTriangle, Coffee, Music } from 'lucide-react';
import { EntryStyleBadge } from './EntryStyle';
import { formatDuration } from '../utils/duration';
import type { PerformanceWithTime, Member } from '../types';

interface PerformanceCardProps {
    performance: PerformanceWithTime;
    members: Member[];
    isDragging?: boolean;
    onClick?: (e: React.MouseEvent) => void;
    /** 並び替え用のつまみ。渡すとカード左端に表示し、ドラッグはつまみからだけ開始する */
    dragHandle?: ReactNode;
}

export function PerformanceCard({ performance, members, isDragging, onClick, dragHandle }: PerformanceCardProps) {
    const memberNames = useMemo(() => {
        return performance.memberIds
            .map((id) => members.find((m) => m.id === id)?.name)
            .filter(Boolean)
            .join(', ');
    }, [performance.memberIds, members]);

    const hasWarning = performance.warnings.length > 0;
    const isBreak = performance.type === 'break';

    const cardClass = `perf-card ${isDragging ? 'dragging' : ''} ${hasWarning ? 'warning' : ''} ${isBreak ? 'break' : ''} ${dragHandle ? 'has-handle' : ''}`;

    return (
        <div className={cardClass} onClick={onClick} style={{ cursor: onClick ? 'pointer' : undefined }}>
            {dragHandle}
            <div className="perf-card-body">
                <div className="perf-card-header">
                    <div className="flex items-center gap-sm" style={{ flexWrap: 'wrap', minWidth: 0 }}>
                        {isBreak ? (
                            <Coffee size={18} style={{ color: 'var(--color-break)' }} />
                        ) : (
                            <Music size={18} style={{ color: 'var(--color-primary)' }} />
                        )}
                        <span className="perf-card-title">{performance.title || '無題'}</span>
                        {!isBreak && <EntryStyleBadge value={performance.entryStyle} />}
                    </div>
                    <span className="perf-card-duration">{formatDuration(performance.durationSec)}</span>
                </div>

                {memberNames && (
                    <div className="perf-card-members">
                        メンバー: {memberNames}
                    </div>
                )}

                {hasWarning && (
                    <div className="perf-card-warning">
                        <AlertTriangle size={16} />
                        {performance.warnings.map((w) => (
                            <span key={w.memberId}>
                                {w.memberName}（休憩不足 {formatDuration(w.gap)}）
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
