import { useEffect } from 'react';

/**
 * モーダル表示中に背面（ページ本体）がスクロールしないよう固定する。
 *
 * iOS Safari は body の overflow: hidden だけではタッチスクロールを止められないため、
 * body を position: fixed にして現在のスクロール位置で固定し、解除時に位置を戻す。
 * モーダルが重なる場合に備え、参照カウントで最後の1つが閉じたときだけ解除する。
 */

let lockCount = 0;
let savedScrollY = 0;
let savedBodyStyle: Pick<
    CSSStyleDeclaration,
    'position' | 'top' | 'left' | 'right' | 'overflow' | 'paddingRight'
> | null = null;

function lock(): void {
    lockCount += 1;
    if (lockCount > 1) return;

    const body = document.body;
    savedScrollY = window.scrollY;
    savedBodyStyle = {
        position: body.style.position,
        top: body.style.top,
        left: body.style.left,
        right: body.style.right,
        overflow: body.style.overflow,
        paddingRight: body.style.paddingRight,
    };

    // PC でスクロールバーが消える分だけ余白を足し、背面のレイアウトがずれないようにする
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    body.style.position = 'fixed';
    body.style.top = `-${savedScrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
        body.style.paddingRight = `${scrollbarWidth}px`;
    }
}

function unlock(): void {
    if (lockCount === 0) return;
    lockCount -= 1;
    if (lockCount > 0) return;

    if (savedBodyStyle) {
        Object.assign(document.body.style, savedBodyStyle);
        savedBodyStyle = null;
    }
    window.scrollTo(0, savedScrollY);
}

export function useBodyScrollLock(active: boolean = true): void {
    useEffect(() => {
        if (!active) return;
        lock();
        return unlock;
    }, [active]);
}
