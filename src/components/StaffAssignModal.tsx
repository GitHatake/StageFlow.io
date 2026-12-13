import { useState } from 'react';
import { X, Check } from 'lucide-react';
import { useAppStore, useCurrentEvent } from '../store/useAppStore';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { STAFF_ROLES, normalizeStaff, staffMembers } from '../utils/staffRoles';
import { StaffRoleIcon } from './StaffSummary';
import type { Performance, StaffAssignments, StaffRole } from '../types';

interface StaffAssignModalProps {
    performance: Performance;
    /** 直前・直後の項目（休憩や先頭・末尾なら null）。直前直後に出演するメンバーの注意表示に使う */
    prev: Performance | null;
    next: Performance | null;
    onClose: () => void;
}

/** チームの演目に音響・カメラ・MC の担当者（それぞれ複数人可）を割り当てる */
export function StaffAssignModal({ performance, prev, next, onClose }: StaffAssignModalProps) {
    useBodyScrollLock();
    const event = useCurrentEvent();
    const { updatePerformance } = useAppStore();
    const [draft, setDraft] = useState<StaffAssignments>(() => normalizeStaff(performance.staff) ?? {});

    if (!event) return null;

    const performsHere = new Set(performance.memberIds);
    // 休憩を挟まずに隣り合うチームの出演者（役割を付けると警告になる）
    const performsBefore = new Set(prev?.type === 'team' ? prev.memberIds : []);
    const performsAfter = new Set(next?.type === 'team' ? next.memberIds : []);

    const toggle = (role: StaffRole, memberId: string) => {
        setDraft((current) => {
            const ids = staffMembers(current, role);
            const updated = ids.includes(memberId) ? ids.filter((id) => id !== memberId) : [...ids, memberId];
            return { ...current, [role]: updated };
        });
    };

    const handleSave = () => {
        updatePerformance(event.id, performance.id, { staff: normalizeStaff(draft) });
        onClose();
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <div style={{ minWidth: 0 }}>
                        <h2 className="modal-title">裏方の役割</h2>
                        <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', overflowWrap: 'anywhere' }}>
                            {performance.title || '無題'}
                        </div>
                    </div>
                    <button className="btn btn-icon btn-secondary" onClick={onClose} aria-label="閉じる">
                        <X size={20} />
                    </button>
                </div>

                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-md)' }}>
                    この演目に出演するメンバーは選べません。⚠️ は直前・直後の演目に出演するメンバーです（選ぶと警告が出ます）。
                </p>

                {event.members.length === 0 && (
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>メンバーが登録されていません</p>
                )}

                {event.members.length > 0 && STAFF_ROLES.map(({ role, label }) => {
                    const selected = staffMembers(draft, role);
                    return (
                        <div className="form-group" key={role}>
                            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <StaffRoleIcon role={role} size={16} />
                                {label}
                                {selected.length > 0 && <span style={{ fontWeight: 400 }}>（{selected.length}人）</span>}
                            </label>
                            <div className="flex gap-sm" style={{ flexWrap: 'wrap' }}>
                                {event.members.map((member) => {
                                    const isSelected = selected.includes(member.id);
                                    const isPerformer = performsHere.has(member.id);
                                    const isAdjacent = performsBefore.has(member.id) || performsAfter.has(member.id);
                                    // 出演者は選べない（データ上すでに選ばれていれば、外すことだけできる）
                                    const disabled = isPerformer && !isSelected;
                                    return (
                                        <button
                                            key={member.id}
                                            type="button"
                                            className={`tag ${isSelected ? 'tag-active' : 'tag-inactive'} ${disabled ? 'tag-disabled' : ''} ${isAdjacent || isPerformer ? 'tag-caution' : ''}`}
                                            onClick={() => toggle(role, member.id)}
                                            disabled={disabled}
                                            aria-pressed={isSelected}
                                            title={isPerformer ? 'この演目に出演' : isAdjacent ? '直前・直後の演目に出演' : undefined}
                                        >
                                            {(isAdjacent || (isPerformer && isSelected)) && '⚠️ '}
                                            {member.name}
                                            {isPerformer && '（出演）'}
                                            {isSelected && <Check size={12} style={{ marginLeft: '4px' }} />}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}

                <button
                    className="btn btn-primary btn-lg"
                    style={{ width: '100%', marginTop: 'var(--spacing-md)' }}
                    onClick={handleSave}
                >
                    保存する
                </button>
            </div>
        </div>
    );
}
