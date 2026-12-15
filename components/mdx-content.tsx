/* eslint-disable react-hooks/static-components */
'use client';

import React, { type ComponentType, type HTMLAttributes } from 'react';
import * as runtime from 'react/jsx-runtime';
import { Video } from './mdx/video';
import { Pre } from './mdx/pre';
import { Callout } from './mdx/callout';
import { MdxImage } from './mdx/mdx-image';
import { InteractiveSpecimen } from './mdx/interactive-specimen';

function MdxFigure({ children, ...props }: HTMLAttributes<HTMLElement> & Record<string, unknown>) {
  if (!('data-rehype-pretty-code-figure' in props)) {
    return <figure {...props}>{children}</figure>;
  }

  let extractedTitle = '';
  const items = React.Children.toArray(children);

  for (const child of items) {
    if (React.isValidElement(child)) {
      const childProps = child.props as Record<string, unknown>;
      if ('data-rehype-pretty-code-title' in childProps && typeof childProps.children === 'string') {
        extractedTitle = childProps.children;
      }
    }
  }

  const filtered = items.flatMap((child) => {
    if (!React.isValidElement(child)) return [child];
    const childProps = child.props as Record<string, unknown>;
    if ('data-rehype-pretty-code-title' in childProps) {
      return [];
    }
    if (extractedTitle && child.type === Pre) {
      return [React.cloneElement(child as React.ReactElement<{ title?: string }>, { title: extractedTitle })];
    }
    return [child];
  });

  return <div {...(props as HTMLAttributes<HTMLDivElement>)}>{filtered}</div>;
}

const sharedComponents: MDXComponents = {
  Video: Video as ComponentType<{ children?: React.ReactNode }>,
  pre: Pre as unknown as ComponentType<{ children?: React.ReactNode }>,
  figure: MdxFigure as unknown as ComponentType<{ children?: React.ReactNode }>,
  Callout: Callout as unknown as ComponentType<{ children?: React.ReactNode }>,
  img: MdxImage as unknown as ComponentType<{ children?: React.ReactNode }>,
  InteractiveSpecimen: InteractiveSpecimen as unknown as ComponentType<{ children?: React.ReactNode }>,
};

const componentCache = new Map<string, ComponentType>();

type MDXComponents = Record<string, ComponentType<{ children?: React.ReactNode }>>;

const getMDXComponent = (code: string) => {
  const cached = componentCache.get(code);
  if (cached) return cached;
  const fn = new Function(code);
  const Component = fn({ ...runtime }).default as ComponentType<{ components?: MDXComponents }>;
  componentCache.set(code, Component);
  return Component;
};

type MDXProps = {
  code: string;
  components?: MDXComponents;
};

export const MDXContent = ({ code, components }: MDXProps) => {
  const Component = getMDXComponent(code);
  return <Component components={{ ...sharedComponents, ...components }} />;
};
