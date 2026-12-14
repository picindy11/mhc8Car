import React, { Component, ErrorInfo, ReactNode, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { mainDashboardHtml } from './legacy/templates/mainDashboardHtml';
import { modalsCoreHtml } from './legacy/templates/modalsCoreHtml';
import { modalsAdminHtml } from './legacy/templates/modalsAdminHtml';
import { form3ModalHtml } from './legacy/templates/form3ModalHtml';
import { initLegacyApp } from './legacy/modules/form3AnnualAndExports';
import { GoogleMapsRoutePanel } from './components/GoogleMapsRoutePanel';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิดในระบบ',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto text-xl">
              <i className="fa-solid fa-triangle-exclamation"></i>
            </div>
            <h2 className="font-heading font-bold text-lg text-slate-900">
              ระบบพบข้อผิดพลาดชั่วคราว
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              กรุณากดโหลดหน้าเว็บใหม่อีกครั้ง หากยังไม่สามารถใช้งานได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตหรือสิทธิ์การเข้าถึงคลาวด์ค่ะ
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-5 py-2.5 rounded-xl bg-moph-600 hover:bg-moph-700 text-white font-heading font-semibold text-sm shadow transition"
            >
              โหลดหน้าเว็บใหม่
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function LegacyAppContainer() {
  const [mapsMountEl, setMapsMountEl] = useState<HTMLElement | null>(null);

  const legacyMarkup = useMemo(
    () => ({
      __html: `${mainDashboardHtml}\n${modalsCoreHtml}\n${modalsAdminHtml}\n${form3ModalHtml}`,
    }),
    []
  );

  useEffect(() => {
    const cleanup = initLegacyApp();
    setMapsMountEl(document.getElementById('googleMapsPanelMount'));
    return () => {
      setMapsMountEl(null);
      cleanup();
    };
  }, []);

  return (
    <>
      <div className="min-h-screen flex flex-col" dangerouslySetInnerHTML={legacyMarkup} />
      {mapsMountEl ? createPortal(<GoogleMapsRoutePanel />, mapsMountEl) : null}
    </>
  );
}

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => {
      setMapsQuotaExceeded(true);
    };
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  return (
    <ErrorBoundary>
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <LegacyAppContainer />
    </ErrorBoundary>
  );
}
