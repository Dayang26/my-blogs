'use client';

import React, { useRef, type HTMLAttributes } from 'react';
import { CopyMorphButton } from '@/components/ui/copy-morph-button';

type PreProps = HTMLAttributes<HTMLPreElement> & {
  title?: string;
  filename?: string;
  'data-title'?: string;
  'data-filename'?: string;
  'data-language'?: string;
  'data-meta'?: string;
};

export function Pre({ children, className, title, filename, ...props }: PreProps) {
  const preRef = useRef<HTMLPreElement>(null);

  let language = props['data-language'] || '';
  let extractedTitle = title || filename || props['data-title'] || props['data-filename'] || '';

  if (React.isValidElement(children)) {
    const childProps = children.props as {
      className?: string;
      'data-language'?: string;
      'data-title'?: string;
      'data-meta'?: string;
      title?: string;
    };

    const classStr = childProps.className || '';
    const match = classStr.match(/language-([a-zA-Z0-9_\-]+)/);
    if (match && match[1]) {
      language = match[1];
    } else if (childProps['data-language']) {
      language = childProps['data-language'];
    }

    if (!extractedTitle) {
      if (childProps['data-title']) {
        extractedTitle = childProps['data-title'];
      } else if (childProps.title) {
        extractedTitle = childProps.title;
      } else if (childProps['data-meta']) {
        const metaTitleMatch = childProps['data-meta'].match(/(?:title|filename)=["']?([^"'\s]+)["']?/);
        if (metaTitleMatch && metaTitleMatch[1]) {
          extractedTitle = metaTitleMatch[1];
        }
      }
    }
  }

  return (
    <div className="group relative my-6 overflow-hidden rounded-2xl glass-card">
      {/* Code Header Bar */}
      <div className="flex h-10 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/75 px-4">
        <div className="flex items-center gap-2.5 overflow-hidden">
          {extractedTitle ? (
            <div className="flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--text-primary)] truncate">
              <svg
                className="h-3.5 w-3.5 text-[var(--accent)] flex-shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <span className="truncate">{extractedTitle}</span>
            </div>
          ) : null}

          {language && (
            <span className="rounded-full border border-[var(--border)] bg-[var(--surface-solid)]/60 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              {language}
            </span>
          )}
        </div>

        {/* Lettra-style Blur-Morph Copy Button */}
        <CopyMorphButton
          getText={() => preRef.current?.innerText || ''}
          label="复制"
          copiedLabel="已复制"
          ariaLabel="复制代码"
          title="复制代码"
          className="border border-transparent px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)] hover:border-[var(--border)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
        />
      </div>

      {/* Code Body */}
      <pre
        ref={preRef}
        className={`overflow-x-auto bg-[var(--code-bg)] p-4 font-mono text-[0.84375rem] leading-relaxed text-[var(--text-primary)] ${className || ''}`}
        {...props}
      >
        {children}
      </pre>
    </div>
  );
}
