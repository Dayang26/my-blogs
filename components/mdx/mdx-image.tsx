'use client';

import React, { useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

type MdxImageProps = React.ImgHTMLAttributes<HTMLImageElement>;

const subscribe = () => () => {};

export function MdxImage({ src, alt, className, ...props }: MdxImageProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const pressedOutsideRef = useRef(false);
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  if (!src) return null;

  const openLightbox = () => {
    setZoomOpen(true);
    requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (dialog && !dialog.open) {
        dialog.showModal();
      }
    });
  };

  const closeLightbox = () => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    setZoomOpen(false);
  };

  const isOutsidePanel = (e: React.PointerEvent<HTMLDialogElement>, panel: HTMLDivElement) => {
    const r = panel.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <span className="my-6 block">
      <button
        type="button"
        onClick={openLightbox}
        aria-label={alt ? `放大查看图片: ${alt}` : '放大查看图片'}
        className="group relative block w-full overflow-hidden rounded-3xl glass-card p-1.5 text-left transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        <span className="relative block overflow-hidden rounded-2xl bg-[var(--code-bg)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt || ''}
            loading="lazy"
            decoding="async"
            className={`block h-auto w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.015] ${className || ''}`}
            {...props}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full glass-pill px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--text-primary)] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          >
            <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3M11 8v6M8 11h6" />
            </svg>
            <span>放大</span>
          </span>
        </span>
      </button>

      {alt && (
        <span className="mt-2.5 block text-center font-sans text-xs text-[var(--text-muted)]">
          {alt}
        </span>
      )}

      {/* Render Top-Layer Lightbox Dialog in document.body to avoid <p><dialog> HTML nesting hydration mismatch */}
      {mounted &&
        createPortal(
          <dialog
            ref={dialogRef}
            aria-label={alt || '图片放大预览'}
            onClose={() => setZoomOpen(false)}
            onPointerDown={(e) => {
              const panel = panelRef.current;
              if (panel) pressedOutsideRef.current = isOutsidePanel(e, panel);
            }}
            onPointerUp={(e) => {
              const panel = panelRef.current;
              if (panel && pressedOutsideRef.current && isOutsidePanel(e, panel)) {
                closeLightbox();
              }
              pressedOutsideRef.current = false;
            }}
            className="glass-dialog items-center justify-center p-4 sm:p-8"
          >
            <div
              ref={panelRef}
              className="glass-dialog-panel glass-overlay relative mx-auto flex max-h-[86dvh] max-w-[min(92vw,1120px)] flex-col overflow-hidden rounded-3xl p-2 sm:p-3"
            >
              <button
                type="button"
                onClick={closeLightbox}
                autoFocus
                aria-label="关闭大图预览"
                className="glass-pill absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-primary)] transition-transform hover:scale-105 active:scale-95"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>

              {zoomOpen && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={src}
                  alt={alt || ''}
                  className="max-h-[76dvh] w-auto max-w-full rounded-2xl object-contain"
                />
              )}

              {alt && (
                <div className="px-3 pt-2.5 pb-1 text-center font-sans text-xs text-[var(--text-secondary)]">
                  {alt}
                </div>
              )}
            </div>
          </dialog>,
          document.body
        )}
    </span>
  );
}
