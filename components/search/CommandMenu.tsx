'use client';

import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { type SearchIndexItem } from '@/types/blog';
import { formatBlogDate, getTagLabel } from '@/lib/blog-shared';
import { useTheme } from '@/components/theme/ThemeProvider';

type QuickAction = {
  id: 'toggle-theme' | 'go-blog' | 'go-home' | 'copy-rss';
  label: string;
  hint: string;
  keywords: string;
};

function HighlightText({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark
            key={i}
            className="rounded bg-[var(--accent-subtle)] px-0.5 font-semibold text-[var(--accent)]"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

export function CommandMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<SearchIndexItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [toastMsg, setToastMsg] = useState('');
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pressedOutsideRef = useRef(false);
  const hasFetchedRef = useRef(false);

  useEffect(() => {
    if (!isOpen || hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    fetch('/searchIndex.json')
      .then((res) => (res.ok ? res.json() : []))
      .then((data: SearchIndexItem[]) => {
        setItems(data);
      })
      .catch((err) => console.warn('CommandMenu search index error:', err));
  }, [isOpen]);

  const openMenu = useCallback(() => {
    setQuery('');
    setSelectedIndex(0);
    setToastMsg('');
    setIsOpen(true);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, []);

  const closeMenu = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    setIsOpen(false);
    setQuery('');
    setSelectedIndex(0);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dialogRef.current?.open) {
          closeMenu();
        } else {
          openMenu();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('open-command-menu', openMenu);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('open-command-menu', openMenu);
    };
  }, [openMenu, closeMenu]);

  const quickActions: QuickAction[] = useMemo(
    () => [
      {
        id: 'toggle-theme',
        label: resolvedTheme === 'dark' ? '切换为明亮雪线主题' : '切换为深邃极夜主题',
        hint: 'THEME',
        keywords: 'theme dark light 主题 明亮 暗黑 夜间',
      },
      {
        id: 'go-blog',
        label: '浏览全部技术文章',
        hint: 'ARCHIVE',
        keywords: 'blog archive posts 博客 全部 文章 归档',
      },
      {
        id: 'go-home',
        label: '返回 SnowLine 首页视窗',
        hint: 'HOME',
        keywords: 'home index 首页 主页 snowline',
      },
      {
        id: 'copy-rss',
        label: '复制 RSS 订阅链接',
        hint: 'RSS',
        keywords: 'rss feed xml 订阅 复制',
      },
    ],
    [resolvedTheme]
  );

  const executeAction = useCallback(
    async (id: QuickAction['id']) => {
      if (id === 'toggle-theme') {
        setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
        closeMenu();
      } else if (id === 'go-blog') {
        closeMenu();
        router.push('/blog');
      } else if (id === 'go-home') {
        closeMenu();
        router.push('/');
      } else if (id === 'copy-rss') {
        try {
          const url = `${window.location.origin}/rss.xml`;
          await navigator.clipboard.writeText(url);
          setToastMsg('已复制 RSS 订阅链接');
          setTimeout(() => closeMenu(), 650);
        } catch {
          closeMenu();
        }
      }
    },
    [resolvedTheme, setTheme, closeMenu, router]
  );

  const filteredActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return quickActions;
    return quickActions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.keywords.includes(q)
    );
  }, [quickActions, query]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return items.slice(0, 6);
    }
    return items.filter((item) => item.searchText.includes(q)).slice(0, 8);
  }, [items, query]);

  type CombinedOption =
    | { kind: 'action'; action: QuickAction }
    | { kind: 'post'; item: SearchIndexItem };

  const combinedOptions: CombinedOption[] = useMemo(() => {
    const list: CombinedOption[] = [];
    filteredActions.forEach((action) => list.push({ kind: 'action', action }));
    filteredItems.forEach((item) => list.push({ kind: 'post', item }));
    return list;
  }, [filteredActions, filteredItems]);

  const currentActiveIndex = Math.min(selectedIndex, Math.max(0, combinedOptions.length - 1));

  const triggerOption = (option: CombinedOption) => {
    if (option.kind === 'action') {
      void executeAction(option.action.id);
    } else {
      closeMenu();
      router.push(`/blog/${option.item.slug}`);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, combinedOptions.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + combinedOptions.length) % Math.max(1, combinedOptions.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const active = combinedOptions[currentActiveIndex];
      if (active) triggerOption(active);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    listRef.current
      ?.querySelector(`[data-option-index="${currentActiveIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, currentActiveIndex]);

  const isOutsidePanel = (e: React.PointerEvent<HTMLDialogElement>, panel: HTMLDivElement) => {
    const r = panel.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const handleDialogPointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    const panel = panelRef.current;
    if (!panel) return;
    pressedOutsideRef.current = isOutsidePanel(e, panel);
  };

  const handleDialogPointerUp = (e: React.PointerEvent<HTMLDialogElement>) => {
    const panel = panelRef.current;
    if (!panel) return;
    if (pressedOutsideRef.current && isOutsidePanel(e, panel)) {
      closeMenu();
    }
    pressedOutsideRef.current = false;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="全站搜索与快捷命令"
      onClose={() => {
        setIsOpen(false);
        setQuery('');
        setSelectedIndex(0);
      }}
      onPointerDown={handleDialogPointerDown}
      onPointerUp={handleDialogPointerUp}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="glass-dialog"
    >
      <div
        ref={panelRef}
        className="glass-dialog-panel glass-overlay mx-auto w-full max-w-[640px] rounded-3xl overflow-hidden"
      >
        {/* Spotlight Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4">
          <svg
            className="h-5 w-5 text-[var(--accent)] flex-shrink-0"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="搜索文章标题、正文关键词或输入指令..."
            aria-label="搜索全站文章或快捷指令"
            autoFocus
            className="w-full bg-transparent font-sans text-base text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
          />
          {toastMsg ? (
            <span className="flex-shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-500">
              {toastMsg}
            </span>
          ) : (
            <button
              type="button"
              onClick={closeMenu}
              className="hidden sm:inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
              title="关闭搜索"
            >
              ESC
            </button>
          )}
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          role="listbox"
          aria-activedescendant={combinedOptions.length > 0 ? `search-option-${currentActiveIndex}` : undefined}
          className="max-h-[400px] overflow-y-auto p-2.5"
        >
          {combinedOptions.length > 0 ? (
            <div className="flex flex-col gap-1">
              {filteredActions.length > 0 && (
                <>
                  <div className="px-3 py-1.5 font-mono text-[10.5px] font-medium tracking-wider text-[var(--text-muted)] uppercase">
                    [ QUICK ACTIONS · 快捷指令 ]
                  </div>
                  {filteredActions.map((action, actionIdx) => {
                    const isSelected = actionIdx === currentActiveIndex;
                    return (
                      <button
                        key={action.id}
                        id={`search-option-${actionIdx}`}
                        data-option-index={actionIdx}
                        role="option"
                        aria-selected={isSelected}
                        type="button"
                        onClick={() => void executeAction(action.id)}
                        onMouseEnter={() => setSelectedIndex(actionIdx)}
                        className={`flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-all duration-150 ${
                          isSelected
                            ? 'bg-[var(--accent-subtle)] shadow-[inset_0_1px_0_var(--glass-specular-top)] ring-1 ring-[var(--accent)]/30'
                            : 'hover:bg-[var(--surface-hover)]/60'
                        }`}
                      >
                        <span
                          className={`font-sans text-xs sm:text-sm font-medium ${
                            isSelected ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          <HighlightText text={action.label} query={query} />
                        </span>
                        <span className="rounded-full border border-[var(--border)] bg-[var(--surface)]/70 px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                          {action.hint}
                        </span>
                      </button>
                    );
                  })}
                </>
              )}

              {filteredItems.length > 0 && (
                <>
                  <div className="mt-1 px-3 py-1.5 font-mono text-[10.5px] font-medium tracking-wider text-[var(--text-muted)] uppercase">
                    {query ? '[ MATCHED POSTS · 匹配文章 ]' : '[ RECENT POSTS · 近期推荐 ]'}
                  </div>
                  {filteredItems.map((item, itemIdx) => {
                    const globalIdx = filteredActions.length + itemIdx;
                    const isSelected = globalIdx === currentActiveIndex;
                    const q = query.trim().toLowerCase();
                    const showBodyMatch =
                      q.length > 0 &&
                      item.plainSnippet &&
                      !item.title.toLowerCase().includes(q) &&
                      !item.excerpt.toLowerCase().includes(q);

                    return (
                      <button
                        key={item.slug}
                        id={`search-option-${globalIdx}`}
                        data-option-index={globalIdx}
                        role="option"
                        aria-selected={isSelected}
                        type="button"
                        onClick={() => {
                          closeMenu();
                          router.push(`/blog/${item.slug}`);
                        }}
                        onMouseEnter={() => setSelectedIndex(globalIdx)}
                        className={`flex flex-col gap-1 rounded-2xl px-3.5 py-3 text-left transition-all duration-150 ${
                          isSelected
                            ? 'bg-[var(--accent-subtle)] shadow-[inset_0_1px_0_var(--glass-specular-top)] ring-1 ring-[var(--accent)]/30'
                            : 'hover:bg-[var(--surface-hover)]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-editorial text-base font-medium line-clamp-1 ${
                              isSelected ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                            }`}
                          >
                            <HighlightText text={item.title} query={query} />
                          </span>
                          <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums flex-shrink-0">
                            {item.readMinutes} 分钟
                          </span>
                        </div>
                        <p className="line-clamp-1 font-sans text-xs text-[var(--text-secondary)]">
                          <HighlightText
                            text={showBodyMatch ? item.plainSnippet || item.excerpt : item.excerpt}
                            query={query}
                          />
                        </p>
                        <div className="flex items-center gap-2 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                          <span>{formatBlogDate(item.date)}</span>
                          <span>·</span>
                          <span className="text-[var(--accent)]">
                            {item.tags.map(getTagLabel).join(' · ')}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="font-sans text-sm text-[var(--text-muted)]">
                没有找到与 &quot;{query}&quot; 相关的文章或指令
              </p>
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--surface)]/50 px-5 py-2.5 font-mono text-[11px] text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="rounded-md border border-[var(--border)] bg-[var(--surface-solid)]/60 px-1.5 py-0.5 text-[10px]">↑</kbd>
              <kbd className="rounded-md border border-[var(--border)] bg-[var(--surface-solid)]/60 px-1.5 py-0.5 text-[10px]">↓</kbd>
              <span className="ml-0.5">导航</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded-md border border-[var(--border)] bg-[var(--surface-solid)]/60 px-1.5 py-0.5 text-[10px]">↵</kbd>
              <span className="ml-0.5">执行</span>
            </span>
          </div>
          <span>
            <kbd className="rounded-md border border-[var(--border)] bg-[var(--surface-solid)]/60 px-1.5 py-0.5 text-[10px]">ESC</kbd> 退出
          </span>
        </div>
      </div>
    </dialog>
  );
}
