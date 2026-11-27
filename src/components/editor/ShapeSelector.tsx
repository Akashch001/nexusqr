import { createSignal, Show, type JSX, onMount } from "solid-js";

interface ShapeOption {
  value: string;
  label: string;
  icon: JSX.Element;
  preview: JSX.Element;
}

const SHAPE_PRESETS: ShapeOption[] = [
  {
    value: "square",
    label: "Square",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} class="h-5 w-5"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>,
    preview: <svg viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>,
  },
  {
    value: "rounded",
    label: "Rounded",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} class="h-5 w-5"><rect x="3" y="3" width="18" height="18" rx="6"/></svg>,
    preview: <svg viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="6"/></svg>,
  },
  {
    value: "circle",
    label: "Circle",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} class="h-5 w-5"><circle cx="12" cy="12" r="9"/></svg>,
    preview: <svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="7"/></svg>,
  },
  {
    value: "dot",
    label: "Dot",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} class="h-5 w-5"><circle cx="12" cy="12" r="3"/></svg>,
    preview: <svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="7"/></svg>,
  },
  {
    value: "diamond",
    label: "Diamond",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} class="h-5 w-5"><path d="M12 3L21 12 12 21 3 12Z"/></svg>,
    preview: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 5L19 12 12 19 5 12Z"/></svg>,
  },
  {
    value: "squircle",
    label: "Squircle",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} class="h-5 w-5"><path d="M21 8C21 5.24 18.76 3 16 3H8C5.24 3 3 5.24 3 8V16C3 18.76 5.24 21 8 21H16C18.76 21 21 18.76 21 16V8Z"/></svg>,
    preview: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 6C18 4.34 16.66 3 15 3H9C7.34 3 6 4.34 6 6V18C6 19.66 7.34 21 9 21H15C16.66 21 18 19.66 18 18V6Z"/></svg>,
  },
];

type ShapeSelectorProps = {
  options: string[] | ShapeOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function ShapeSelector(props: ShapeSelectorProps) {
  const { options, value, onChange, disabled } = props;
  const [open, setOpen] = createSignal(false);
  let dropdownRef!: HTMLDivElement;

  // Convert string options to ShapeOption format
  const shapeOptions = options.map((opt, i) => {
    if (typeof opt === "object") return opt;
    const existing = SHAPE_PRESETS.find(s => s.value === opt);
    return existing || {
      value: opt,
      label: opt.charAt(0).toUpperCase() + opt.slice(1),
      icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} class="h-5 w-5"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>,
      preview: <svg viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>,
    };
  });

  const handleClickOutside = (e: MouseEvent) => {
    if (dropdownRef && !dropdownRef.contains(e.target as Node)) {
      setOpen(false);
    }
  };

  onMount(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  });

  const handleSelect = (val: string) => {
    onChange(val);
    setOpen(false);
  };

  return (
    <div class="relative flex-1" ref={dropdownRef}>
      <button
        type="button"
        class="w-full h-10 flex items-center gap-3 px-3 py-2 bg-surface border-2 border-border rounded-lg
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2
          hover:border-brand-primary/50
          disabled:opacity-50 disabled:cursor-not-allowed
          transition-all duration-fast"
        onClick={() => !disabled && setOpen(!open())}
        aria-expanded={open()}
        aria-haspopup="listbox"
        aria-label="Shape selector"
        disabled={disabled}
      >
        {/* Selected Preview */}
        <div class="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-800">
          {(() => {
            const selected = shapeOptions.find(s => s.value === value);
            return selected ? selected.preview : shapeOptions[0].preview;
          })()}
        </div>
        <div class="flex-1 text-left min-w-0">
          <span class="text-body-sm font-medium text-fg-primary truncate block">
            {(() => {
              const selected = shapeOptions.find(s => s.value === value);
              return selected?.label || value;
            })()}
          </span>
          <span class="text-caption-sm text-fg-muted">Module shape</span>
        </div>
        <svg class="h-5 w-5 text-fg-muted flex-shrink-0 transition-transform duration-fast {open() ? 'rotate-180' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown */}
      <Show when={open() && !disabled}>
        <div class="absolute z-popover mt-1.5 w-full origin-top animate-scale-in" role="listbox" aria-label="Shape options">
          <div class="bg-surface border border-border rounded-xl shadow-xl overflow-hidden py-1">
            <For each={shapeOptions}>
              {(option) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={value === option.value}
                  class="w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors duration-fast
                    hover:bg-neutral-50 dark:hover:bg-neutral-800
                    {value === option.value ? 'bg-brand-primary-soft dark:bg-brand-primary/20' : ''}"
                  onClick={() => handleSelect(option.value)}
                >
                  <div class="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-800">
                    {option.preview}
                  </div>
                  <span class="text-body-sm font-medium text-fg-primary">{option.label}</span>
                  <Show when={value === option.value}>
                    <svg class="ml-auto h-5 w-5 text-brand-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </Show>
                </button>
              )}
            </For>
          </div>
        </div>
      </Show>
    </div>
  );
}