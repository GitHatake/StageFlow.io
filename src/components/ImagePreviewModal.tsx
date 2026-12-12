import { Download, X } from 'lucide-react';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { isIOSDevice, saveFile } from '../utils/fileShare';

interface ImagePreviewModalProps {
    file: File;
    previewUrl: string;
    onClose: () => void;
}

export function ImagePreviewModal({ file, previewUrl, onClose }: ImagePreviewModalProps) {
    useBodyScrollLock();
    const isIOS = isIOSDevice();

    // 共有シートはタップ直後でないと開けないため、生成済みの画像をこのボタンのタップで保存する
    const handleSave = () => {
        saveFile(file).catch((error) => {
            console.error('画像の保存エラー:', error);
            alert('画像の保存に失敗しました');
        });
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">画像ができました</h2>
                    <button className="btn btn-icon btn-secondary" onClick={onClose} aria-label="閉じる">
                        <X size={20} />
                    </button>
                </div>

                <div className="image-preview">
                    <img src={previewUrl} alt="タイムテーブル画像" />
                </div>

                <button
                    className="btn btn-primary btn-lg"
                    style={{ width: '100%', marginTop: 'var(--spacing-md)' }}
                    onClick={handleSave}
                >
                    <Download size={20} />
                    {isIOS ? '画像を保存・共有する' : '画像を保存する'}
                </button>

                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginTop: 'var(--spacing-sm)', textAlign: 'center' }}>
                    {isIOS
                        ? '「画像を保存」を選ぶと写真アプリに保存されます。うまくいかないときは、画像を長押しして保存してください。'
                        : 'うまく保存できないときは、画像を右クリック（スマホは長押し）して保存してください。'}
                </p>
            </div>
        </div>
    );
}
