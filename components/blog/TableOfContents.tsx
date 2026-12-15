'use client';

import React, { useEffect, useRef, useState } from 'react';

type TocItem = {
  id: string;
  text: string;
  level: number;
};

export function TableOfContents({ articleSelector = '.mdx-content' }: { articleSelector?: string }) {
  const [headings, setHeadings] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const article = document.querySelector(articleSelector);
    if (!article) return;

    const elements = Array.from(article.querySelectorAll('h2, h3')) as HTMLElement[];
    const items: TocItem[] = [];

    elements.forEach((el, index) => {
      let id = el.id;
      if (!id) {
        id = el.textContent
          ? el.textContent.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^\w\u4e00-\u9fa5-]/g, '')
          : `heading-${index}`;
        el.id = id;
      }

      items.push({
        id,
        text: el.textContent || '',
        level: el.tagName === 'H2' ? 2 : 3,
      });
    });

    const frameId = requestAnimationFrame(() => {
      setHeadings(items);
      const firstHeading = items[0];
      if (firstHeading) {
        setActiveId((prev) => prev || firstHeading.id);
      }
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      {
        rootMargin: '0px 0px -70% 0px',
        threshold: 0.1,
      }
    );

    elements.forEach((el) => observer.observe(el));

    return () => {
      cancelAnimationFrame(frameId);
      elements.forEach((el) => observer.unobserve(el));
      observer.disconnect();
    };
  }, [articleSelector]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (mobileWrapRef.current && !mobileWrapRef.current.contains(e.target as Node)) {
        setMobileOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [mobileOpen]);

  if (headings.length < 2) {
    return null;
  }

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
      setActiveId(id);
      setMobileOpen(false);
      window.history.pushState(null, '', `#${id}`);
    }
  };

  const renderLinks = () => (
    <nav className="flex flex-col gap-0.5 text-xs" aria-label="文章目录导航">
      {headings.map((h) => {
        const isActive = activeId === h.id;
        return (
          <a
            key={h.id}
            href={`#${h.id}`}
            onClick={(e) => handleClick(e, h.id)}
            className={`group flex items-center gap-2 rounded-xl px-2.5 py-1.5 transition-all duration-200 ${
              h.level === 3 ? 'pl-5' : ''
            } ${
              isActive
                ? 'bg-[var(--accent-subtle)] font-semibold text-[var(--accent)] shadow-[inset_0_1px_0_var(--glass-specular-top)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--surface-hover)]/60 hover:text-[var(--text-primary)]'
            }`}
            title={h.text}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 flex-shrink-0 rounded-full transition-all duration-200 ${
                isActive
                  ? 'scale-110 bg-[var(--accent)] shadow-[0_0_6px_var(--accent)]'
                  : 'bg-[var(--border)] group-hover:bg-[var(--text-muted)]'
              }`}
            />
            <span className="line-clamp-1">{h.text}</span>
          </a>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sticky TOC */}
      <div className="hidden xl:block xl:w-64 xl:pl-8">
        <aside className="sticky top-24 max-h-[calc(100vh-8rem)] w-60 overflow-y-auto rounded-3xl glass-card p-4">
          <div className="flex items-center justify-between px-2 pb-3 font-mono text-[10.5px] font-semibold tracking-wider text-[var(--text-primary)] uppercase">
            <span className="flex items-center gap-2">
              <svg
                className="h-3.5 w-3.5 text-[var(--accent)]"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h10M4 18h14" />
              </svg>
              <span>文章目录</span>
            </span>
            <span className="text-[var(--text-muted)] tabular-nums">[ {headings.length} ]</span>
          </div>

          {renderLinks()}
        </aside>
      </div>

      {/* Mobile / Tablet Floating TOC Pill & Popover */}
      <div ref={mobileWrapRef} className="fixed bottom-7 left-6 z-40 xl:hidden">
        {mobileOpen && (
          <div className="glass-overlay mb-3 max-h-[55vh] w-[min(19rem,calc(100vw-3rem))] overflow-y-auto rounded-3xl p-4 animate-fade-in">
            <div className="mb-2.5 flex items-center justify-between px-2 font-mono text-[10.5px] font-semibold tracking-wider text-[var(--accent)] uppercase">
              <span>[ 文章目录 ]</span>
              <span className="text-[var(--text-muted)] tabular-nums">{headings.length} 节</span>
            </div>
            {renderLinks()}
          </div>
        )}

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="打开文章目录"
          className="glass-pill inline-flex h-11 items-center gap-2 rounded-full px-4 font-sans text-xs font-medium text-[var(--text-primary)] transition-transform active:scale-95"
        >
          <svg
            className="h-3.5 w-3.5 text-[var(--accent)]"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h10M4 18h14" />
          </svg>
          <span>目录</span>
        </button>
      </div>
    </>
  );
}
