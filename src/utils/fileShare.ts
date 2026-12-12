/**
 * ファイル保存（端末ごとの差異を吸収する）
 *
 * iOS / iPadOS では <a download> による保存が不安定（ホーム画面に追加したアプリでは無反応、
 * Safari でも「ファイル」アプリに入るだけで写真には保存できない）ため、
 * 共有シート（Web Share API）を優先する。それ以外の環境では通常のダウンロードを行う。
 */

// Safari はリンクのクリック後に非同期で Blob を読み出すため、直後に revoke すると保存が失敗する
// （WebKitBlobResource error 1）。保存処理が確実に終わるだけの猶予を置いてから解放する。
const OBJECT_URL_REVOKE_DELAY_MS = 60_000;

export type SaveFileResult = 'shared' | 'downloaded' | 'cancelled';

export function isIOSDevice(): boolean {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent;
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    // iPadOS 13 以降の Safari は既定で Mac の UA を名乗るため、タッチ対応かどうかで判別する
    return /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
}

function canShareFile(file: File): boolean {
    return (
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
    );
}

function downloadFile(file: Blob, filename: string): void {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), OBJECT_URL_REVOKE_DELAY_MS);
}

/**
 * ファイルを保存する（iOS は共有シート、それ以外はダウンロード）。
 *
 * 共有シートはユーザー操作の直後でないと NotAllowedError になるため、
 * クリックハンドラ内で他の await より前に呼び出すこと。
 */
export async function saveFile(file: File): Promise<SaveFileResult> {
    if (isIOSDevice() && canShareFile(file)) {
        try {
            await navigator.share({ files: [file] });
            return 'shared';
        } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') {
                // ユーザーが共有シートを閉じただけなので何もしない
                return 'cancelled';
            }
            // 共有できない状況（NotAllowedError など）はダウンロードで代替する
            console.warn('共有シートを開けなかったため、ダウンロードで保存します:', error);
        }
    }
    downloadFile(file, file.name);
    return 'downloaded';
}
