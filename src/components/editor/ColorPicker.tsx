import { X, Check, Eye } from "lucide-solid";
import { createSignal, type JSX, onMount } from "solid-js";

const PRESET_COLORS = [
  // Neutral
  "#0C0A09", "#1C1917", "#292524", "#44403C", "#57534E", "#78716C", "#A8A29E", "#D6D3D1", "#E7E5E4", "#F5F5F4", "#FAFAF9", "#FFFFFF",
  // Brand
  "#6366F1", "#8B5CF6", "#EC4899", "#F43F5E", "#EF4444", "#F97316", "#F59E0B", "#EAB308", "#BEF264", "#84CC16", "#22C55E", "#10B981", "#14B8A6", "#06B6D4", "#0EA5E9", "#3B82F6",
  // Pastel
  "#E0E7FF", "#EDE9FE", "#FCE7F3", "#FFF1F2", "#FEF2F2", "#FFF7ED", "#FEF9C3", "#F7FEE7", "#ECFDF5", "#F0FDFA", "#ECFEFF", "#E0F2FE", "#DBEAFE",
];

type ColorPickerProps = {
  value: string;
  onChange: (value: string) => void;
  showLabel?: boolean;
  label?: string;
  disabled?: boolean;
};

export function ColorPicker(props: ColorPickerProps) {
  const { value, onChange, showLabel = true, label = "Color", disabled } = props;
  const [open, setOpen] = createSignal(false);
  const [customColor, setCustomColor] = createSignal(value);
  let pickerRef!: HTMLDivElement;
  let inputRef!: HTMLInputElement;

  const handlePresetClick = (color: string) => {
    setCustomColor(color);
    onChange(color);
    setOpen(false);
  };

  const handleCustomInput = (e: Event) => {
    const val = (e.target as HTMLInputElement).value;
    setCustomColor(val);
    onChange(val);
  };

  const handleCustomBlur = () => {
    // Validate hex color
    if (/^#[0-9A-Fa-f]{6}$/.test(customColor())) {
      onChange(customColor());
    } else {
      setCustomColor(value); // Revert
    }
  };

  const handleEyeDropper = async () => {
    if (!("EyeDropper" in window)) return;
    try {
      const eyeDropper = new (window as any).EyeDropper();
      const result = await eyeDropper.open({ signal: new AbortSignal() });
      const color = result.sRGBHex;
      setCustomColor(color);
      onChange(color);
      setOpen(false);
    } catch (e) {
      // User cancelled or error
    }
  };

  const handleClickOutside = (e: MouseEvent) => {
    if (pickerRef && !pickerRef.contains(e.target as Node)) {
      setOpen(false);
    }
  };

  onMount(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  });

  return (
    <div class="relative" ref={pickerRef}>
      <div class="flex items-center gap-2">
        {/* Current Color Preview */}
        <button
          type="button"
          class="relative h-10 w-10 rounded-lg border-2 border-border overflow-hidden transition-all duration-fast
            hover:shadow-md hover:border-brand-primary/50
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2
            disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={() => !disabled && setOpen(!open())}
          aria-label={showLabel ? `${label}: ${value}` : `Current color: ${value}`}
          aria-expanded={open()}
          aria-haspopup="dialog"
          disabled={disabled}
        >
          <div class="absolute inset-0 checkerboard" aria-hidden="true" />
          <div class="absolute inset-0" style={{ backgroundColor: value }} aria-hidden="true" />
          <Show when={!disabled && open()}>
            <div class="absolute -top-2 -right-2 h-5 w-5 bg-brand-primary text-white rounded-full flex items-center justify-center text-[10px] font-bold">
              ×
            </div>
          </Show>
        </button>

        {/* Hex Input */}
        <Show when={showLabel}>
          <div class="relative flex-1 min-w-0">
            <input
              type="text"
              ref={inputRef}
              class="w-full h-10 px-3 py-2 bg-surface border-2 border-border rounded-lg text-body-sm font-mono text-fg-primary placeholder:text-fg-muted
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2
                hover:border-border-dark
                disabled:bg-neutral-50 disabled:text-fg-muted dark:disabled:bg-neutral-800"
              value={value}
              onInput={handleCustomInput}
              onBlur={handleCustomBlur}
              onKeyDown={(e) => e.key === "Enter" && (handleCustomBlur(), setOpen(false))}
              placeholder="#RRGGBB"
              maxLength={7}
              disabled={disabled}
              aria-label={label}
            />
          </div>
        </Show>

        {/* Eyedropper Button */}
        <Show when={!disabled && "EyeDropper" in window}>
          <button
            type="button"
            class="h-10 w-10 flex items-center justify-center rounded-lg border-2 border-border bg-surface
              hover:bg-neutral-50 dark:hover:bg-neutral-800
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2
              transition-colors duration-fast"
            onClick={handleEyeDropper}
            aria-label="Pick color from screen"
          >
            <Eye class="h-5 w-5 text-fg-secondary" aria-hidden="true" />
          </button>
        </Show>
      </div>

      {/* Popover */}
      <Show when={open() && !disabled}>
        <div class="absolute z-popover mt-2 w-72 origin-top-right animate-scale-in" role="dialog" aria-label="Color picker">
          <div class="bg-surface border border-border rounded-xl shadow-xl overflow-hidden p-3">
            {/* Custom Color Input */}
            <div class="mb-3">
              <label class="block text-caption-sm font-medium text-fg-secondary mb-1">Custom Color</label>
              <div class="relative">
                <input
                  type="color"
                  class="w-full h-10 rounded-lg border-2 border-border cursor-pointer
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                  value={customColor()}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setCustomColor(val);
                    onChange(val);
                  }}
                  aria-label="Color picker"
                />
                <input
                  type="text"
                  ref={inputRef}
                  class="absolute inset-0 w-full h-10 px-3 py-2 bg-transparent border-0 text-body-sm font-mono text-fg-primary
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2
                    pointer-events-none"
                  value={customColor()}
                  onInput={handleCustomInput}
                  onBlur={handleCustomBlur}
                  onKeyDown={(e) => e.key === "Enter" && (handleCustomBlur(), setOpen(false))}
                  maxLength={7}
                  aria-label="Hex color value"
                />
              </div>
            </div>

            {/* Preset Colors */}
            <div>
              <label class="block text-caption-sm font-medium text-fg-secondary mb-2">Presets</label>
              <div class="grid grid-cols-12 gap-1.5 max-h-48 overflow-y-auto pr-1">
                <For each={PRESET_COLORS}>
                  {(color) => (
                    <button
                      type="button"
                      class="aspect-square rounded-lg border-2 transition-all duration-fast
                        {value === color ? 'border-brand-primary ring-2 ring-brand-primary ring-offset-2 scale-105' : 'border-transparent hover:border-border hover:scale-105'}"
                      style={{ backgroundColor: color }}
                      onClick={() => handlePresetClick(color)}
                      aria-label={color}
                      aria-pressed={value === color}
                    >
                      <Show when={value === color}>
                        <Check class="h-4 w-4 text-white drop-shadow" aria-hidden="true" />
                      </Show>
                    </button>
                  )}
                </For>
              </div>
            </div>
          </div>
        </div>
      </Show>
    </div>
  );
}

