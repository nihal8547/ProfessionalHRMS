import React from 'react';
import { ArrowLeft, Check, Eye, EyeOff, Search, Upload, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export type Tone = 'ok' | 'wait' | 'bad' | 'neutral';

const TONE: Record<Tone, string> = {
  ok: 'bg-soft text-soft-foreground',
  wait: 'bg-wait text-wait-foreground',
  bad: 'bg-bad text-bad-foreground',
  neutral: 'bg-muted text-muted-foreground',
};

/** Page title written as a sentence, one plain line under it, main action on the right. */
export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { label: string; to?: string; onClick?: () => void };
}) {
  const backClass = 'inline-flex items-center gap-1.5 min-h-[2.75rem] text-sm font-medium text-primary hover:underline print:hidden';
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="min-w-0 flex-[1_1_420px]">
        {back && (back.to
          ? <Link to={back.to} className={backClass}><ArrowLeft className="h-4 w-4" />{back.label}</Link>
          : <button type="button" onClick={back.onClick} className={backClass}><ArrowLeft className="h-4 w-4" />{back.label}</button>)}
        <h1 className="text-2xl sm:text-4xl font-medium leading-tight text-foreground">{title}</h1>
        {description && <p className="mt-2 max-w-[62ch] text-base text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5 print:hidden">{actions}</div>}
    </div>
  );
}

/** One divided strip of figures. `bad` marks a number that needs attention. */
export function Figures({ items, className }: {
  items: { value: React.ReactNode; label: React.ReactNode; bad?: boolean; onClick?: () => void; active?: boolean }[];
  className?: string;
}) {
  return (
    <div className={cn('grid gap-5 rounded-2xl bg-card px-5 py-4 [grid-template-columns:repeat(auto-fit,minmax(min(150px,45%),1fr))]', className)}>
      {items.map((f, i) => {
        const body = (
          <>
            <div className={cn('text-3xl font-medium tabular-nums break-words', f.bad ? 'text-bad-foreground' : 'text-foreground')}>{f.value}</div>
            <div className="pt-1 text-sm text-muted-foreground">{f.label}</div>
          </>
        );
        return f.onClick
          ? <button key={i} type="button" aria-pressed={f.active} onClick={f.onClick} className={cn('text-left rounded-lg -m-2 p-2 hover:bg-muted/60', f.active && 'bg-soft')}>{body}</button>
          : <div key={i} className="min-w-0">{body}</div>;
      })}
    </div>
  );
}

export function Panel({ title, actions, children, className, flush }: {
  title?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section className={cn('min-w-0 rounded-2xl bg-card text-card-foreground', !flush && 'p-4 sm:p-5', flush && 'overflow-hidden', className)}>
      {(title || actions) && (
        <div className={cn('flex flex-wrap items-center justify-between gap-3', flush ? 'px-4 pt-4 pb-2.5 sm:px-5' : 'mb-3')}>
          <h2 className="text-xl font-medium">{title}</h2>
          {actions && <div className="flex flex-wrap items-center gap-2 print:hidden">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Chip({ tone = 'neutral', children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn('inline-block whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium', TONE[tone], className)}>{children}</span>
  );
}

const STATUS: Record<string, [Tone, string]> = {
  PENDING: ['wait', 'Waiting'],
  PENDING_APPROVAL: ['wait', 'Waiting'],
  APPROVED: ['ok', 'Approved'],
  ACTIVE: ['ok', 'Active'],
  PAID: ['ok', 'Paid'],
  PAID_IN_PAYROLL: ['ok', 'Paid with salary'],
  FULLY_PAID: ['ok', 'Paid back'],
  COMPLETED: ['ok', 'Done'],
  RESOLVED: ['ok', 'Closed'],
  CLEARED: ['ok', 'Cleared'],
  BOOKED: ['ok', 'Booked'],
  ONLINE: ['ok', 'Online'],
  HIRED: ['ok', 'Hired'],
  TRIALING: ['wait', 'Trial'],
  PAST_DUE: ['bad', 'Payment late'],
  SUSPENDED: ['bad', 'Paused'],
  REJECTED: ['bad', 'Not approved'],
  CANCELLED: ['neutral', 'Cancelled'],
  CANCELED: ['neutral', 'Cancelled'],
  OFFLINE: ['bad', 'Offline'],
  ERROR: ['bad', 'Error'],
  EXPIRED: ['bad', 'Expired'],
  OVERDUE: ['bad', 'Late'],
  ON_LEAVE: ['wait', 'On leave'],
  TERMINATED: ['bad', 'Left'],
  RESIGNED: ['neutral', 'Resigned'],
  INITIATED: ['wait', 'Started'],
  DRAFT: ['neutral', 'Draft'],
  READY_FOR_REVIEW: ['wait', 'Ready to check'],
  CALCULATING: ['wait', 'Calculating'],
  SELF_EVALUATION_PENDING: ['wait', 'Employee is writing'],
  MANAGER_EVALUATION_PENDING: ['wait', 'Needs your review'],
};

/** Turns an API value such as ANNUAL_LEAVE into "Annual leave". */
export const plain = (value?: string | null) => {
  if (!value) return '';
  if (/^(QID|CR|NOC|HR|WPS)$/i.test(value)) return value.toUpperCase();
  const s = String(value).replace(/_/g, ' ').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** Status words and colours in one place. */
export function Status({ value, label }: { value?: string | null; label?: string }) {
  const [tone, text] = STATUS[String(value || '').toUpperCase()] || ['neutral', plain(value) || 'Unknown'];
  return <Chip tone={tone as Tone}>{label || text}</Chip>;
}

const AVATAR = [
  'bg-[#CFE5E2] text-[#0B3B3F]',
  'bg-[#F3D9C9] text-[#6A2E10]',
  'bg-[#DCD9EF] text-[#352C6B]',
  'bg-[#F5E0A9] text-[#573A00]',
  'bg-[#CFE0F2] text-[#14395F]',
  'bg-[#EBCFDB] text-[#6D1233]',
];

export function Avatar({ name, src, size = 40, className }: { name: string; src?: string | null; size?: number; className?: string }) {
  const safe = name?.trim() || '?';
  const tone = AVATAR[[...safe].reduce((sum, c) => sum + c.charCodeAt(0), 0) % AVATAR.length];
  const style = { width: size, height: size, borderRadius: Math.round(size * 0.3), fontSize: Math.round(size * 0.36) };
  if (src) return <img src={src} alt="" style={style} className={cn('shrink-0 object-cover', className)} />;
  return (
    <span aria-hidden="true" style={style} className={cn('inline-flex shrink-0 items-center justify-center font-medium', tone, className)}>
      {safe.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')}
    </span>
  );
}

export function Person({ name, detail, src, size = 40 }: { name: string; detail?: React.ReactNode; src?: string | null; size?: number }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={name} src={src} size={size} />
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-foreground">{name}</div>
        {detail && <div className="truncate text-xs text-muted-foreground">{detail}</div>}
      </div>
    </div>
  );
}

/** Row of choices with one selected. */
export function Choices<T extends string>({ options, value, onChange, label }: {
  options: { value: T; label: React.ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            'min-h-[2.75rem] rounded-lg border px-3.5 text-sm font-medium transition-colors',
            o.value === value
              ? 'border-soft-foreground bg-[#0B3B3F] text-white dark:bg-primary dark:text-primary-foreground'
              : 'border-border bg-card text-foreground hover:bg-muted'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder, className }: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <div className={cn('relative min-w-0 flex-[1_1_240px] max-w-[460px]', className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[1.125rem] w-[1.125rem] -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-[2.75rem] w-full rounded-lg border border-input bg-card pl-11 pr-3.5 text-sm text-foreground placeholder:text-muted-foreground"
      />
    </div>
  );
}

export function KeyValues({ items, className }: { items: [React.ReactNode, React.ReactNode][]; className?: string }) {
  return (
    <dl className={className}>
      {items.map(([k, v], i) => (
        <div key={i} className="flex justify-between gap-4 border-b border-border py-2.5 text-sm last:border-b-0">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="min-w-0 text-right font-medium text-foreground [overflow-wrap:anywhere]">{v ?? '-'}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Progress({ value, label = 'Progress', className, barClass }: { value: number; label?: string; className?: string; barClass?: string }) {
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <div role="img" aria-label={`${label}: ${Math.round(v)}%`} className={cn('h-2 overflow-hidden rounded-full bg-muted', className)}>
      <div className={cn('h-full rounded-full bg-bar', barClass)} style={{ width: `${v}%` }} />
    </div>
  );
}

/** Horizontal bars in one colour, every bar labelled with its number. */
export function BarList({ items, format = (n) => n.toLocaleString() }: {
  items: { label: string; value: number }[];
  format?: (n: number) => string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.length) return <EmptyState title="Nothing to show yet" />;
  return (
    <div className="flex flex-col gap-3">
      {items.map((i) => (
        <div key={i.label} title={`${i.label}: ${format(i.value)}`} className="flex items-center gap-3 text-sm">
          <span className="w-28 shrink-0 truncate text-foreground sm:w-36">{i.label}</span>
          <span className="min-w-0 flex-1">
            <span className="block h-3.5 rounded-r bg-bar" style={{ width: `${(i.value / max) * 100}%`, minWidth: i.value ? 3 : 0 }} />
          </span>
          <span className="min-w-[34px] shrink-0 text-right font-medium tabular-nums">{format(i.value)}</span>
        </div>
      ))}
    </div>
  );
}

export function Note({ tone = 'neutral', icon, children, action }: { tone?: Tone; icon?: React.ReactNode; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-3 rounded-xl px-4 py-3.5 text-sm', TONE[tone], tone === 'neutral' && 'text-foreground')}>
      {icon}
      <div className="min-w-0 flex-[1_1_240px]">{children}</div>
      {action}
    </div>
  );
}

export function Steps({ items, current }: { items: string[]; current: number }) {
  return (
    <ol className="flex flex-wrap gap-x-5 gap-y-3.5">
      {items.map((t, i) => (
        <li key={t} aria-current={i === current ? 'step' : undefined} className={cn('flex flex-[1_1_150px] items-center gap-2.5 text-sm', i === current ? 'font-medium' : i > current && 'text-muted-foreground')}>
          <span className={cn('inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-medium', i === current ? 'bg-primary text-primary-foreground' : i < current ? 'bg-soft text-soft-foreground' : 'bg-muted')}>
            {i < current ? <Check className="h-4 w-4" /> : i + 1}
          </span>
          {t}
        </li>
      ))}
    </ol>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <div className="text-lg font-medium text-foreground">{title}</div>
      {children && <p className="max-w-[46ch] text-sm text-muted-foreground">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function LoadingState({ text = 'Loading…' }: { text?: string }) {
  return (
    <div role="status" className="space-y-3 rounded-2xl bg-card p-6">
      <span className="sr-only">{text}</span>
      {[80, 100, 92, 64].map((w) => (
        <div key={w} className="h-5 animate-pulse rounded-md bg-muted" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}

/** Main column with a narrower helper column; they stack on small screens. */
export function Split({ children, aside }: { children: React.ReactNode; aside: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-6">{children}</div>
      <div className="min-w-0 space-y-6">{aside}</div>
    </div>
  );
}

/** Woven sadu strip used under the logo and on printed papers. */
export function Sadu({ height = 8, className }: { height?: number; className?: string }) {
  const id = React.useId();
  return (
    <svg aria-hidden="true" width="100%" height={height} className={cn('block shrink-0', className)}>
      <defs>
        <pattern id={id} width={height * 4} height={height} patternUnits="userSpaceOnUse">
          <g transform={`scale(${height / 10})`}>
            <rect width="40" height="10" fill="#0B3B3F" />
            <path d="M0 10 10 0 20 10z" fill="#96173F" />
            <path d="M5 10 10 5 15 10z" fill="#F2E3BE" />
            <path d="M20 0 30 10 40 0z" fill="#F2E3BE" />
            <path d="M25 0 30 5 35 0z" fill="#96173F" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height={height} fill={`url(#${id})`} />
    </svg>
  );
}

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 whitespace-nowrap text-lg font-semibold', className)}>
      <svg aria-hidden="true" width="26" height="26" viewBox="0 0 26 26" className="shrink-0">
        <path d="M0 26 13 0 26 26z" fill="#F2E3BE" stroke="#0B3B3F" strokeOpacity=".15" />
        <path d="M6.5 26 13 13l6.5 13z" fill="#96173F" />
      </svg>
      {!compact && 'Alfa HRMS'}
    </span>
  );
}

/** Centred window for forms. On phones it fills the screen from the bottom. */
export function Dialog({ open = true, onClose, title, description, children, footer, wide }: {
  open?: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-sidebar/60 sm:items-center sm:p-4">
      <div role="dialog" aria-modal="true" className={cn('flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-2xl bg-card text-card-foreground shadow-2xl sm:rounded-2xl', wide ? 'max-w-4xl' : 'max-w-xl')}>
        <div className="flex items-start justify-between gap-4 px-6 pb-4 pt-5">
          <div>
            <h2 className="text-2xl font-medium">{title}</h2>
            {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2.5 border-t border-border px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export const inputClass =
  'w-full min-h-[2.75rem] rounded-lg border border-input bg-card px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground disabled:opacity-60';

/** Label above a control, with an optional helper line below it. */
export function Field({ label, hint, error, children, className }: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('block min-w-0', className)}>
      <span className="mb-1.5 block text-sm font-medium text-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-muted-foreground">{hint}</span>}
      {error && <span role="alert" className="mt-1.5 block text-xs text-bad-foreground">{error}</span>}
    </label>
  );
}

/** Plain table. Scrolls sideways inside its own box when the screen is narrow. */
export function Table({ head, children, empty, minWidth = 640 }: {
  head: React.ReactNode[];
  children: React.ReactNode;
  empty?: React.ReactNode;
  minWidth?: number;
}) {
  if (React.Children.count(children) === 0 && empty) return <>{empty}</>;
  return (
    <div className="relative w-full overflow-x-auto">
      <table className="w-full text-left text-sm [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-middle [&_th]:px-3 [&_th]:py-2.5" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-border text-xs text-muted-foreground">
            {head.map((h, i) => <th key={i} scope="col" className="font-normal">{h}</th>)}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-b [&>tr]:border-border [&>tr:last-child]:border-b-0">{children}</tbody>
      </table>
    </div>
  );
}

export const textAction = 'inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-primary hover:underline';

export function IconAction({ label, onClick, danger, children, disabled }: {
  label: string;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn('inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-muted disabled:opacity-50 [&_svg]:h-[1.125rem] [&_svg]:w-[1.125rem]', danger ? 'text-bad-foreground' : 'text-primary')}
    >
      {children}
    </button>
  );
}

/** 12500 -> "12,500", 97.4 -> "97.40". */
export const money = (value: unknown) => {
  const n = Number(value || 0);
  return n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
};

/** Previous / next buttons for lists that load in pages. */
export function Pager({ page, totalPages, total, noun, onChange }: {
  page: number;
  totalPages: number;
  total: number;
  noun: string;
  onChange: (page: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>{total.toLocaleString()} {noun}</span>
      {totalPages > 1 && (
        <span className="flex items-center gap-1">
          <button type="button" className={cn(textAction, 'disabled:opacity-40')} disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
          Page {page} of {totalPages}
          <button type="button" className={cn(textAction, 'disabled:opacity-40')} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next</button>
        </span>
      )}
    </div>
  );
}

/** Settings block: what it is on the left, the boxes to fill on the right. */
export function Section({ title, description, children }: { title: string; description?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="grid gap-5 rounded-2xl bg-card p-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-8">
      <div>
        <h2 className="text-lg font-medium">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="min-w-0 space-y-5">{children}</div>
    </section>
  );
}

/** Tick box with a line that says what it does. */
export const CheckRow = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }>(
  function CheckRow({ label, hint, className, ...props }, ref) {
    return (
      <label className={cn('flex min-h-[2.75rem] cursor-pointer items-start gap-3 py-2 text-sm', className)}>
        <input ref={ref} type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 rounded border-input accent-primary" {...props} />
        <span><span className="block">{label}</span>{hint && <span className="block text-xs text-muted-foreground">{hint}</span>}</span>
      </label>
    );
  }
);

/** Password box with a button to show what was typed. */
export const PasswordInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => {
  const [shown, setShown] = React.useState(false);
  return (
    <span className="relative block">
      <input ref={ref} type={shown ? 'text' : 'password'} className={cn(inputClass, 'pr-12', className)} {...props} />
      <button
        type="button"
        onClick={() => setShown(!shown)}
        aria-label={shown ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
      >
        {shown ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>
    </span>
  );
});
PasswordInput.displayName = 'PasswordInput';

/** Dashed box to choose one file. Shows the chosen file's name. */
export function FileDrop({ label, hint, accept, fileName, onFile, onClear, required }: {
  label: string;
  hint?: string;
  accept?: string;
  fileName?: string | null;
  onFile: (file: File) => void;
  onClear?: () => void;
  required?: boolean;
}) {
  return (
    <div className="relative rounded-xl border-2 border-dashed border-input focus-within:border-primary">
      <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-6 text-center hover:bg-muted">
        <span className="text-sm font-medium">{label}</span>
        <span className="my-1 inline-flex min-h-[2.75rem] max-w-full items-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium text-primary">
          {fileName ? <Check className="h-4 w-4 shrink-0" /> : <Upload className="h-4 w-4 shrink-0" />}
          <span className="truncate">{fileName || 'Choose a file'}</span>
        </span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
        <input
          type="file"
          accept={accept}
          required={required && !fileName}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
            e.target.value = '';
          }}
        />
      </label>
      {fileName && onClear && (
        <button type="button" onClick={onClear} aria-label={`Remove ${fileName}`} className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
