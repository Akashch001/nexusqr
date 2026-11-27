import { Check, Palette, MousePointerClick, Eye, X } from "lucide-solid";
import { createSignal, Show, type JSX, onMount, onCleanup } from "solid-js";
import { useRenderContext } from "~/lib/RenderContext";

type PresetCardProps = {
  name: string;
  isPreset: boolean;
  isActive: boolean;
  thumbnail: string;
  thumbs?: () => any; // Access to the full thumbs signal for reactivity
  onClick: () => void;
  onRename?: () => void;
  onDelete?: () => void;
};

export function PresetCard(props: PresetCardProps) {
  const { name, isPreset, isActive, thumbnail, thumbs, onClick, onRename, onDelete } = props;
  // Use thumbs signal directly for reactivity - it's a signal getter
  // Must be a function to be reactive in SolidJS
  const currentThumbnail = () => thumbs ? thumbs()[name] : thumbnail;
  const { paramsSchema, params } = useRenderContext();
  const [hovered, setHovered] = createSignal(false);
  const [livePreview, setLivePreview] = createSignal<string | null>(null);
  let previewTimeout: number;
  let abortController: AbortController;

  const handleMouseEnter = () => {
    setHovered(true);
    previewTimeout = window.setTimeout(async () => {
      if (!hovered()) return;
      abortController = new AbortController();
      try {
        // Placeholder for future live preview implementation
      } catch (e) {
        // Ignore preview errors
      }
    }, 300);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    clearTimeout(previewTimeout);
    abortController?.abort();
  };

  const handleClick = (e: MouseEvent) => {
    if (e.button !== 0) return;
    onClick();
  };

  const handleContextMenu = (e: MouseEvent) => {
    if (!isPreset) {
      e.preventDefault();
    }
  };

  return (
    <button
      type="button"
      class={`
        relative group rounded-xl border border-border bg-surface overflow-hidden transition-all duration-200
        hover:shadow-lg hover:border-brand-primary/30 hover:-translate-y-0.5
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2
        active:scale-[0.98]
        ${props.isActive ? 'ring-2 ring-brand-primary/50 border-brand-primary/50 shadow-lg' : ''}
        ${hovered() ? 'scale-[1.01]' : ''}
      `}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      aria-pressed={isActive}
      aria-label={isActive ? `${name} (selected)` : `Select ${name} preset`}
    >
      {/* Thumbnail */}
      <div class="aspect-square w-full relative overflow-hidden bg-neutral-50 dark:bg-neutral-800">
        {currentThumbnail() ? (
          <img
            src={currentThumbnail()}
            alt=""
            class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            aria-hidden="true"
          />
        ) : (
          <div class="w-full h-full flex items-center justify-center checkerboard text-neutral-300 dark:text-neutral-600">
            <Palette class="h-10 w-10" aria-hidden="true" />
          </div>
        )}

        {/* Active Indicator - subtle overlay */}
        <Show when={isActive}>
          <div class="absolute inset-0 bg-brand-primary/5 flex items-center justify-center">
            <div class="flex items-center gap-2 px-3 py-1.5 bg-brand-primary text-white rounded-lg shadow-md animate-scale-in">
              <Check class="h-3.5 w-3.5" aria-hidden="true" />
              <span class="text-caption-sm font-medium">Selected</span>
            </div>
          </div>
        </Show>

        {/* Hover Overlay */}
        <Show when={hovered() && !isActive}>
          <div class="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-fast">
            <div class="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-neutral-800 rounded-lg shadow-lg text-body-sm font-medium text-fg-primary animate-scale-in border border-border">
              <MousePointerClick class="h-3.5 w-3.5" aria-hidden="true" />
              <span>Click to select</span>
            </div>
          </div>
        </Show>

        {/* Custom design actions on hover - only for custom presets */}
        <Show when={hovered() && !isPreset && !isActive}>
          <div class="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-fast translate-y-1 group-hover:translate-y-0">
            <button
              type="button"
              class="p-1.5 rounded-lg bg-white/90 dark:bg-neutral-800/90 backdrop-blur-sm border border-border shadow-lg
                hover:bg-white dark:hover:bg-neutral-700
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2
                transition-all duration-fast"
              aria-label="Rename design"
              onClick={(e) => { e.stopPropagation(); onRename?.(); }}
            >
              <Eye class="h-3.5 w-3.5 text-fg-secondary" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="p-1.5 rounded-lg bg-white/90 dark:bg-neutral-800/90 backdrop-blur-sm border border-border shadow-lg
                hover:bg-white dark:hover:bg-neutral-700 text-semantic-error
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2
                transition-all duration-fast"
              aria-label="Delete design"
              onClick={(e) => { e.stopPropagation(); onDelete?.(); }}
            >
              <X class="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </Show>
      </div>

      {/* Label */}
      <div class="p-3 pb-4 text-center min-h-[48px] flex items-center justify-center">
        <span classList={{ "text-body-sm font-medium truncate w-full px-1 transition-colors duration-fast": true, "text-brand-primary": props.isActive, "text-fg-primary": !props.isActive }}>
          {name}
        </span>
      </div>

      {/* Preset Badge */}
      <Show when={isPreset}>
        <div class="absolute top-2 left-2 animate-fade-in">
          <span class="px-2 py-0.5 text-caption-sm font-medium bg-brand-primary-soft text-brand-primary rounded-full
            border border-brand-primary/20 shadow-sm">
            Preset
          </span>
        </div>
      </Show>

      {/* Custom Badge */}
      <Show when={!isPreset}>
        <div class="absolute top-2 left-2 animate-fade-in">
          <span class="px-2 py-0.5 text-caption-sm font-medium bg-brand-accent-soft text-neutral-700 dark:text-neutral-200 rounded-full
            border border-brand-accent/30 shadow-sm">
            Custom
          </span>
        </div>
      </Show>

      {/* Active indicator - subtle bottom accent */}
      <Show when={isActive}>
        <div class="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-brand-primary rounded-t-full animate-slide-up" aria-hidden="true" />
      </Show>
    </button>
  );
}
