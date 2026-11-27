import { forwardRef, useId, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { tr } from '../i18n';
import { Icon, type IconName } from './Icon';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

// ---------- Buttons ----------
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean };

/** Button/Primary: Verlauf #E8F9F1 → #8FE9BF, Glow, h56 (lg) · h44 (md) · h34/36 (sm). */
export function PrimaryButton({
  children,
  icon = true,
  size = 'lg',
  loading,
  className,
  disabled,
  ...rest
}: BtnProps & { icon?: boolean; size?: 'lg' | 'md' | 'sm' | 'xs' }) {
  const sizes = {
    lg: 'h-[56px] text-[16px]',
    md: 'h-[44px] text-[15px]',
    sm: 'h-[36px] text-[14px]',
    xs: 'h-[34px] text-[14px]',
  };
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={cx(
        'btn-primary relative flex w-full cursor-pointer items-center justify-center gap-[10px] rounded-[28px] font-semibold transition-[transform,opacity] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-35 disabled:active:scale-100',
        sizes[size],
        className,
      )}
    >
      {loading ? <Spinner dark /> : null}
      <span className={cx('whitespace-nowrap', loading && 'opacity-70')}>{children}</span>
      {icon && !loading ? <Icon name="arrow-right-lg" size={20} /> : null}
    </button>
  );
}

/** Button/Secondary: Glas, Rand white/28, h52. */
export function SecondaryButton({ children, className, loading, disabled, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={cx(
        'flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-[26px] border border-white/28 bg-white/6 text-[15px] font-semibold text-white backdrop-blur-[12px] transition-colors duration-150 hover:bg-white/10 active:bg-white/12 disabled:cursor-not-allowed disabled:opacity-40',
        className,
      )}
    >
      {loading ? <Spinner /> : null}
      {children}
    </button>
  );
}

/** Chip (z. B. Kontakt / Info / Q&A / anpassen / Ersetzen). */
export function Chip({ children, className, active, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        'flex h-[36px] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-[18px] border px-4 text-[13px] font-medium backdrop-blur-[12px] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40',
        active ? 'border-glow/80 bg-glow/18 font-semibold text-glow' : 'border-white/20 bg-white/8 text-white hover:bg-white/12',
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Runder Icon-Button (TopBar 44px, Sheet-Schließen 40px, Favoriten 32px). */
export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { size?: 44 | 40 | 32; label: string }>(
  function IconButton({ size = 44, label, className, children, ...rest }, ref) {
    const s = { 44: 'size-[44px] rounded-[22px] bg-white/7 border-white/16 backdrop-blur-[12px]', 40: 'size-[40px] rounded-[20px] bg-white/10 border-white/16', 32: 'size-[32px] rounded-[16px] bg-white/8 border-white/16' }[size];
    return (
      <button
        ref={ref}
        type="button"
        aria-label={label}
        title={label}
        {...rest}
        className={cx(
          'flex shrink-0 cursor-pointer items-center justify-center border text-white transition-[background-color,opacity] duration-150 hover:bg-white/14 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-white/8',
          s,
          className,
        )}
      >
        {children}
      </button>
    );
  },
);

/** Kleiner Info-Knopf (24px) neben Überschriften. */
export function InfoButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex size-[24px] shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-white/22 bg-white/8 text-glow-soft transition-colors hover:bg-white/14"
    >
      <Icon name="info" />
    </button>
  );
}

export function Spinner({ dark }: { dark?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cx('inline-block size-[16px] animate-spin rounded-full border-2', dark ? 'border-ink/25 border-t-ink' : 'border-white/25 border-t-white')}
    />
  );
}

// ---------- Flächen ----------
export function Glass({ children, className, as: As = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article' }) {
  return <As className={cx('glass', className)}>{children}</As>;
}

export function IconSlot({ icon, size = 36, iconSize, className, tone = 'glow' }: { icon: IconName; size?: 30 | 34 | 36 | 40; iconSize?: number; className?: string; tone?: 'glow' | 'white' | 'muted' }) {
  const color = { glow: 'text-glow', white: 'text-white', muted: 'text-muted' }[tone];
  return (
    <span
      className={cx('flex shrink-0 items-center justify-center rounded-full border border-white/16 bg-white/12', color, className)}
      style={{ width: size, height: size }}
    >
      <Icon name={icon} size={iconSize} />
    </span>
  );
}

export function Tag({ children, tone = 'default', className }: { children: ReactNode; tone?: 'default' | 'glow'; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex h-[22px] shrink-0 items-center justify-center whitespace-nowrap rounded-[11px] px-[10px] text-[11.5px] font-semibold',
        tone === 'glow' ? 'bg-glow/18 text-glow' : 'bg-white/10 text-white/75',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Hero({ eyebrow, title, subtitle, size = 36, className }: { eyebrow?: string; title: ReactNode; subtitle?: ReactNode; size?: 34 | 36 | 40; className?: string }) {
  const t = { 34: 'text-[34px] leading-[40px] tracking-[-0.34px]', 36: 'text-[36px] leading-[42px] tracking-[-0.36px]', 40: 'text-[40px] leading-[46px] tracking-[-0.4px]' }[size];
  return (
    <header className={cx('flex flex-col gap-2', className)}>
      {eyebrow ? <p className="text-[12px] font-medium uppercase tracking-[1.68px] text-mint/75">{eyebrow}</p> : null}
      <h1 className={cx('font-light text-white', t)}>{title}</h1>
      {subtitle ? <p className="text-[14.5px] leading-[21px] text-white/70">{subtitle}</p> : null}
    </header>
  );
}

// ---------- Formulare ----------
const fieldBase =
  'w-full rounded-[14px] border bg-white/6 px-[14px] py-[13px] text-[14.5px] text-white outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-white/45 focus:border-glow/80 focus:shadow-[0_0_0_3px_rgba(94,226,168,0.15)] disabled:opacity-60';

export function Field({ label, hint, error, children, htmlFor, className }: { label: string; hint?: ReactNode; error?: string | null; children: ReactNode; htmlFor?: string; className?: string }) {
  return (
    <div className={cx('flex w-full flex-col gap-[6px]', className)}>
      <label htmlFor={htmlFor} className="text-[12px] font-medium text-white/65">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="flex items-start gap-1.5 text-[12px] leading-[16px] text-danger">
          <span aria-hidden="true">●</span>
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12px] leading-[14px] text-white/50">{hint}</p>
      ) : null}
    </div>
  );
}

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function TextInput(
  { invalid, className, ...rest },
  ref,
) {
  return <input ref={ref} {...rest} aria-invalid={invalid || undefined} className={cx(fieldBase, invalid ? 'border-danger/80' : 'border-white/18', className)} />;
});

export function PasswordInput(props: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  const [show, setShow] = useState(false);
  const { invalid, className, ...rest } = props;
  return (
    <div className={cx('flex w-full items-center gap-2 rounded-[14px] border bg-white/6 pr-[12px] transition-[border-color,box-shadow] focus-within:border-glow/80 focus-within:shadow-[0_0_0_3px_rgba(94,226,168,0.15)]', invalid ? 'border-danger/80' : 'border-white/18', className)}>
      <input
        {...rest}
        type={show ? 'text' : 'password'}
        aria-invalid={invalid || undefined}
        className="min-w-0 flex-1 bg-transparent py-[14px] pl-[14px] text-[14.5px] text-white outline-none placeholder:text-white/45"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? tr('Passwort verbergen') : tr('Passwort anzeigen')}
        title={show ? tr('Passwort verbergen') : tr('Passwort anzeigen')}
        className="flex size-[28px] cursor-pointer items-center justify-center rounded-full text-muted hover:text-white"
      >
        <Icon name={show ? 'eye-off' : 'eye'} />
      </button>
    </div>
  );
}

export function SelectInput({ invalid, className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <div className="relative w-full">
      <select {...rest} aria-invalid={invalid || undefined} className={cx(fieldBase, 'cursor-pointer appearance-none pr-[44px]', invalid ? 'border-danger/80' : 'border-white/18', className)}>
        {children}
      </select>
      <Icon name="chevron-down" size={18} className="pointer-events-none absolute right-[14px] top-1/2 -translate-y-1/2 text-muted" />
    </div>
  );
}

export function TextArea({ invalid, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea {...rest} className={cx(fieldBase, 'min-h-[88px] resize-y leading-[20px]', invalid ? 'border-danger/80' : 'border-white/18', className)} />;
}

export function Checkbox({ checked, onChange, label, id, size = 22 }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; id?: string; size?: 18 | 22 }) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <label htmlFor={inputId} className="flex cursor-pointer items-center gap-2 select-none">
      <input id={inputId} type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        className={cx(
          'flex shrink-0 items-center justify-center border-[1.5px] transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-glow',
          size === 22 ? 'size-[22px] rounded-[7px]' : 'size-[18px] rounded-[5px]',
          checked ? 'border-glow bg-glow text-ink shadow-[0_0_8px_rgba(94,226,168,0.5)]' : 'border-white/40 bg-transparent',
        )}
      >
        {checked ? <Icon name="check" size={size === 22 ? 12 : 10} /> : null}
      </span>
      <span className="whitespace-nowrap text-[13.5px] font-medium text-white">{label}</span>
    </label>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        'relative h-[26px] w-[46px] shrink-0 cursor-pointer rounded-[13px] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60',
        checked ? 'bg-glow shadow-[0_0_8px_rgba(94,226,168,0.4)]' : 'bg-white/18',
      )}
    >
      <span className={cx('absolute top-[3px] size-[20px] rounded-full transition-[left,background-color] duration-200', checked ? 'left-[23px] bg-ink' : 'left-[3px] bg-[#fff] shadow-[0_1px_3px_rgba(0,0,0,0.25)]')} />
    </button>
  );
}

/** Segment-Auswahl im Formular (Meeting / To-do / Event, Vor Ort / Online). */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cx(
              'h-[34px] cursor-pointer rounded-[18px] border px-4 text-[13.5px] font-semibold transition-colors duration-150',
              active ? 'border-glow/80 bg-glow/18 text-glow' : 'border-white/18 bg-white/6 text-white hover:bg-white/10',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
