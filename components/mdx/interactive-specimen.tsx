'use client';

import React, { useState } from 'react';
import { CopyMorphButton } from '@/components/ui/copy-morph-button';

type InteractiveSpecimenProps = {
  title?: string;
  eyebrow?: string;
  code?: string;
  preset?: 'typography' | 'liquid-glass';
  children?: React.ReactNode;
};

export function InteractiveSpecimen({
  title = '交互标本实验室',
  eyebrow = '[ SPECIMEN ]',
  code,
  preset = 'liquid-glass',
  children,
}: InteractiveSpecimenProps) {
  const [viewMode, setViewMode] = useState<'preview' | 'code'>('preview');
  const [blurPx, setBlurPx] = useState(24);
  const [trackingEm, setTrackingEm] = useState(0.06);
  const [lineHeight, setLineHeight] = useState(1.5);

  const defaultCode =
    preset === 'typography'
      ? `.specimen-type {\n  letter-spacing: ${trackingEm.toFixed(2)}em;\n  line-height: ${lineHeight.toFixed(2)};\n}`
      : `.liquid-glass {\n  backdrop-filter: blur(${blurPx}px) saturate(180%);\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.75);\n}`;

  const displayCode = code || defaultCode;

  return (
    <section className="my-8 overflow-hidden rounded-3xl glass-card">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)]/75 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10.5px] font-semibold tracking-wider text-[var(--accent)]">
            {eyebrow}
          </span>
          <span className="font-heading text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
            {title}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)]/70 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`rounded-full px-2.5 py-1 font-mono text-[10.5px] transition-colors ${
                viewMode === 'preview'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              预览
            </button>
            <button
              type="button"
              onClick={() => setViewMode('code')}
              className={`rounded-full px-2.5 py-1 font-mono text-[10.5px] transition-colors ${
                viewMode === 'code'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              &lt;/&gt;
            </button>
          </div>

          {viewMode === 'code' && (
            <CopyMorphButton
              getText={() => displayCode}
              label="复制"
              copiedLabel="已复制"
              className="border border-[var(--border)] bg-[var(--surface)]/70 px-2.5 py-1 font-mono text-[10.5px] text-[var(--text-secondary)]"
            />
          )}
        </div>
      </div>

      {/* Body */}
      {viewMode === 'code' ? (
        <pre className="overflow-x-auto bg-[var(--code-bg)] p-5 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
          <code>{displayCode}</code>
        </pre>
      ) : (
        <div className="p-5 sm:p-6">
          {children ? (
            children
          ) : preset === 'typography' ? (
            <div className="flex flex-col gap-5">
              <div className="flex min-h-[140px] items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)]/60 p-6 text-center">
                <p
                  className="font-editorial text-2xl sm:text-3xl text-[var(--text-primary)] transition-all duration-150"
                  style={{ letterSpacing: `${trackingEm}em`, lineHeight }}
                >
                  SnowLine — Living Typography
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                  <span className="flex justify-between">
                    <span>字距 (letter-spacing)</span>
                    <span className="text-[var(--accent)]">{trackingEm.toFixed(2)}em</span>
                  </span>
                  <input
                    type="range"
                    min="-0.04"
                    max="0.24"
                    step="0.01"
                    value={trackingEm}
                    onChange={(e) => setTrackingEm(parseFloat(e.target.value))}
                  />
                </label>
                <label className="flex flex-col gap-1.5 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                  <span className="flex justify-between">
                    <span>行高 (line-height)</span>
                    <span className="text-[var(--accent)]">{lineHeight.toFixed(2)}</span>
                  </span>
                  <input
                    type="range"
                    min="1.0"
                    max="2.2"
                    step="0.05"
                    value={lineHeight}
                    onChange={(e) => setLineHeight(parseFloat(e.target.value))}
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="relative flex min-h-[160px] items-center justify-center overflow-hidden rounded-2xl border border-[var(--border)] p-6">
                <div
                  aria-hidden="true"
                  className="absolute -left-6 top-2 h-28 w-28 rounded-full bg-sky-400/50 blur-xl"
                />
                <div
                  aria-hidden="true"
                  className="absolute -right-4 bottom-2 h-32 w-32 rounded-full bg-indigo-500/45 blur-xl"
                />
                <div
                  className="relative z-10 rounded-2xl border border-[var(--glass-stroke)] px-6 py-4 text-center shadow-[inset_0_1px_0_var(--glass-specular-top)]"
                  style={{
                    background: 'linear-gradient(135deg, var(--glass-pill-start), var(--glass-pill-end))',
                    backdropFilter: `blur(${blurPx}px) saturate(185%)`,
                    WebkitBackdropFilter: `blur(${blurPx}px) saturate(185%)`,
                  }}
                >
                  <p className="font-editorial text-lg text-[var(--text-primary)]">
                    Liquid Glass Surface
                  </p>
                  <p className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    blur({blurPx}px) · saturate(185%)
                  </p>
                </div>
              </div>
              <label className="flex flex-col gap-1.5 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                <span className="flex justify-between">
                  <span>模糊半径 (backdrop-blur)</span>
                  <span className="text-[var(--accent)]">{blurPx}px</span>
                </span>
                <input
                  type="range"
                  min="0"
                  max="48"
                  step="1"
                  value={blurPx}
                  onChange={(e) => setBlurPx(parseInt(e.target.value, 10))}
                />
              </label>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
