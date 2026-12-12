/**
 * タイムテーブル画像の出力サイズ計算
 */

// 小さなタイムテーブルはこの倍率（CSS px あたりの出力 px）で高精細に出力する
export const PREFERRED_EXPORT_SCALE = 4;
// iOS Safari のキャンバス1枚あたりの上限画素数（4096×4096）。超えると真っ白な画像になり保存に失敗する
export const MAX_CANVAS_PIXELS = 4096 * 4096;
// Chrome / Firefox のキャンバス1辺の上限
export const MAX_CANVAS_SIDE = 32767;
// 画像フッターの QR の標準表示サイズ（CSS px）
export const BASE_QR_CSS_SIZE = 120;
// QR の1マス（モジュール）に割り当てる最低出力 px。
// drawCrispQrCode で整数 px のマスとして描き直す前提で、3px 以上あれば jsQR で安定して読める。
// サイズ確定時の丸めで 3px 台に落ちても読めるよう 4px を目標にする
export const MIN_QR_PX_PER_MODULE = 4;

/**
 * キャプチャ倍率を決める。PREFERRED_EXPORT_SCALE を上限に、
 * 出力キャンバスが端末の上限画素数・1辺の上限を超えない範囲に収める。
 */
export function computeCaptureScale(width: number, height: number): number {
    // html2canvas は要素サイズを切り上げ、キャンバスは floor(サイズ × 倍率) で確保する
    const w = Math.ceil(width);
    const h = Math.ceil(height);
    if (w <= 0 || h <= 0) return PREFERRED_EXPORT_SCALE;

    const areaLimited = Math.sqrt(MAX_CANVAS_PIXELS / (w * h));
    const sideLimited = MAX_CANVAS_SIDE / Math.max(w, h);
    const scale = Math.min(PREFERRED_EXPORT_SCALE, areaLimited, sideLimited);
    // 小数第2位で切り捨て、丸め誤差で上限を超えないようにする
    return Math.floor(scale * 100) / 100;
}

/**
 * QR の表示サイズ（CSS px）を決める。倍率が下がっても1マスあたり
 * MIN_QR_PX_PER_MODULE px を確保できるよう、必要なら BASE_QR_CSS_SIZE より大きくする。
 * @param moduleCount 余白を含む QR の1辺のマス数
 * @param maxSize 表示できる最大サイズ（CSS px）
 */
export function computeQrDisplaySize(moduleCount: number, scale: number, maxSize: number): number {
    const required = Math.ceil((moduleCount * MIN_QR_PX_PER_MODULE) / scale);
    return Math.min(Math.max(BASE_QR_CSS_SIZE, required), maxSize);
}

interface QrModules {
    size: number;
    get(row: number, col: number): number;
}

/**
 * QR コードをキャンバス上に整数 px のマスでくっきり描き直す。
 *
 * html2canvas は QR 画像を小数倍率で縮小して描くため、マスの境界がにじみ、
 * 情報量の多い（バージョンの高い）QR は jsQR で読み取れなくなる。
 * 描画済みの QR 領域を白で塗りつぶし、各マスを整数 px の正方形として描き直す。
 *
 * @param area キャンバス上の QR 表示領域（出力 px、余白込み）
 * @param marginModules QR の周囲余白（マス数）
 */
export function drawCrispQrCode(
    ctx: CanvasRenderingContext2D,
    modules: QrModules,
    area: { x: number; y: number; size: number },
    marginModules: number
): void {
    const totalModules = modules.size + marginModules * 2;
    const modulePx = Math.max(1, Math.floor(area.size / totalModules));
    const drawnSize = totalModules * modulePx;
    const left = Math.round(area.x + (area.size - drawnSize) / 2) + marginModules * modulePx;
    const top = Math.round(area.y + (area.size - drawnSize) / 2) + marginModules * modulePx;

    ctx.save();
    // html2canvas が設定した拡大・平行移動を外し、出力 px 単位で描く
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#ffffff';
    // にじんだ元の QR を消す（周囲はもともと白背景なので、端の1px分を広めに塗っても見た目は変わらない）
    ctx.fillRect(Math.floor(area.x) - 1, Math.floor(area.y) - 1, Math.ceil(area.size) + 2, Math.ceil(area.size) + 2);
    ctx.fillStyle = '#000000';
    for (let row = 0; row < modules.size; row++) {
        for (let col = 0; col < modules.size; col++) {
            if (modules.get(row, col)) {
                ctx.fillRect(left + col * modulePx, top + row * modulePx, modulePx, modulePx);
            }
        }
    }
    ctx.restore();
}
