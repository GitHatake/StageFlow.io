import { forwardRef, useState, useMemo } from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    TouchSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { PerformanceCard } from './PerformanceCard';
import { AddBreakModal } from './AddBreakModal';
import { EditBreakModal } from './EditBreakModal';
import { StaffAssignModal } from './StaffAssignModal';
import type { PerformanceWithTime } from '../types';
import { calculateTimes } from '../utils/timeCalculation';
import { autoSortPerformances, checkWarnings } from '../utils/scheduleRules';
import { useAppStore, useCurrentEvent } from '../store/useAppStore';
import { formatClock, formatDuration } from '../utils/duration';
import { ChevronsUpDown, Coffee, Sparkles } from 'lucide-react';

interface SortableItemProps {
    performance: PerformanceWithTime;
    members: { id: string; name: string }[];
    onClick?: () => void;
}

function SortableItem({ performance, members, onClick }: SortableItemProps) {
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
        id: performance.id,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    // ドラッグはカード左端のつまみからだけ開始する（カードの他の部分は通常どおりスクロールできる）
    const dragHandle = (
        <button
            type="button"
            ref={setActivatorNodeRef}
            className="drag-handle"
            aria-label="ドラッグして順番を入れ替え"
            {...attributes}
            {...listeners}
            // つまみのタップでカードのクリック（休憩の編集など）が反応しないようにする
            onClick={(e) => e.stopPropagation()}
        >
            <ChevronsUpDown size={20} aria-hidden="true" />
        </button>
    );

    return (
        <div ref={setNodeRef} style={style}>
            <PerformanceCard performance={performance} members={members} onClick={onClick} dragHandle={dragHandle} />
        </div>
    );
}

export const TimetableScreen = forwardRef<HTMLDivElement>((_, ref) => {
    const event = useCurrentEvent();
    const { reorderPerformances } = useAppStore();
    const [showAddBreakModal, setShowAddBreakModal] = useState(false);
    const [editingBreak, setEditingBreak] = useState<PerformanceWithTime | null>(null);
    // Team whose backstage roles are being edited (by ID, so the modal always reads the latest data)
    const [staffTargetId, setStaffTargetId] = useState<string | null>(null);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const performancesWithWarnings = useMemo(() => {
        if (!event) return [];
        const withTime = calculateTimes(event.performances);
        return checkWarnings(withTime, event.members);
    }, [event]);

    const warningCount = useMemo(() => {
        return performancesWithWarnings.filter((p) => p.warnings.length > 0).length;
    }, [performancesWithWarnings]);

    // Helper to get block name
    const getBlockName = (blockId: string) => {
        const block = event?.blocks.find((b) => b.id === blockId);
        return block ? block.name : '';
    };

    if (!event) return null;

    const handleDragEnd = (dragEvent: DragEndEvent) => {
        const { active, over } = dragEvent;

        if (over && active.id !== over.id) {
            const oldIndex = performancesWithWarnings.findIndex((p) => p.id === active.id);
            const newIndex = performancesWithWarnings.findIndex((p) => p.id === over.id);

            const reordered = arrayMove(performancesWithWarnings, oldIndex, newIndex);
            reorderPerformances(event.id, reordered.map((p) => p.id));
        }
    };

    const handleAutoSort = () => {
        const sortedIds = autoSortPerformances(event.performances, event.blocks);
        reorderPerformances(event.id, sortedIds);
    };

    if (performancesWithWarnings.length === 0) {
        return (
            <div className="container">
                <div className="empty-state">
                    <div className="empty-state-icon">📋</div>
                    <p>タイムテーブルが空です</p>
                    <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
                        「チーム登録」タブからチームを追加してください
                    </p>
                </div>
            </div>
        );
    }

    const totalDurationSec = performancesWithWarnings.reduce((sum, p) => sum + p.durationSec, 0);
    const teamCount = performancesWithWarnings.filter((p) => p.type === 'team').length;
    const breakCount = performancesWithWarnings.length - teamCount;
    const staffTargetIndex = staffTargetId ? performancesWithWarnings.findIndex((p) => p.id === staffTargetId) : -1;

    return (
        <div className="container" ref={ref}>
            {/* Status header */}
            <div className="section">
                <div className="flex items-center justify-between" style={{ marginBottom: 'var(--spacing-md)', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                        <div style={{ fontWeight: 600 }}>
                            {teamCount}チーム{breakCount > 0 ? `・休憩${breakCount}` : ''}
                        </div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                            合計 {formatDuration(totalDurationSec)}
                        </div>
                    </div>
                    {/* Editing buttons are not included in the saved image */}
                    <div className="flex items-center gap-sm screen-only">
                        <div className="flex gap-sm" style={{ flexWrap: 'wrap' }}>
                            {warningCount > 0 && (
                                <button
                                    className="btn btn-rich btn-rich-warning"
                                    style={{ fontSize: '0.875rem', padding: '8px 16px', whiteSpace: 'nowrap' }}
                                    onClick={handleAutoSort}
                                >
                                    <Sparkles size={16} style={{ marginRight: '6px' }} />
                                    自動で配置を調整
                                </button>
                            )}
                            <button
                                className="btn btn-rich btn-rich-primary"
                                style={{ fontSize: '0.875rem', padding: '8px 16px', whiteSpace: 'nowrap' }}
                                onClick={() => setShowAddBreakModal(true)}
                            >
                                <Coffee size={16} />
                                休憩を追加
                            </button>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
                    {warningCount > 0 ? (
                        <span className="status-badge warning">⚠️ 要注意: {warningCount}件</span>
                    ) : (
                        <span className="status-badge ok">✨ 全員OK!</span>
                    )}
                </div>
            </div>

            {/* Timetable list */}
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext
                    items={performancesWithWarnings.map((p) => p.id)}
                    strategy={verticalListSortingStrategy}
                >
                    <div className="timetable-list">
                        {performancesWithWarnings.map((perf, index) => {
                            const prevPerf = index > 0 ? performancesWithWarnings[index - 1] : null;
                            const currentBlockId = perf.preferredBlock;
                            const prevBlockId = prevPerf?.preferredBlock;
                            const showBlockHeader = currentBlockId && currentBlockId !== prevBlockId;

                            return (
                                <div key={perf.id}>
                                    {/* Block Divider */}
                                    {showBlockHeader && (
                                        <div className="block-divider">
                                            <div className="block-divider-line"></div>
                                            <div className="block-divider-label">
                                                {getBlockName(currentBlockId)}
                                            </div>
                                            <div className="block-divider-line"></div>
                                        </div>
                                    )}

                                    {/* Time marker */}
                                    <div className="time-marker">
                                        {formatClock(perf.startSec)}
                                    </div>
                                    <SortableItem
                                        performance={perf}
                                        members={event.members}
                                        onClick={perf.type === 'break' ? () => setEditingBreak(perf) : () => setStaffTargetId(perf.id)}
                                    />
                                </div>
                            );
                        })}
                        {/* End time marker */}
                        {performancesWithWarnings.length > 0 && (
                            <div className="time-marker">
                                {formatClock(performancesWithWarnings[performancesWithWarnings.length - 1].endSec)}
                                <span style={{ marginLeft: '8px', fontWeight: 500 }}>終了</span>
                            </div>
                        )}
                    </div>
                </SortableContext>
            </DndContext>

            {showAddBreakModal && (
                <AddBreakModal onClose={() => setShowAddBreakModal(false)} />
            )}

            {editingBreak && (
                <EditBreakModal
                    performance={editingBreak}
                    onClose={() => setEditingBreak(null)}
                />
            )}

            {staffTargetIndex >= 0 && (
                <StaffAssignModal
                    performance={performancesWithWarnings[staffTargetIndex]}
                    prev={performancesWithWarnings[staffTargetIndex - 1] ?? null}
                    next={performancesWithWarnings[staffTargetIndex + 1] ?? null}
                    onClose={() => setStaffTargetId(null)}
                />
            )}
        </div>
    );
});

TimetableScreen.displayName = 'TimetableScreen';
