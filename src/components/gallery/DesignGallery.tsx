import { Plus, Search, Grid, List } from "lucide-solid";
import { For, type JSX, createMemo, createSignal, onMount } from "solid-js";
import { useRenderContext } from "~/lib/RenderContext";
import { useQrContext } from "~/lib/QrContext";
import { PRESET_CODE } from "~/lib/presets";
import { PresetCard } from "./PresetCard";
import { Button } from "../Button";
import Tutorial from "../../../presets/Tutorial?raw";
import { deepEqualObj, parseParamsSchema, defaultParams } from "~/lib/params";

const presetKeys = Object.keys(PRESET_CODE);
function isPreset(key: string): key is keyof typeof PRESET_CODE {
  return presetKeys.includes(key);
}

const FUNC_KEYS = "funcKeys";
const PRESETS_VERSION = "presetsVersion";
const VERSION = 3;

const LOADING_THUMB = `data:image/svg+xml,<svg viewBox="-12 -12 48 48" xmlns="http://www.w3.org/2000/svg"><path d="M10.14,1.16a11,11,0,0,0-9,8.92A1.59,1.59,0,0,0,2.46,12,1.52,1.52,0,0,0,4.11,10.7a8,8,0,0,1,6.66-6.61A1.42,1.42,0,0,0,12,2.69h0A1.57,1.57,0,0,0,10.14,1.16Z"><animateTransform attributeName="transform" type="rotate" dur="0.75s" values="0 12 12;360 12 12" repeatCount="indefinite"/></path></svg>`;

type Thumbs = { [T in keyof typeof PRESET_CODE]: string } & {
  [key: string]: string;
};

type DesignGalleryProps = {
  class?: string;
};

export function DesignGallery(props: DesignGalleryProps) {
  const { renderKey, setRenderKey, paramsSchema, setParamsSchema, setParams, setRender, setError, params } =
    useRenderContext();
  const { output } = useQrContext();

  const [funcKeys, _setFuncKeys] = createSignal<string[]>([]);
  const [thumbs, setThumbs] = createSignal<Thumbs>({} as Thumbs);
  const [view, setView] = createSignal<"grid" | "list">("grid");

  const setFuncKeys = (...args: any[]) => {
    _setFuncKeys(...args);
    const keys = funcKeys();
    localStorage.setItem(FUNC_KEYS, keys.filter((key) => !presetKeys.includes(key)).join(","));
  };

  const allKeys = createMemo(() => {
    const keys = funcKeys();
    if (keys.length === 0) return presetKeys;
    return keys;
  });

  const importCode = async (code: string) => {
    const utilsUrl = new URL(`${import.meta.env.BASE_URL}utils.js`, location.origin).href;
    const resolvedCode = code.replace(/(\bfrom\s*["'])qrframe(["'])/g, `$1${utilsUrl}$2`);

    const blob = new Blob([resolvedCode], { type: "text/javascript" });
    const url = URL.createObjectURL(blob);

    const {
      renderSVG,
      renderCanvas,
      paramsSchema: rawParamsSchema,
    } = await import(/* @vite-ignore */ url);

    let type = "" as "svg" | "canvas";
    if (typeof renderSVG === "function") {
      type = "svg";
    }
    if (typeof renderCanvas === "function") {
      if (type) {
        throw new Error("renderSVG and renderCanvas cannot both be exported");
      }
      type = "canvas";
    }
    if (!type) {
      throw new Error("renderSVG or renderCanvas must be exported");
    }

    const parsedParamsSchema = parseParamsSchema(rawParamsSchema);

    return { type, url, parsedParamsSchema };
  };

  const saveAndRun = async (code: string, save: boolean, thumbnail: boolean) => {
    try {
      if (save) {
        localStorage.setItem(renderKey(), code);
      }

      const { type, url, parsedParamsSchema } = await importCode(code);
      setError(null);

      if (!deepEqualObj(parsedParamsSchema, paramsSchema())) {
        setParams(defaultParams(parsedParamsSchema));
      }
      setParamsSchema(parsedParamsSchema);
      setRender((prev) => {
        if (prev != null) {
          URL.revokeObjectURL(prev.url);
        }
        return { type, url };
      });

      if (thumbnail) {
        asyncUpdateThumbnail(renderKey(), type, url, parsedParamsSchema);
      }
    } catch (e) {
      console.error("e", e!.toString());
      setError(e!.toString());
    }
  };

  const asyncUpdateThumbnail = (
    key: string,
    type: "svg" | "canvas",
    url: string,
    parsedParamsSchema: any,
  ) => {
    if (!thumbWorker) setupThumbWorker();
    const qrMatrix = output().qr;
    if (!qrMatrix) return;
    const timeoutId = setTimeout(() => {
      console.error(`[DesignGallery] Thumbnail took longer than 3 seconds, timed out!`, timeoutId);
      timeoutIdMap.delete(timeoutId);
      if (thumbWorker != null) {
        thumbWorker.terminate();
        thumbWorker = null;
      }
    }, 3000);
    timeoutIdMap.set(timeoutId, key);

    thumbWorker!.postMessage({
      type,
      url,
      qr: qrMatrix,
      params: defaultParams(parsedParamsSchema),
      requestId: timeoutId,
    });
  };

  let thumbWorker: Worker | null = null;
  const timeoutIdMap = new Map<number, string>();

  const setupThumbWorker = () => {
    thumbWorker = new Worker(`${import.meta.env.BASE_URL}thumbnailWorker.js`, { type: "module" });

    thumbWorker.onmessage = (e) => {
      clearTimeout(e.data.requestId);
      const key = timeoutIdMap.get(e.data.requestId)!;
      timeoutIdMap.delete(e.data.requestId);

      let thumbnail;
      switch (e.data.type) {
        case "svg":
          thumbnail = "data:image/svg+xml," + e.data.svg.replaceAll("#", "%23");
          break;
        case "canvas":
          const size = 96;
          const smallCanvas = document.createElement("canvas");
          smallCanvas.width = size;
          smallCanvas.height = size;
          const smallCtx = smallCanvas.getContext("2d")!;
          smallCtx.drawImage(e.data.bitmap, 0, 0, size, size);
          e.data.bitmap.close();
          thumbnail = smallCanvas.toDataURL("image/jpeg", 0.5);
          break;
        case "error":
          console.error(e.data.error);
          return;
      }

      localStorage.setItem(`${key}_thumb`, thumbnail!);
      setThumbs((prev) => ({ ...prev, [key]: thumbnail! }));
    };
  };

  // Initialize on mount
  onMount(async () => {
    async function updatePresetThumbnail(key: keyof typeof PRESET_CODE) {
      try {
        const { type, url, parsedParamsSchema } = await importCode(PRESET_CODE[key]);
        asyncUpdateThumbnail(key, type, url, parsedParamsSchema);
      } catch (e) {
        // skip
      }
    }
    const storedVersion = localStorage.getItem(PRESETS_VERSION);
    const upToDate = storedVersion != null && parseInt(storedVersion) >= VERSION;
    if (!upToDate) {
      localStorage.setItem(PRESETS_VERSION, VERSION.toString());
      for (const key of presetKeys) {
        updatePresetThumbnail(key as keyof typeof PRESET_CODE);
      }
    }

    const storedFuncKeys = localStorage.getItem(FUNC_KEYS);
    let keys;
    if (storedFuncKeys == null || storedFuncKeys === "") {
      keys = presetKeys;
    } else {
      keys = presetKeys.concat(storedFuncKeys.split(","));
    }
    setFuncKeys(keys);
    setExistingKey(keys[0]);

    for (const key of keys) {
      if (!upToDate && isPreset(key)) continue;

      const tryThumb = localStorage.getItem(`${key}_thumb`);
      if (tryThumb != null) {
        setThumbs((prev) => ({ ...prev, [key]: tryThumb }));
        continue;
      }
      if (isPreset(key)) updatePresetThumbnail(key);
    }
  });

  const setExistingKey = (key: string) => {
    setRenderKey(key);
    if (isPreset(key)) {
      saveAndRun(PRESET_CODE[key], false, false);
    } else {
      let storedCode = localStorage.getItem(key);
      if (storedCode == null) {
        storedCode = `Failed to load ${key}`;
      }
      saveAndRun(storedCode, false, false);
    }
  };

  const handleSelectPreset = async (key: string) => {
    setRenderKey(key);
    if (isPreset(key)) {
      await saveAndRun(PRESET_CODE[key], false, false);
    } else {
      let storedCode = localStorage.getItem(key);
      if (storedCode == null) {
        storedCode = `Failed to load ${key}`;
      }
      await saveAndRun(storedCode, false, false);
    }
  };

  const createAndSelectFunc = (name: string, code: string) => {
    let count = 1;
    let key = `${name} ${count}`;
    while (funcKeys().includes(key)) {
      count++;
      key = `${name} ${count}`;
    }
    setFuncKeys((prev) => [...prev, key]);
    setThumbs((prev) => ({ ...prev, [key]: LOADING_THUMB }));
    setRenderKey(key);
    saveAndRun(code || Tutorial, true, true);
  };

  const handleCreateCustom = () => {
    createAndSelectFunc("custom", "");
  };

  return (
    <section class={props.class} aria-labelledby="gallery-heading">
      <div class="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 id="gallery-heading" class="text-h4 font-display font-semibold text-fg-primary">
          Design Gallery
        </h2>
        <div class="flex items-center gap-2">
          <Button variant={view() === "grid" ? "outline" : "ghost"} size="sm" class="gap-1.5" onClick={() => setView("grid")} leftIcon={<Grid class="h-4 w-4" />}>
            Grid
          </Button>
          <Button variant={view() === "list" ? "outline" : "ghost"} size="sm" class="gap-1.5" onClick={() => setView("list")} leftIcon={<List class="h-4 w-4" />}>
            List
          </Button>
          <Button variant="primary" size="sm" onClick={handleCreateCustom} leftIcon={<Plus class="h-4 w-4" />}>
            Create Custom
          </Button>
        </div>
      </div>

      <div classList={{ "bento-grid": view() === "grid", "grid grid-cols-1 gap-3": view() === "list" }} role="list" aria-label="Available QR code designs">
        <For each={allKeys()}>
          {(key) => (
            <PresetCard
              name={key}
              isPreset={isPreset(key)}
              isActive={renderKey() === key}
              thumbnail={thumbs()[key] || ""}
              thumbs={thumbs}
              onClick={() => handleSelectPreset(key)}
              onRename={() => {}}
              onDelete={() => {}}
            />
          )}
        </For>
      </div>

      <p class="mt-4 text-caption text-fg-muted text-center">
        {presetKeys.length} built-in presets • {allKeys().length - presetKeys.length} custom designs
        <br />
        Hover a preset to preview, click to apply.
      </p>
    </section>
  );
}

