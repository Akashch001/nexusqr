import { Palette, Square, Sparkles, Image } from "lucide-solid";
import { For, Show, type JSX, createMemo, createSignal } from "solid-js";
import { useRenderContext } from "~/lib/RenderContext";
import { PARAM_COMPONENTS, PARAM_DEFAULTS, deepEqualObj, parseParamsSchema, defaultParams } from "~/lib/params";
import { Button } from "../Button";
import { ColorPicker } from "./ColorPicker";
import { ShapeSelector } from "./ShapeSelector";

const TAB_CONFIG = [
  { id: "colors", label: "Colors", icon: Palette },
  { id: "shape", label: "Shape", icon: Square },
  { id: "effects", label: "Effects", icon: Sparkles },
  { id: "logo", label: "Logo", icon: Image },
] as const;

type TabId = typeof TAB_CONFIG[number]["id"];

export function CustomizePanel() {
  const { paramsSchema, setParamsSchema, params, setParams, setError } = useRenderContext();
  const [activeTab, setActiveTab] = createSignal<TabId>("colors");

  // Group parameters by category
  const categorizedParams = createMemo(() => {
    const schema = paramsSchema();
    const categories: Record<TabId, Array<[string, any]>> = {
      colors: [],
      shape: [],
      effects: [],
      logo: [],
    };

    for (const [label, config] of Object.entries(schema)) {
      const lowerLabel = label.toLowerCase();
      // Check for color type OR color-related names
      if (config.type === "color" ||
          lowerLabel.includes("foreground") ||
          lowerLabel.includes("background") ||
          lowerLabel === "color" ||
          lowerLabel.includes("color")) {
        categories.colors.push([label, config]);
      } else if (lowerLabel.includes("shape") || lowerLabel.includes("round") || lowerLabel.includes("radius") || lowerLabel.includes("style") || (config.type === "select" && !lowerLabel.includes("frame"))) {
        categories.shape.push([label, config]);
      } else if (lowerLabel.includes("logo") || lowerLabel.includes("image") || config.type === "file") {
        categories.logo.push([label, config]);
      } else {
        categories.effects.push([label, config]);
      }
    }

    return categories;
  });

  const renderTabContent = (tabId: TabId) => {
    const paramsList = categorizedParams()[tabId];

    if (paramsList.length === 0) {
      const tabInfo = TAB_CONFIG.find(t => t.id === tabId);
      const Icon = tabInfo!.icon;
      return (
        <div class="py-8 text-center text-fg-muted animate-fade-in">
          <Icon class="h-8 w-8 mx-auto mb-3 text-fg-muted/50" aria-hidden="true" />
          <p class="text-body-sm font-medium text-fg-secondary mb-1">No {tabInfo!.label.toLowerCase()} controls</p>
          <p class="text-caption text-fg-muted">This preset doesn't expose {tabInfo!.label.toLowerCase()} parameters.</p>
        </div>
      );
    }

    return (
      <div class="space-y-4 animate-slide-up" role="list" aria-label={`${tabId} parameters`}>
        <For each={paramsList}>
          {([label, config]) => (
            <ParamControl key={label} label={label} config={config} />
          )}
        </For>
      </div>
    );
  };

  return (
    <section class="space-y-4" aria-labelledby="customize-heading">
      <h2 id="customize-heading" class="text-h4 font-display font-semibold text-fg-primary">
        Customize
      </h2>

      {/* Tab Navigation - Clean, accessible tabs */}
      <div class="flex gap-1 bg-surface-elevated rounded-lg p-1" role="tablist" aria-label="Customization categories">
        <For each={TAB_CONFIG}>
          {({ id, label, icon: Icon }) => (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab() === id}
              aria-controls={`panel-${id}`}
              id={`tab-${id}`}
              onClick={() => setActiveTab(id)}
              class="flex items-center gap-2 px-3 py-2 rounded-md text-body-sm font-medium transition-all duration-fast
                {activeTab() === id
                  ? 'bg-white dark:bg-neutral-900 text-fg-primary shadow-sm'
                  : 'text-fg-muted hover:text-fg-primary hover:bg-white/50 dark:hover:bg-neutral-800/50'}"
            >
              <Icon class="h-4 w-4 flex-shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          )}
        </For>
      </div>

      {/* Tab Panels */}
      <div class="relative min-h-[120px]">
        <For each={TAB_CONFIG}>
          {({ id }) => (
            <Show when={activeTab() === id} keyed={true}>
              <div
                id={`panel-${id}`}
                role="tabpanel"
                aria-labelledby={`tab-${id}`}
                class="animate-fade-in pt-1"
              >
                {renderTabContent(id)}
              </div>
            </Show>
          )}
        </For>
      </div>
    </section>
  );
}

function ParamControl(props: { label: string; config: any }) {
  const { label, config } = props;
  const { params, setParams } = useRenderContext();
  const value = params[label];

  // Special handling for color type
  if (config.type === "color") {
    return (
      <div class="flex items-center gap-3">
        <label class="text-body-sm font-medium text-fg-primary w-28 shrink-0">{label}</label>
        <ColorPicker
          value={value || config.default || "#000000"}
          onChange={(v) => setParams(label, v)}
          showLabel={true}
        />
      </div>
    );
  }

  // Special handling for select type
  if (config.type === "select") {
    return (
      <div class="flex items-center gap-3">
        <label class="text-body-sm font-medium text-fg-primary w-28 shrink-0">{label}</label>
        <ShapeSelector
          options={config.options}
          value={value || config.default || config.options[0]}
          onChange={(v) => setParams(label, v)}
        />
      </div>
    );
  }

  // Default handling for other types
  const Component = PARAM_COMPONENTS[config.type as keyof typeof PARAM_COMPONENTS];

  if (!Component) {
    return null;
  }

  return (
    <div class="flex items-center gap-3">
      <label class="text-body-sm font-medium text-fg-primary w-28 shrink-0">{label}</label>
      <div class="flex-1">
        <Dynamic
          component={Component}
          {...config}
          value={value !== undefined ? value : config.default}
          setValue={(v: any) => setParams(label, v)}
        />
      </div>
    </div>
  );
}

// Need Dynamic import
import { Dynamic } from "solid-js/web";