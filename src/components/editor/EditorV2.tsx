import { Code2, ChevronLeft, ChevronRight, Palette, Sparkles } from "lucide-solid";
import { For, Show, createSignal, createMemo, onMount, type JSX } from "solid-js";
import { createStore } from "solid-js/store";
import { deepEqualObj, defaultParams, parseParamsSchema, type ParamsSchema } from "~/lib/params";
import { PRESET_CODE } from "~/lib/presets";
import { useQrContext } from "~/lib/QrContext";
import { useRenderContext, type RenderType } from "~/lib/RenderContext";
import Tutorial from "../../../presets/Tutorial?raw";
import { Button } from "../Button";
import { Collapsible } from "../Collapsible";
import { ContentMenuTrigger, ContextMenuProvider } from "../ContextMenu";
import { ControlledDialog, DialogButton } from "../Dialog";
import { Switch } from "../Switch";
import { TextInput } from "../TextInput";
import { ContentInput } from "./ContentInput";
import { CustomizePanel } from "./CustomizePanel";
import { DesignGallery } from "../gallery/DesignGallery";
import { Settings } from "./Settings";

const CodeEditor = lazy(() => {
  return import("./CodeEditor").then((module) => ({
    default: module.CodeEditor,
  }));
});

const FUNC_KEYS = "funcKeys";
const PRESETS_VERSION = "presetsVersion";
const VERSION = 2;

const LOADING_THUMB = `data:image/svg+xml,<svg viewBox="-12 -12 48 48" xmlns="http://www.w3.org/2000/svg"><path d="M10.14,1.16a11,11,0,0,0-9,8.92A1.59,1.59,0,0,0,2.46,12,1.52,1.52,0,0,0,4.11,10.7a8,8,0,0,1,6.66-6.61A1.42,1.42,0,0,0,12,2.69h0A1.57,1.57,0,0,0,10.14,1.16Z"><animateTransform attributeName="transform" type="rotate" dur="0.75s" values="0 12 12;360 12 12" repeatCount="indefinite"/></path></svg>`;

type Thumbs = { [T in keyof typeof PRESET_CODE]: string } & {
  [key: string]: string;
};

const presetKeys = Object.keys(PRESET_CODE);
function isPreset(key: string): key is keyof typeof PRESET_CODE {
  return presetKeys.includes(key);
}

type EditorV2Props = {
  class?: string;
};

export function EditorV2(props: EditorV2Props) {
  const { setInputQr, output } = useQrContext();
  const { paramsSchema, setParamsSchema, setParams, renderKey, setRenderKey, setRender, setError, params } =
    useRenderContext();

  const [code, setCode] = createSignal(PRESET_CODE.Basic);
  const [funcKeys, _setFuncKeys] = createStore<string[]>([]);
  const [thumbs, setThumbs] = createStore<Thumbs>({} as Thumbs);

  // Dialog open state
  const [renameOpen, setRenameOpen] = createSignal(false);
  const [deleteOpen, setDeleteOpen] = createSignal(false);
  const [dialogKey, setDialogKey] = createSignal<string>("");

  // Advanced mode
  const [showCode, setShowCode] = createSignal(false);

  let thumbWorker: Worker | null = null;
  const timeoutIdMap = new Map<number, string>();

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
        setThumbs(key, tryThumb);
        continue;
      }
      if (isPreset(key)) updatePresetThumbnail(key);
    }
  });

  const setFuncKeys: typeof _setFuncKeys = (...args: any[]) => {
    _setFuncKeys(...args);
    localStorage.setItem(FUNC_KEYS, funcKeys.filter((key) => !presetKeys.includes(key)).join(","));
  };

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

    let type = "" as RenderType;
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
      setCode(code);
      if (save) {
        localStorage.setItem(renderKey(), code);
      }

      const { type, url, parsedParamsSchema } = await importCode(code);
      setError(null);

      batch(() => {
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
    parsedParamsSchema: ParamsSchema,
  ) => {
    if (thumbWorker == null) setupThumbWorker();

    const timeoutId = setTimeout(() => {
      console.error(`[EditorV2] Thumbnail took longer than 3 seconds, timed out!`, timeoutId);
      timeoutIdMap.delete(timeoutId);
      if (thumbWorker != null) {
        thumbWorker.terminate();
        thumbWorker = null;
      }
    }, 3000);
    timeoutIdMap.set(timeoutId, key);

    // Use each preset's own renderer with an actual QR matrix.
    const qrMatrix = output().qr;
    if (!qrMatrix) return;

    thumbWorker!.postMessage({
      type,
      url,
      qr: qrMatrix,
      params: defaultParams(parsedParamsSchema),
      requestId: timeoutId,
    });
  };

  const setupThumbWorker = () => {
    console.log("Starting thumbnailWorker");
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
      setThumbs(key, thumbnail!);
    };
  };

  const createAndSelectFunc = (name: string, code: string) => {
    let count = 1;
    let key = `${name} ${count}`;
    while (funcKeys.includes(key)) {
      count++;
      key = `${name} ${count}`;
    }
    setFuncKeys(funcKeys.length, key);
    setThumbs(key, LOADING_THUMB);
    setRenderKey(key);
    saveAndRun(code, true, true);
  };

  // Advanced mode toggle
  const toggleAdvanced = () => {
    setShowCode(!showCode());
  };

  return (
    <div class={props.class}>
      {/* Content Input */}
      <ContentInput />

      {/* Data Settings (Collapsible) */}
      <Collapsible trigger="Data Settings" class="mt-4">
        <Settings />
      </Collapsible>

      {/* Render Settings */}
      <Collapsible trigger="Design" defaultOpen class="mt-4">
        <ControlledDialog
          open={renameOpen()}
          setOpen={setRenameOpen}
          title={`Rename ${dialogKey()}`}
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          {(close) => {
            const key = dialogKey();
            const [rename, setRename] = createSignal(key);
            const [duplicate, setDuplicate] = createSignal(false);

            let ref!: HTMLInputElement;
            onMount(() => ref.focus());

            const onSubmit = () => {
              if (rename() === key) return close();
              if (funcKeys.includes(rename())) {
                setDuplicate(true);
                return;
              }

              const thumb = thumbs[key];
              localStorage.setItem(rename(), code());
              localStorage.setItem(`${rename()}_thumb`, thumb);
              localStorage.removeItem(key);
              localStorage.removeItem(`${key}_thumb`);
              setThumbs(rename(), thumb);
              setThumbs(key, undefined!);
              setFuncKeys(funcKeys.indexOf(key), rename());
              setRenderKey(rename());
              close();
            };
            return (
              <>
                <TextInput
                  class="mt-2"
                  ref={ref}
                  defaultValue={rename()}
                  onInput={(s) => {
                    if (duplicate()) setDuplicate(false);
                    setRename(s);
                  }}
                  placeholder={key}
                  onKeyDown={(e) => e.key === "Enter" && onSubmit()}
                />
                <div class="absolute p-1 text-sm text-error">
                  <Show when={duplicate()}>{rename()} already exists.</Show>
                </div>
                <Button variant="primary" size="sm" class="mt-4" onClick={onSubmit}>
                  Confirm
                </Button>
              </>
            );
          }}
        </ControlledDialog>
        <ControlledDialog
          open={deleteOpen()}
          setOpen={setDeleteOpen}
          title={`Delete ${dialogKey()}`}
        >
          {(close) => {
            const key = dialogKey();
            return (
              <>
                <p class="mb-4 text-body-sm text-fg-secondary">Are you sure you want to delete this design?</p>
                <div class="flex justify-end gap-2">
                  <Button variant="destructive" size="sm"
                    onMouseDown={() => {
                      localStorage.removeItem(key);
                      localStorage.removeItem(`${key}_thumb`);
                      setThumbs(key, undefined!);
                      setFuncKeys((keys) => keys.filter((k) => k !== key));
                      setExistingKey(funcKeys[0]);
                      close();
                    }}
                  >
                    Delete
                  </Button>
                  <Button variant="ghost" size="sm" onMouseDown={close}>Cancel</Button>
                </div>
              </>
            );
          }}
        </ControlledDialog>

        <div class="space-y-6">
          {/* Advanced Mode Toggle */}
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-h6 font-display font-semibold text-fg-primary">Customize</h3>
              <p class="text-caption text-fg-muted">Adjust colors, shapes, and effects for your design</p>
            </div>
            <Button
              variant={showCode() ? "primary" : "outline"}
              size="sm"
              leftIcon={showCode() ? <ChevronLeft class="h-4 w-4" /> : <Code2 class="h-4 w-4" />}
              onClick={toggleAdvanced}
              class="gap-1.5"
            >
              {showCode() ? "Hide Code" : "Advanced"}
            </Button>
          </div>

          {/* Customize Panel (Visual) */}
          <Show when={!showCode()}>
            <CustomizePanel />
          </Show>

          {/* Code Editor (Advanced) */}
          <Show when={showCode()}>
            <div class="animate-slide-up">
              <Suspense fallback={<div class="h-96 flex items-center justify-center text-fg-muted">Loading editor...</div>}>
                <CodeEditor
                  initialValue={code()}
                  onSave={(code, updateThumbnail) => {
                    if (presetKeys.includes(renderKey())) {
                      createAndSelectFunc(renderKey(), code);
                    } else {
                      saveAndRun(code, true, updateThumbnail);
                    }
                  }}
                />
              </Suspense>
            </div>
          </Show>

          {/* Design Gallery */}
          <DesignGallery class="mt-8" />
        </div>
      </Collapsible>
    </div>
  );
}

// Need to import batch, lazy
import { batch, lazy } from "solid-js";
