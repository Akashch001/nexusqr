import { CheckCircle, AlertCircle, AlertTriangle, Download, Copy, Share2, ExternalLink, ChevronDown, Check } from "lucide-solid";
import { createSignal, createEffect, Show, Switch, type JSX, onMount, onCleanup, For } from "solid-js";
import { useQrContext } from "~/lib/QrContext";
import { useRenderContext } from "~/lib/RenderContext";
import { unwrap } from "solid-js/store";
import { ECL_LABELS } from "~/lib/options";
import { Button } from "../Button";
import { SplitButton } from "../SplitButton";
import { toastError, toastSuccess } from "../ErrorToasts";
import { validateQRCode, getValidationSummary, type QRValidationResult } from "~/lib/qr-validation";

type LivePreviewProps = {
  class?: string;
};

export function LivePreview(props: LivePreviewProps) {
  const { output } = useQrContext();
  const { render, error, svgParentRefs, addSvgParentRef, canvasRefs, addCanvasRef, params } = useRenderContext();
  const [validation, setValidation] = createSignal<QRValidationResult | null>(null);
  const [copyState, setCopyState] = createSignal<"idle" | "success" | "error">("idle");
  const [showMetadata, setShowMetadata] = createSignal(false);
  let copyResetTimeout: number | undefined;
  let i = svgParentRefs.length;
  let j = canvasRefs.length;
  onCleanup(() => {
    svgParentRefs.splice(i, 1);
    canvasRefs.splice(j, 1);
  });

  // Run validation on mount and when QR/params change
  createEffect(async () => {
    if (!output().err && output().qr) {
      const { validateQRCode } = await import("~/lib/qr-validation");
      // Use the already available params signal from component scope
      const paramsObj = unwrap(params);
      const result = await validateQRCode(output().qr, paramsObj);
      setValidation(result);
    } else {
      setValidation(null);
    }
  });

  const filename = () => output().text.slice(0, 50).replace(/[^a-zA-Z0-9-_]/g, "-") || "nexusqr";

  const pngBlob = async (resizeWidth: number, resizeHeight: number) => {
    if (output().err || !output().qr) return null;

    const minWidth = (output().qr.version * 4 + 17 + 4) * 20;

    let outCanvas: HTMLCanvasElement;
    if (render()?.type === "canvas") {
      if (resizeWidth === 0 && resizeHeight === 0) {
        const size = Math.max(canvasRefs[0].width, minWidth);
        resizeWidth = size;
        resizeHeight = size;
      }
      const bitmap = await createImageBitmap(canvasRefs[0], {
        resizeQuality: "pixelated",
        resizeWidth,
        resizeHeight,
      });
      outCanvas = document.createElement("canvas");
      outCanvas.width = resizeWidth;
      outCanvas.height = resizeHeight;
      const ctx = outCanvas.getContext("bitmaprenderer")!;
      ctx.transferFromImageBitmap(bitmap);
    } else {
      if (resizeWidth === 0 && resizeHeight === 0) {
        resizeWidth = minWidth;
        resizeHeight = minWidth;
      }
      outCanvas = document.createElement("canvas");
      outCanvas.width = resizeWidth;
      outCanvas.height = resizeHeight;
      const ctx = outCanvas.getContext("2d")!;

      const url = URL.createObjectURL(
        new Blob([svgParentRefs[0].innerHTML], {
          type: "image/svg+xml",
        }),
      );
      const img = new Image();
      img.src = url;
      await img.decode();
      ctx.drawImage(img, 0, 0, resizeWidth, resizeHeight);
      URL.revokeObjectURL(url);
    }

    return new Promise((resolve) => outCanvas.toBlob(resolve)) as Promise<Blob | null>;
  };

  const downloadSvg = async () => {
    if (output().err || !svgParentRefs[0]) return;
    const url = URL.createObjectURL(
      new Blob([svgParentRefs[0].innerHTML], {
        type: "image/svg+xml",
      }),
    );
    download(url, `${filename()}.svg`);
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = async () => {
    if (output().err) return;
    try {
      const png = await pngBlob(0, 0);
      if (png == null) throw "Failed to create PNG";

      const clipboardData: Record<string, Blob> = {
        "image/png": png,
      };
      if (render()?.type === "svg" && svgParentRefs[0]) {
        clipboardData["text/plain"] = new Blob([svgParentRefs[0].innerHTML], {
          type: "text/plain",
        });
      }

      await navigator.clipboard.write([new ClipboardItem(clipboardData)]);
      setCopyState("success");
      toastSuccess("Copied to clipboard");
    } catch (e) {
      setCopyState("error");
      toastError("Failed to copy", typeof e === "string" ? e : "Clipboard write failed");
    }
    clearTimeout(copyResetTimeout);
    copyResetTimeout = window.setTimeout(() => setCopyState("idle"), 2000);
  };

  const handleShare = async () => {
    if (output().err) return;
    let blob;
    try {
      blob = await pngBlob(0, 0);
      if (blob == null) throw "toBlob returned null";
    } catch (e) {
      toastError("Failed to create image", typeof e === "string" ? e : "pngBlob failed");
      return;
    }
    try {
      const shareData = {
        files: [
          new File([blob], `${filename()}.png`, {
            type: "image/png",
          }),
        ],
      };
      if (!navigator.canShare(shareData)) {
        throw new Error();
      }
      await navigator.share(shareData);
    } catch (e) {
      console.log(e);
      toastError("Native sharing failed", "File sharing not supported by browser");
    }
  };

  const renderValidationBadge = () => {
    if (!validation()) {
      return (
        <div class="flex items-center gap-3 px-4 py-3 bg-semantic-info-soft text-semantic-info rounded-xl border border-semantic-info/20 animate-scale-in shadow-sm">
          <div class="flex-shrink-0 p-1.5 bg-semantic-info/10 rounded-lg">
            <span class="h-5 w-5 animate-spin">⟳</span>
          </div>
          <div>
            <p class="font-semibold text-body-sm">Checking QR code...</p>
            <p class="text-caption text-semantic-info/80 mt-0.5">Validating scan reliability</p>
          </div>
        </div>
      );
    }

    const v = validation()!;
    const isValid = v.isValid;
    const hasWarnings = v.warnings.length > 0;

    if (isValid && !hasWarnings) {
      return (
        <div class="flex items-center gap-3 px-4 py-3 bg-semantic-success-soft text-semantic-success rounded-xl border border-semantic-success/20 animate-scale-in shadow-sm">
          <div class="flex-shrink-0 p-1.5 bg-semantic-success/10 rounded-lg">
            <CheckCircle class="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p class="font-semibold text-body-sm">QR code verified — Ready to download</p>
            <p class="text-caption text-semantic-success/80 mt-0.5">Excellent scanning reliability</p>
          </div>
        </div>
      );
    }

    if (isValid && hasWarnings) {
      return (
        <div class="flex items-start gap-3 px-4 py-3 bg-semantic-warning-soft text-semantic-warning rounded-xl border border-semantic-warning/20 animate-scale-in shadow-sm">
          <div class="flex-shrink-0 mt-0.5 p-1.5 bg-semantic-warning/10 rounded-lg">
            <AlertTriangle class="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p class="font-semibold text-body-sm">Adjust your QR design</p>
            <ul class="mt-2 ml-1 space-y-1 text-caption">
              <For each={v.warnings}>
                {(w) => (
                  <li class="flex items-start gap-1.5">
                    <span class="flex-shrink-0 w-1.5 h-1.5 mt-1.5 rounded-full bg-current" aria-hidden="true" />
                    <span>{w}</span>
                  </li>
                )}
              </For>
            </ul>
          </div>
        </div>
      );
    }

    return (
      <div class="flex items-start gap-3 px-4 py-3 bg-semantic-error-soft text-semantic-error rounded-xl border border-semantic-error/20 animate-scale-in shadow-sm">
        <div class="flex-shrink-0 mt-0.5 p-1.5 bg-semantic-error/10 rounded-lg">
          <AlertCircle class="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p class="font-semibold text-body-sm">QR code could not be verified</p>
          <ul class="mt-2 ml-1 space-y-1 text-caption">
            <For each={v.issues}>
              {(i) => (
                <li class="flex items-start gap-1.5">
                  <span class="flex-shrink-0 w-1.5 h-1.5 mt-1.5 rounded-full bg-current" aria-hidden="true" />
                  <span>{i}</span>
                </li>
              )}
            </For>
          </ul>
        </div>
      </div>
    );
  };

  const renderMetadata = () => {
    if (output().err || !output().qr) return null;
    const qr = output().qr;
    const v = validation();

    const metadataItems = [
      { label: "Version", value: `${qr.version} (${qr.version * 4 + 17}×${qr.version * 4 + 17})` },
      { label: "Error Correction", value: ECL_LABELS[qr.ecl] },
      ...(v ? [
        { label: "Quiet Zone", value: `${v.metadata.estimatedQuietZone} modules` },
        { label: "Contrast Ratio", value: `${v.metadata.contrastRatio.toFixed(2)}:1` },
      ] : []),
    ];

    return (
      <div class="mt-4 pt-4 border-t border-border animate-slide-up">
        <div class="grid grid-cols-2 gap-3 text-body-sm">
          <For each={metadataItems}>
            {(item) => (
              <div class="bg-surface-elevated/50 rounded-lg p-3 border border-border/50">
                <p class="text-fg-muted text-caption-sm uppercase tracking-wide mb-1">{item.label}</p>
                <p class="font-medium text-fg-primary">{item.value}</p>
              </div>
            )}
          </For>
        </div>
      </div>
    );
  };

  return (
    <div class={props.class}>
      {/* QR Canvas */}
      <div class="relative">
        <div class="aspect-square w-full max-w-[400px] mx-auto">
          <div class="checkerboard aspect-square w-full rounded-xl border border-border overflow-hidden relative bg-surface shadow-lg">
            <div
              classList={{
                hidden: render()?.type !== "svg",
              }}
              ref={addSvgParentRef}
            ></div>
            <canvas
              classList={{
                "w-full h-full image-render-pixel": true,
                hidden: render()?.type !== "canvas",
              }}
              ref={addCanvasRef}
            ></canvas>
            <Show when={error()}>
              <div class="absolute inset-0 flex items-center justify-center bg-surface/95 p-4 text-center text-error animate-fade-in">
                <AlertCircle class="h-6 w-6 mx-auto mb-2" />
                <p class="text-body-sm">{error()}</p>
              </div>
            </Show>

            {/* Render type indicator */}
            <div class="absolute bottom-2 right-2 px-2 py-1 bg-neutral-900/80 dark:bg-neutral-0/80 backdrop-blur-sm rounded-full text-[10px] font-mono font-medium text-white/90 dark:text-neutral-900/90">
              {render()?.type === "svg" ? "SVG" : "Canvas"}
            </div>
          </div>
        </div>

        {/* Validation Badge */}
        <div class="mt-4 animate-slide-up">
          {renderValidationBadge()}
        </div>

        {/* Export Actions - Enhanced with better visual hierarchy */}
        <div class="mt-5 space-y-3 animate-slide-up">
          {/* Primary download row */}
          <div class="flex flex-col sm:flex-row gap-3">
            <SplitButton
              disabled={!!output().err}
              onPng={async (resizeWidth, resizeHeight) => {
                if (output().err) return;
                try {
                  const blob = await pngBlob(resizeWidth, resizeHeight);
                  if (blob == null) throw "toBlob returned null";
                  const url = URL.createObjectURL(blob);
                  download(url, `${filename()}.png`);
                  URL.revokeObjectURL(url);
                  toastSuccess("PNG downloaded");
                } catch (e) {
                  toastError("Failed to create image", e as string);
                }
              }}
              onSvg={downloadSvg}
              class="flex-1"
            >
              <Button variant="primary" size="lg" fullWidth leftIcon={<Download class="h-5 w-5" />} class="group">
                <span class="flex items-center justify-center gap-2">
                  Download PNG
                  <span class="opacity-0 group-hover:opacity-100 transition-opacity text-[10px]">High-res</span>
                </span>
              </Button>
              <Button variant="outline" size="lg" leftIcon={<Download class="h-4 w-4" />} class="hidden sm:flex items-center gap-1.5">
                <span>SVG</span>
                <span class="text-[10px] opacity-70">Vector</span>
              </Button>
            </SplitButton>

            <Show when={render()?.type === "svg"}>
              <Button
                variant="outline"
                size="lg"
                disabled={!!output().err}
                onClick={downloadSvg}
                leftIcon={<Download class="h-5 w-5" />}
                class="flex-1 sm:w-auto items-center gap-1.5"
              >
                <span>SVG</span>
                <span class="text-[10px] opacity-70">Vector</span>
              </Button>
            </Show>
          </div>

          {/* Secondary actions row */}
          <div class="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="md"
              disabled={!!output().err}
              onClick={copyToClipboard}
              title="Copy to clipboard"
              class="flex-1 min-w-[120px] sm:w-auto items-center gap-2"
            >
              <Switch fallback={<Copy class="h-4 w-4" />}>
                <Match when={copyState() === "success"}>
                  <Check class="h-4 w-4 text-semantic-success" />
                </Match>
                <Match when={copyState() === "error"}>
                  <AlertCircle class="h-4 w-4 text-semantic-error" />
                </Match>
              </Switch>
              <span class="hidden xs:inline">Copy</span>
              <span class="xs:hidden" aria-hidden="true">Copy</span>
            </Button>

            <Button
              variant="outline"
              size="md"
              disabled={!!output().err}
              onClick={handleShare}
              title="Share"
              class="flex-1 min-w-[120px] sm:w-auto items-center gap-2 md:hidden"
            >
              <Share2 class="h-4 w-4" />
              <span>Share</span>
            </Button>

            {/* Metadata toggle - desktop */}
            <Button
              variant="ghost"
              size="md"
              onClick={() => setShowMetadata(!showMetadata())}
              class="flex-1 min-w-[120px] sm:w-auto items-center gap-2 hidden lg:flex"
            >
              <ChevronDown class="h-4 w-4 transition-transform duration-fast" classList={{ "rotate-180": showMetadata() }} />
              <span>QR Details</span>
            </Button>
          </div>
        </div>

        {/* Metadata - Desktop (collapsible) */}
        <Show when={showMetadata()}>
          <div class="mt-4 animate-slide-up">
            <details class="group border border-border rounded-xl overflow-hidden bg-surface">
              <summary class="flex items-center justify-between p-4 bg-surface-elevated cursor-pointer list-none">
                <span class="font-medium text-body-sm text-fg-primary flex items-center gap-2">
                  <svg class="h-4 w-4 text-fg-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  QR Details
                </span>
                <ChevronDown class="h-5 w-5 text-fg-muted transition-transform duration-fast group-open:rotate-180" />
              </summary>
              <div class="p-4 bg-surface animate-fade-in">
                {renderMetadata()}
              </div>
            </details>
          </div>
        </Show>

        {/* Mobile Metadata (collapsible) - always shown on mobile */}
        <div class="lg:hidden mt-4 animate-slide-up">
          <details class="group border border-border rounded-xl overflow-hidden bg-surface">
            <summary class="flex items-center justify-between p-4 bg-surface-elevated cursor-pointer list-none">
              <span class="font-medium text-body-sm text-fg-primary flex items-center gap-2">
                <svg class="h-4 w-4 text-fg-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                QR Details
              </span>
              <ChevronDown class="h-5 w-5 text-fg-muted transition-transform duration-fast group-open:rotate-180" />
            </summary>
            <div class="p-4 bg-surface animate-fade-in">
              {renderMetadata()}
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}

function download(href: string, name: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}