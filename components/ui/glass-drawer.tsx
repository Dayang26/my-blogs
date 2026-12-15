'use client';

import React, { useCallback, useEffect, useId, useRef } from 'react';

type GlassDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
};

export function GlassDrawer({
  open,
  onOpenChange,
  title,
  eyebrow = '[FIELD NOTES]',
  children,
}: GlassDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const titleId = useId();
  const isClosingRef = useRef(false);

  const scrollToClosed = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    isClosingRef.current = true;
    scroller.scrollTo({ left: 0, behavior: 'auto' });
  }, []);

  // 打开抽屉流程（按 scroll-initial-target 渐进增强）
  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) return;

    if (open && !dialog.open) {
      isClosingRef.current = false;
      dialog.showModal();

      const openScroll = async () => {
        if (!window.CSS?.supports?.('scroll-initial-target', 'nearest')) {
          scroller.scrollTo({ left: 0, behavior: 'instant' as ScrollBehavior });
          await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
        }
        scroller.scrollTo({ left: sheet.offsetWidth, behavior: 'auto' });
      };

      void openScroll();
    } else if (!open && dialog.open && !isClosingRef.current) {
      scrollToClosed();
    }
  }, [open, scrollToClosed]);

  // 用 IntersectionObserver 监听抽屉是否完全离开视口后再调用 dialog.close()
  useEffect(() => {
    const dialog = dialogRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !sheet) return;

    const visibleThreshold = Math.max(0.01, 1 / Math.max(320, window.innerWidth));
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && dialog.open && isClosingRef.current) {
          dialog.close();
          isClosingRef.current = false;
          onOpenChange(false);
        }
      },
      { root: dialog, threshold: [visibleThreshold, 1] }
    );

    observer.observe(sheet);
    return () => observer.disconnect();
  }, [onOpenChange]);

  // 不支持 scroll-driven animation 时用 JS 同步遮罩透明度
  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) return;
    if (window.CSS?.supports?.('animation-timeline', 'scroll()')) return;

    const handleScroll = () => {
      const width = sheet.offsetWidth || 1;
      const ratio = Math.min(1, Math.max(0, scroller.scrollLeft / width));
      dialog.style.setProperty('--drawer-backdrop', String(ratio));
    };

    scroller.addEventListener('scroll', handleScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', handleScroll);
  }, []);

  // 监听用户向左滑出抽屉（未经过点击关闭按钮时）
  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) return;

    const onScrollEnd = () => {
      if (dialog.open && scroller.scrollLeft < sheet.offsetWidth * 0.15) {
        dialog.close();
        isClosingRef.current = false;
        onOpenChange(false);
      }
    };

    scroller.addEventListener('scrollend', onScrollEnd);
    return () => scroller.removeEventListener('scrollend', onScrollEnd);
  }, [onOpenChange]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const sheet = sheetRef.current;
    if (sheet && !sheet.contains(e.target as Node)) {
      scrollToClosed();
    }
  };

  const handleCancel = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    if (e.cancelable) {
      e.preventDefault();
      scrollToClosed();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClick={handleBackdropClick}
      onCancel={handleCancel}
      onClose={() => {
        isClosingRef.current = false;
        onOpenChange(false);
      }}
      className="glass-drawer"
    >
      <div ref={scrollerRef} className="glass-drawer-scroller">
        {/* 左侧透明占位列：用于左滑关闭与点击轻触关闭 */}
        <div className="glass-drawer-spacer" aria-hidden="true" />

        {/* 右侧羽化液态玻璃抽屉面板 */}
        <aside ref={sheetRef} className="glass-drawer-sheet">
          <header className="flex items-center justify-between gap-4 border-b border-[var(--border)] px-6 py-5">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[10.5px] font-medium tracking-wider text-[var(--accent)] uppercase">
                {eyebrow}
              </span>
              <h2 id={titleId} className="font-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
                {title}
              </h2>
            </div>

            <button
              type="button"
              onClick={scrollToClosed}
              autoFocus
              aria-label="关闭侧边抽屉"
              className="glass-button flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </header>

          <div className="p-6 text-sm leading-relaxed text-[var(--text-secondary)]">
            {children}
          </div>
        </aside>
      </div>
    </dialog>
  );
}
