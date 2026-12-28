import React from 'react';
import { Logo, Sadu } from '@/components/ui';

/** Two-part page for people who are not inside the app yet: sign in, sign up, apply for a job. */
export function AuthLayout({ headline, text, title, description, children, wide }: {
  headline: string;
  text: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground lg:flex-row">
      <aside className="flex shrink-0 flex-col justify-between overflow-hidden bg-sidebar text-white lg:sticky lg:top-0 lg:h-screen lg:w-[40%] lg:max-w-[620px]">
        <div className="px-5 pt-5 sm:px-8 lg:px-10 lg:pt-10"><Logo /></div>
        <div className="px-5 pb-6 pt-7 sm:px-8 lg:px-10 lg:py-10">
          <p className="max-w-[16ch] text-3xl font-medium leading-tight lg:text-[2.75rem]">{headline}</p>
          <p className="mt-3 max-w-[42ch] text-base leading-relaxed text-sidebar-text lg:mt-4">{text}</p>
        </div>
        <div className="lg:hidden"><Sadu height={14} /></div>
        <div className="hidden lg:block"><Sadu height={56} /></div>
      </aside>
      <main className="flex flex-1 flex-col justify-center px-5 py-8 sm:px-8 lg:py-12">
        <div className={`mx-auto w-full ${wide ? 'max-w-[700px]' : 'max-w-[440px]'}`}>
          {title && <h1 className="text-3xl font-medium sm:text-4xl">{title}</h1>}
          {description && <p className="mt-2 text-muted-foreground">{description}</p>}
          <div className={title ? 'mt-7' : ''}>{children}</div>
        </div>
      </main>
    </div>
  );
}
