import jsQR from 'jsqr';

// 1回の解析で使うキャンバスの上限画素数。
// iOS Safari のキャンバス上限（4096×4096 = 16,777,216px）を十分に下回り、
// スマートフォンでも jsQR の1回の解析が数秒以内に終わる大きさに抑える。
const MAX_SCAN_PIXELS = 4_000_000;

function loadImage(file: Blob): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            resolve(img);
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('画像を読み込めませんでした'));
        };
        img.src = url;
    });
}

/**
 * 画像の指定範囲を preferredRatio 倍でキャンバスに描き、QRコードを探す。
 * キャンバスが MAX_SCAN_PIXELS を超える場合は、収まるところまで倍率を下げる。
 */
function scanRegion(
    img: HTMLImageElement,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    preferredRatio: number
): string | null {
    const ratio = Math.min(preferredRatio, Math.sqrt(MAX_SCAN_PIXELS / (sw * sh)));
    const width = Math.max(1, Math.floor(sw * ratio));
    const height = Math.max(1, Math.floor(sh * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    try {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
            throw new Error('Canvas 2D コンテキストを取得できませんでした');
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
        const { data } = ctx.getImageData(0, 0, width, height);
        // 保存画像の QR は白地に黒なので、反転パターンの探索は省いて解析時間を半分にする
        const code = jsQR(data, width, height, { inversionAttempts: 'dontInvert' });
        return code?.data ?? null;
    } finally {
        // iOS Safari はキャンバスのメモリ解放が遅く、総量の上限に達すると以後の描画が失敗するため明示的に解放する
        canvas.width = 0;
        canvas.height = 0;
    }
}

/**
 * 画像ファイルから QR コードの文字列を読み取る。見つからなければ null。
 * 画像を読み込めない・キャンバスを使えない場合は例外を投げる。
 */
export async function scanQrCodeFromImage(file: Blob): Promise<string | null> {
    const img = await loadImage(file);
    const width = img.naturalWidth;
    const height = img.naturalHeight;
    if (width === 0 || height === 0) {
        throw new Error('画像のサイズを取得できませんでした');
    }

    // 保存画像は QR を最下部に配置しているので、下端の帯を優先して解析する。
    // ratio 倍に拡大しても MAX_SCAN_PIXELS に収まる高さの帯を切り出す
    const bottomStrip = (ratio: number) => {
        const stripHeight = Math.min(height, Math.max(1, Math.floor(MAX_SCAN_PIXELS / (width * ratio * ratio))));
        return [0, height - stripHeight, width, stripHeight] as const;
    };
    const fitsAsIs = width * height <= MAX_SCAN_PIXELS;

    return (
        // 1. 等倍（小さな画像は全体、大きな画像は下端の帯）
        (fitsAsIs
            ? scanRegion(img, 0, 0, width, height, 1)
            : scanRegion(img, ...bottomStrip(1), 1)) ??
        // 2. 下端の帯を 1.5 倍に拡大（旧バージョンで保存した、QR がにじんでいる画像向け）
        scanRegion(img, ...bottomStrip(1.5), 1.5) ??
        // 3. 画像全体を縮小（切り抜き・スクリーンショット・写真など QR の位置が違う画像向け）
        (fitsAsIs ? null : scanRegion(img, 0, 0, width, height, 1))
    );
}
