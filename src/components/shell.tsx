import { type CSSProperties, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { cn } from '@/lib/utils';

export function Mark({ className, animate }: { className?: string; animate?: boolean }) {
  return (
    <svg viewBox="0 0 64 28" className={className} fill="none" aria-hidden>
      <path
        d="M2 24 H18 L32 4 L46 24 H62"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
        className={animate ? 'draw' : undefined}
        style={animate ? ({ ['--len' as string]: 110 } as CSSProperties) : undefined}
      />
      <circle cx="32" cy="4" r="2.4" fill="hsl(var(--primary))" />
    </svg>
  );
}

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link href="/" className={cn('flex items-center gap-2.5 group', light ? 'text-[hsl(40_33%_95%)]' : 'text-foreground')} data-testid="link-home">
      <Mark className="h-5 w-11 transition-transform duration-500 group-hover:-translate-y-0.5" />
      <span className="font-sans text-lg font-bold tracking-tight">RoofView</span>
      <span className="font-mono text-[10px] opacity-50 hidden sm:inline">_/\_</span>
    </Link>
  );
}

const NAV = [
  { href: '/measure', label: 'Measure' },
  { href: '/reports', label: 'Reports' },
  { href: '/reports/sample', label: 'Sample report' },
];

export function Nav({ dark }: { dark?: boolean }) {
  const [loc] = useLocation();
  return (
    <header
      className={cn(
        'no-print sticky top-0 z-40 backdrop-blur-md border-b',
        dark ? 'bg-[hsl(218_48%_8%/.7)] border-white/10' : 'bg-background/80 border-border',
      )}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <Logo light={dark} />
        <nav className="flex items-center gap-1 sm:gap-2">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              data-testid={`link-nav-${n.label.toLowerCase().replace(' ', '-')}`}
              className={cn(
                'px-2.5 sm:px-3 py-1.5 text-sm rounded-sm transition-colors font-medium',
                n.href === '/reports/sample' && 'hidden md:inline-block',
                dark ? 'text-white/70 hover:text-white' : 'text-muted-foreground hover:text-foreground',
                loc === n.href && (dark ? 'text-white' : 'text-foreground bg-muted'),
              )}
            >
              {n.label}
            </Link>
          ))}
          <a
            href="https://github.com/allerion-systems/roofview"
            target="_blank"
            rel="noreferrer"
            className={cn(
              'hidden lg:inline-flex px-2.5 py-1.5 text-sm font-medium items-center gap-1.5',
              dark ? 'text-white/70 hover:text-white' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            Open source · MIT
          </a>
          <Link
            href="/measure"
            data-testid="link-nav-start"
            className="ml-1 hidden sm:inline-flex px-3.5 py-1.5 text-sm font-semibold bg-primary text-primary-foreground rounded-sm hover:translate-y-[-1px] transition-transform"
          >
            Start a measure
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] bg-background grain">
      <Nav />
      {children}
    </div>
  );
}
