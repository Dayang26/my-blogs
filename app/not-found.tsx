'use client';

import Link from 'next/link';

export default function NotFound() {
  const handleOpenSearch = () => {
    window.dispatchEvent(new CustomEvent('open-command-menu'));
  };

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-[780px] flex-col items-center justify-center px-6 py-16 text-center">
      <div className="w-full rounded-3xl glass-card p-8 sm:p-12 animate-fade-in">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full glass-pill px-3.5 py-1 font-mono text-[11px] font-medium tracking-wider text-[var(--accent)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
          <span>[ 404 · PAGE NOT FOUND ]</span>
        </div>

        <h1 className="font-editorial text-6xl sm:text-7xl font-medium tracking-tight text-[var(--text-primary)]">
          404
        </h1>

        <p className="mx-auto mt-4 max-w-md font-sans text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
          这片雪线之外尚未留下足迹。页面可能已被移动，或者链接拼写有误。
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-6 py-2.5 font-sans text-xs sm:text-sm font-semibold text-[var(--accent-fg)] shadow-[0_8px_24px_-4px_var(--accent-glow)] transition-transform active:scale-95"
          >
            <span>返回首页</span>
          </Link>

          <Link
            href="/blog"
            className="glass-button inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 font-sans text-xs sm:text-sm font-medium text-[var(--text-primary)]"
          >
            <span>浏览全部文章</span>
          </Link>

          <button
            type="button"
            onClick={handleOpenSearch}
            className="glass-button inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 font-mono text-xs text-[var(--text-secondary)] hover:text-[var(--accent)]"
          >
            <span>搜索文章 (⌘K)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
