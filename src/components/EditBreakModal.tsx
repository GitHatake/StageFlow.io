import { useState } from 'react';
import { X, Trash2 } from 'lucide-react';
import { useAppStore, useCurrentEvent } from '../store/useAppStore';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { DurationInput } from './DurationInput';
import type { Performance } from '../types';

interface EditBreakModalProps {
    performance: Performance;
    onClose: () => void;
}

/** タイムテーブル上の休憩の名前・長さを変更、または削除する */
export function EditBreakModal({ performance, onClose }: EditBreakModalProps) {
    useBodyScrollLock();
    const event = useCurrentEvent();
    const { updatePerformance, deletePerformance } = useAppStore();

    const [title, setTitle] = useState(performance.title);
    const [durationSec, setDurationSec] = useState(performance.durationSec);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    if (!event) return null;

    const handleSave = () => {
        updatePerformance(event.id, performance.id, {
            title: title.trim() || '休憩',
            durationSec,
        });
        onClose();
    };

    const handleDelete = () => {
        deletePerformance(event.id, performance.id);
        onClose();
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">休憩を編集</h2>
                    <button className="btn btn-icon btn-secondary" onClick={onClose} aria-label="閉じる">
                        <X size={20} />
                    </button>
                </div>

                {/* Title */}
                <div className="form-group">
                    <label className="form-label">名前</label>
                    <input
                        type="text"
                        className="input"
                        placeholder="休憩"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                    />
                </div>

                {/* Duration */}
                <div className="form-group">
                    <label className="form-label">休憩時間</label>
                    <DurationInput valueSec={durationSec} onChange={setDurationSec} />
                </div>

                {/* Actions */}
                <div className="flex gap-sm" style={{ marginTop: 'var(--spacing-lg)' }}>
                    {!showDeleteConfirm ? (
                        <>
                            <button
                                className="btn btn-secondary"
                                style={{ padding: 'var(--spacing-md)' }}
                                onClick={() => setShowDeleteConfirm(true)}
                                title="削除"
                                aria-label="削除"
                            >
                                <Trash2 size={20} style={{ color: 'var(--color-warning)' }} />
                            </button>
                            <button
                                className="btn btn-primary btn-lg"
                                style={{ flex: 1 }}
                                onClick={handleSave}
                                disabled={durationSec <= 0}
                            >
                                保存する
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                className="btn btn-secondary btn-lg"
                                style={{ flex: 1 }}
                                onClick={() => setShowDeleteConfirm(false)}
                            >
                                キャンセル
                            </button>
                            <button
                                className="btn btn-lg"
                                style={{ flex: 1, backgroundColor: 'var(--color-warning)', color: 'white' }}
                                onClick={handleDelete}
                            >
                                削除する
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
