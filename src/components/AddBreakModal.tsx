import { useState } from 'react';
import { X } from 'lucide-react';
import { useAppStore, useCurrentEvent } from '../store/useAppStore';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { DurationInput } from './DurationInput';
import { DEFAULT_DURATION_SEC } from '../utils/duration';

interface AddBreakModalProps {
    onClose: () => void;
}

const DEFAULT_BREAK_TITLE = '休憩';

/** タイムテーブルに休憩を追加する（チームは「チーム登録」タブから追加する） */
export function AddBreakModal({ onClose }: AddBreakModalProps) {
    useBodyScrollLock();
    const event = useCurrentEvent();
    const { addPerformance } = useAppStore();

    const [title, setTitle] = useState('');
    const [durationSec, setDurationSec] = useState(DEFAULT_DURATION_SEC);

    if (!event) return null;

    const handleSubmit = () => {
        addPerformance(event.id, {
            type: 'break',
            title: title.trim() || DEFAULT_BREAK_TITLE,
            durationSec,
            memberIds: [],
            preferredBlock: '',
        });
        onClose();
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">休憩を追加</h2>
                    <button className="btn btn-icon btn-secondary" onClick={onClose} aria-label="閉じる">
                        <X size={20} />
                    </button>
                </div>

                <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-md)' }}>
                    休憩はタイムテーブルの最後に追加されます。左端のつまみで好きな位置に移動してください。
                </p>

                {/* Title */}
                <div className="form-group">
                    <label className="form-label">名前</label>
                    <input
                        type="text"
                        className="input"
                        placeholder={DEFAULT_BREAK_TITLE}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                    />
                </div>

                {/* Duration */}
                <div className="form-group">
                    <label className="form-label">休憩時間</label>
                    <DurationInput valueSec={durationSec} onChange={setDurationSec} />
                </div>

                {/* Submit */}
                <button
                    className="btn btn-primary btn-lg"
                    style={{ width: '100%', marginTop: 'var(--spacing-md)' }}
                    onClick={handleSubmit}
                    disabled={durationSec <= 0}
                >
                    追加する
                </button>
            </div>
        </div>
    );
}
