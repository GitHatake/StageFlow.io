import { useState, useMemo } from 'react';
import { useCurrentEvent, useAppStore } from '../store/useAppStore';
import { calculateTimes } from '../utils/timeCalculation';
import { buildMemberTimelines, checkWarnings } from '../utils/scheduleRules';
import { formatClock } from '../utils/duration';
import { STAFF_ROLE_LABELS, describeWarning } from '../utils/staffRoles';
import { Plus, Edit2, Trash2, Check, UserCog } from 'lucide-react';
import type { MemberScheduleEntry } from '../types';

function entryLabel(entry: MemberScheduleEntry): string {
    return entry.kind === 'perform' ? '出演' : STAFF_ROLE_LABELS[entry.kind];
}

export function MemberTimelineScreen() {
    const event = useCurrentEvent();
    const { addMembers, updateMember, deleteMember } = useAppStore();

    // Member Management State
    const [isManageMode, setIsManageMode] = useState(false);
    const [newMemberName, setNewMemberName] = useState('');
    const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
    const [editingMemberName, setEditingMemberName] = useState('');

    const handleAddMember = () => {
        if (event && newMemberName.trim()) {
            addMembers(event.id, [newMemberName.trim()]);
            setNewMemberName('');
        }
    };

    const handleStartEdit = (memberId: string, name: string) => {
        setEditingMemberId(memberId);
        setEditingMemberName(name);
    };

    const handleSaveEdit = () => {
        if (event && editingMemberId && editingMemberName.trim()) {
            updateMember(event.id, editingMemberId, editingMemberName.trim());
        }
        setEditingMemberId(null);
        setEditingMemberName('');
    };

    const handleDeleteMember = (memberId: string) => {
        if (event && window.confirm('このメンバーを削除しますか？\n（関連するチームからも削除されます）')) {
            deleteMember(event.id, memberId);
        }
    };

    const memberTimelines = useMemo(() => {
        if (!event || event.performances.length === 0) return [];

        const performancesWithWarnings = checkWarnings(calculateTimes(event.performances), event.members);

        // Most appearances first, then most roles
        return buildMemberTimelines(performancesWithWarnings, event.members).sort(
            (a, b) => b.totalAppearances - a.totalAppearances || b.totalRoles - a.totalRoles
        );
    }, [event]);

    if (!event) return null;

    const totalDuration = event.performances.reduce((sum, p) => sum + p.durationSec, 0);

    if (memberTimelines.length === 0) {
        return (
            <div className="container">
                <div className="empty-state">
                    <div className="empty-state-icon">👥</div>
                    <p>メンバー情報がありません</p>
                    <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
                        チームにメンバーを割り当ててください
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="container">
            <div className="section">
                <div className="flex items-center justify-between" style={{ marginBottom: '4px' }}>
                    <div className="section-title" style={{ marginBottom: 0 }}>メンバー出演状況</div>
                    <button
                        className={`btn btn-rich ${isManageMode ? 'btn-rich-primary' : 'btn-rich-secondary'}`}
                        onClick={() => setIsManageMode(!isManageMode)}
                        style={{ padding: '8px 16px' }}
                    >
                        <UserCog size={18} style={{ marginRight: '6px' }} />
                        {isManageMode ? '編集を完了' : 'メンバー編集モード'}
                    </button>
                </div>
                {!isManageMode && (
                    <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-md)' }}>
                        出演回数が多い順に表示。⚠️ は連続出演、または出演の直前・直後（出演中）の役割です。
                    </p>
                )}

                {/* Add Member Input (Visible in Manage Mode) */}
                {isManageMode && (
                    <div className="flex gap-sm" style={{ marginBottom: 'var(--spacing-md)', padding: 'var(--spacing-sm)', backgroundColor: 'var(--color-surface)', borderRadius: 'var(--radius-md)' }}>
                        <input
                            type="text"
                            className="input"
                            placeholder="新しいメンバーを追加"
                            value={newMemberName}
                            onChange={(e) => setNewMemberName(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleAddMember()}
                            style={{ flex: 1 }}
                        />
                        <button
                            className="btn btn-primary"
                            onClick={handleAddMember}
                            disabled={!newMemberName.trim()}
                        >
                            <Plus size={16} />
                            追加
                        </button>
                    </div>
                )}
            </div>

            {memberTimelines.map((timeline) => (
                <div key={timeline.memberId} className="member-timeline">
                    <div className="member-timeline-header">
                        {isManageMode && editingMemberId === timeline.memberId ? (
                            <div className="flex gap-sm" style={{ flex: 1, marginRight: '8px' }}>
                                <input
                                    type="text"
                                    className="input"
                                    value={editingMemberName}
                                    onChange={(e) => setEditingMemberName(e.target.value)}
                                    onClick={(e) => e.stopPropagation()}
                                    style={{ padding: '4px 8px', height: '32px' }}
                                />
                                <button className="btn btn-icon btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); handleSaveEdit(); }}>
                                    <Check size={16} />
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-sm">
                                <span className="member-timeline-name">{timeline.memberName}</span>
                                {isManageMode && (
                                    <>
                                        <button
                                            className="btn btn-icon btn-secondary btn-sm"
                                            onClick={(e) => { e.stopPropagation(); handleStartEdit(timeline.memberId, timeline.memberName); }}
                                        >
                                            <Edit2 size={14} />
                                        </button>
                                        <button
                                            className="btn btn-icon btn-secondary btn-sm"
                                            onClick={(e) => { e.stopPropagation(); handleDeleteMember(timeline.memberId); }}
                                            style={{ color: 'var(--color-warning)' }}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </>
                                )}
                            </div>
                        )}
                        <span className="member-timeline-count">
                            {timeline.totalAppearances}回出演{timeline.totalRoles > 0 && ` / 役割${timeline.totalRoles}`}
                        </span>
                    </div>

                    {/* Visual timeline bar: performances and roles placed at their time in the event */}
                    <div className="member-timeline-bar">
                        {timeline.entries.map((entry) => {
                            const left = totalDuration > 0 ? (entry.startSec / totalDuration) * 100 : 0;
                            const width = totalDuration > 0 ? ((entry.endSec - entry.startSec) / totalDuration) * 100 : 0;
                            const label = entry.kind === 'perform' ? entry.performanceTitle.slice(0, 6) : entryLabel(entry);
                            return (
                                <div
                                    key={`${entry.performanceId}-${entry.kind}`}
                                    className={`member-timeline-segment ${entry.kind === 'perform' ? 'active' : 'role'} ${entry.warnings.length > 0 ? 'warning' : ''}`}
                                    style={{ left: `${left}%`, width: `${width}%` }}
                                    title={`${entry.performanceTitle}（${entryLabel(entry)}）`}
                                >
                                    {width > 10 && label}
                                </div>
                            );
                        })}
                    </div>

                    {/* Details */}
                    <div className="member-timeline-details">
                        {timeline.entries.length === 0 && (
                            <div style={{ padding: '4px 0' }}>出演・役割はありません</div>
                        )}
                        {timeline.entries.map((entry, index) => {
                            const warningText = entry.warnings.map(describeWarning).join('・');
                            return (
                                <div
                                    key={`${entry.performanceId}-${entry.kind}`}
                                    className="member-timeline-row"
                                    style={{ borderBottom: index < timeline.entries.length - 1 ? '1px solid var(--color-border)' : 'none' }}
                                >
                                    <span>
                                        {formatClock(entry.startSec)} - {formatClock(entry.endSec)}: {entry.performanceTitle}
                                    </span>
                                    <span className={`schedule-chip ${entry.kind}`}>{entryLabel(entry)}</span>
                                    {warningText && (
                                        <span className="member-timeline-warning">⚠️ {warningText}</span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
    );
}
