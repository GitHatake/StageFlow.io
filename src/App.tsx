import { useState, useRef, useCallback } from 'react';
import html2canvas from 'html2canvas';
import QRCode from 'qrcode';
import { compressEventData } from './utils/dataCompression';
import { BASE_QR_CSS_SIZE, computeCaptureScale, computeQrDisplaySize, drawCrispQrCode } from './utils/imageExport';
import { sanitizeFilename } from './utils/timeCalculation';
import { useAppStore, useCurrentEvent } from './store/useAppStore';
import { SetupWizard } from './components/SetupWizard';
import { TeamRegistrationScreen } from './components/TeamRegistrationScreen';
import { TimetableScreen } from './components/TimetableScreen';
import { MemberTimelineScreen } from './components/MemberTimelineScreen';
import { SettingsModal } from './components/SettingsModal';
import { ShareModal } from './components/ShareModal';
import { ImagePreviewModal } from './components/ImagePreviewModal';
import { Users, Calendar, UserCheck, Settings, Share2 } from 'lucide-react';
import './index.css';

// Quiet zone around the QR code, in modules
const QR_MARGIN_MODULES = 1;
// Strongest error correction first; large events fall back to lower levels so the data still fits
const QR_ERROR_CORRECTION_LEVELS = ['Q', 'M', 'L'] as const;

/** Build the restore QR, or null when the data is too large even at the lowest error correction */
function createRestoreQr(data: string) {
  for (const errorCorrectionLevel of QR_ERROR_CORRECTION_LEVELS) {
    try {
      return { errorCorrectionLevel, modules: QRCode.create(data, { errorCorrectionLevel }).modules };
    } catch (error) {
      // qrcode throws this when the data does not fit at this level; anything else is a real failure
      if (!(error instanceof Error && error.message.includes('too big'))) throw error;
    }
  }
  return null;
}
// Padding of the QR footer in the exported image (CSS px)
const FOOTER_PADDING = 32;

interface ExportedImage {
  file: File;
  previewUrl: string;
}

function MainApp() {
  const event = useCurrentEvent();
  const { currentTab, setCurrentTab } = useAppStore();
  const [showSettings, setShowSettings] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportedImage, setExportedImage] = useState<ExportedImage | null>(null);
  const timetableRef = useRef<HTMLDivElement>(null);

  const handleExportImage = useCallback(async () => {
    if (!timetableRef.current || !event) return;

    setIsExporting(true);
    let wrapper: HTMLDivElement | null = null;
    try {
      // 1. Generate QR Code (data for "Restore from Image")
      const compressedData = compressEventData(event);
      const qr = createRestoreQr(compressedData);
      const qrDataUrl = qr && await QRCode.toDataURL(compressedData, {
        errorCorrectionLevel: qr.errorCorrectionLevel,
        margin: QR_MARGIN_MODULES, // Slight margin to ensure quiet zone
        width: 1024, // High resolution source; it is redrawn crisply after capture
        color: {
          dark: '#000000',
          light: '#ffffff',
        },
      });

      // 2. Create Wrapper for Capture
      wrapper = document.createElement('div');
      wrapper.style.position = 'fixed';
      wrapper.style.top = '-10000px';
      wrapper.style.left = '-10000px';
      wrapper.style.width = `${timetableRef.current.scrollWidth}px`; // Match content width
      wrapper.style.backgroundColor = '#fff5f7'; // Theme bg
      wrapper.style.color = '#333';
      wrapper.style.fontFamily = '"Zen Maru Gothic", sans-serif';
      document.body.appendChild(wrapper);

      // 3. Create Header
      const header = document.createElement('div');
      header.style.display = 'flex';
      header.style.flexDirection = 'column'; // Stack vertically
      header.style.alignItems = 'center'; // Center horizontally
      header.style.justifyContent = 'center';
      header.style.padding = '32px';
      header.style.background = 'linear-gradient(180deg, #fff0f5 0%, #fff 100%)'; // Top-to-bottom gradient
      header.style.borderBottom = '1px solid rgba(0,0,0,0.05)';
      header.style.textAlign = 'center';

      // Logo/Title Section
      const titleSection = document.createElement('div');
      titleSection.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center; gap: 12px;">
          <img src="pwa-192x192.png" style="width: 64px; height: 64px; border-radius: 16px; object-fit: cover; box-shadow: 0 4px 6px rgba(0,0,0,0.1);" alt="StageFlow Logo" />
          <div>
            <h1 style="margin: 0; font-size: 32px; color: #1f2937; line-height: 1.2;"></h1>
            <p style="margin: 8px 0 0; font-size: 14px; color: #6b7280;">Produced by StageFlow</p>
          </div>
        </div>
      `;
      // Set the event name as text (it may come from a shared file/QR, so never parse it as HTML)
      titleSection.querySelector('h1')!.textContent = event.name;

      header.appendChild(titleSection);
      wrapper.appendChild(header);

      // 4. Clone Timetable
      const timetableClone = timetableRef.current.cloneNode(true) as HTMLElement;
      timetableClone.style.padding = '32px';
      // Force width to match wrapper
      timetableClone.style.width = '100%';
      timetableClone.style.boxSizing = 'border-box';
      // Remove any scrollbars or max-heights from the clone if present
      timetableClone.style.height = 'auto';
      timetableClone.style.overflow = 'visible';
      // Drag handles, editing buttons and hints (.screen-only) are for on-screen editing only
      timetableClone.querySelectorAll('.drag-handle, .screen-only').forEach((el) => el.remove());
      timetableClone.querySelectorAll('.perf-card.has-handle').forEach((el) => el.classList.remove('has-handle'));

      wrapper.appendChild(timetableClone);

      // 5. Create Footer (QR)
      const footer = document.createElement('div');
      footer.style.display = 'flex';
      footer.style.justifyContent = 'center';
      footer.style.padding = `${FOOTER_PADDING}px`;
      footer.style.background = 'white';
      footer.style.borderTop = '1px solid rgba(0,0,0,0.05)';

      const qrSection = document.createElement('div');
      qrSection.style.display = 'flex';
      qrSection.style.flexDirection = 'column';
      qrSection.style.alignItems = 'center';
      qrSection.style.gap = '8px';
      qrSection.innerHTML = qrDataUrl ? `
        <img src="${qrDataUrl}" style="width: ${BASE_QR_CSS_SIZE}px; height: ${BASE_QR_CSS_SIZE}px; display: block;" />
        <div style="text-align: center;">
          <p style="margin: 0; font-size: 10px; font-weight: bold; color: #4b5563;">Scan to Restore</p>
          <p style="margin: 0; font-size: 8px; color: #9ca3af;">データ復元用QR</p>
        </div>
      ` : `
        <p style="margin: 0; font-size: 10px; color: #9ca3af; text-align: center;">
          データが大きいため、復元用QRコードは省略しました
        </p>
      `;

      footer.appendChild(qrSection);
      wrapper.appendChild(footer);

      // 6. Decide the capture scale
      // Keep the canvas within iOS Safari's size limit (a larger canvas is rendered blank),
      // then enlarge the QR if needed so it stays readable at that scale.
      const qrImg = qrSection.querySelector('img');
      let rect = wrapper.getBoundingClientRect();
      let scale = computeCaptureScale(rect.width, rect.height);
      if (qr && qrImg) {
        // Number of modules per side including the margin (used to keep the QR readable)
        const qrModuleCount = qr.modules.size + QR_MARGIN_MODULES * 2;
        const maxQrSize = rect.width - FOOTER_PADDING * 2;
        let qrSize = BASE_QR_CSS_SIZE;
        // A larger QR makes the image taller, which can lower the scale again, so repeat until it settles
        for (let i = 0; i < 3; i++) {
          const needed = computeQrDisplaySize(qrModuleCount, scale, maxQrSize);
          if (needed <= qrSize) break;
          qrSize = needed;
          qrImg.style.width = `${qrSize}px`;
          qrImg.style.height = `${qrSize}px`;
          rect = wrapper.getBoundingClientRect();
          scale = computeCaptureScale(rect.width, rect.height);
        }
      }
      const qrRect = qrImg?.getBoundingClientRect();

      // 7. Capture
      const canvas = await html2canvas(wrapper, {
        backgroundColor: '#fff5f7',
        scale,
        useCORS: true,
        logging: false,
      });

      // html2canvas blurs the QR when scaling it; redraw it with whole-pixel modules so it can be restored
      if (qr && qrRect) {
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D コンテキストを取得できませんでした');
        drawCrispQrCode(ctx, qr.modules, {
          x: (qrRect.left - rect.left) * scale,
          y: (qrRect.top - rect.top) * scale,
          size: qrRect.width * scale,
        }, QR_MARGIN_MODULES);
      }

      // 8. Show preview (saving/sharing needs a fresh tap on iOS, so it is done from the preview)
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) resolve(result);
          else reject(new Error('画像データを作成できませんでした'));
        }, 'image/png');
      });
      // Release the large canvas right away (iOS Safari has a total canvas memory limit)
      canvas.width = 0;
      canvas.height = 0;

      const file = new File([blob], `${sanitizeFilename(event.name)}_タイムテーブル.png`, { type: 'image/png' });
      setExportedImage({ file, previewUrl: URL.createObjectURL(file) });
    } catch (error) {
      console.error('画像エクスポートエラー:', error);
      alert('画像の保存に失敗しました');
    } finally {
      wrapper?.remove();
      setIsExporting(false);
    }
  }, [event]);

  const handleClosePreview = () => {
    if (exportedImage) URL.revokeObjectURL(exportedImage.previewUrl);
    setExportedImage(null);
  };

  if (!event) {
    return (
      <div className="empty-state" style={{ marginTop: '4rem' }}>
        <p>イベントが見つかりません</p>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <h1 style={{ fontSize: '1.125rem' }}>{event.name}</h1>
          <div className="flex gap-sm">
            {currentTab === 'timetable' && (
              <button
                className="btn btn-secondary"
                onClick={() => setShowShareModal(true)}
                style={{ gap: '6px' }}
              >
                <Share2 size={18} />
                <span style={{ fontSize: '0.875rem' }}>保存・共有</span>
              </button>
            )}
            <button
              className="btn btn-icon btn-secondary"
              title="設定"
              onClick={() => setShowSettings(true)}
            >
              <Settings size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="main" style={{ paddingBottom: '80px' }}>
        {currentTab === 'teams' && <TeamRegistrationScreen />}
        {currentTab === 'timetable' && <TimetableScreen ref={timetableRef} />}
        {currentTab === 'members' && <MemberTimelineScreen />}
      </main>

      {/* Bottom Tab Navigation */}
      <nav className="bottom-nav">
        <button
          className={`nav-tab ${currentTab === 'teams' ? 'active' : ''}`}
          onClick={() => setCurrentTab('teams')}
        >
          <Users size={20} />
          <span>チーム登録</span>
        </button>
        <button
          className={`nav-tab ${currentTab === 'timetable' ? 'active' : ''}`}
          onClick={() => setCurrentTab('timetable')}
        >
          <Calendar size={20} />
          <span>タイムテーブル</span>
        </button>
        <button
          className={`nav-tab ${currentTab === 'members' ? 'active' : ''}`}
          onClick={() => setCurrentTab('members')}
        >
          <UserCheck size={20} />
          <span>メンバー確認</span>
        </button>
      </nav>

      {/* Export Loading Overlay */}
      {isExporting && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: 'var(--spacing-xl)',
            borderRadius: 'var(--radius-lg)',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: '1.5rem', marginBottom: 'var(--spacing-md)' }}>📸</div>
            <p>画像を生成中...</p>
          </div>
        </div>
      )}

      {showShareModal && (
        <ShareModal
          onClose={() => setShowShareModal(false)}
          onExportImage={handleExportImage}
          isExportingImage={isExporting}
        />
      )}
      {exportedImage && (
        <ImagePreviewModal
          file={exportedImage.file}
          previewUrl={exportedImage.previewUrl}
          onClose={handleClosePreview}
        />
      )}
      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
}

function App() {
  const { isSetupComplete, _hasHydrated } = useAppStore();

  if (!_hasHydrated) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">データを読み込んでいます...</p>
        </div>
      </div>
    );
  }

  if (!isSetupComplete) {
    return <SetupWizard />;
  }

  return <MainApp />;
}

export default App;
