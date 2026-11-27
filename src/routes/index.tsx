import { createSignal, onCleanup, onMount } from "solid-js";
import { Portal } from "solid-js/web";
import { EditorV2 } from "~/components/editor/EditorV2";
import { ErrorToasts } from "~/components/ErrorToasts";
import { LivePreview } from "~/components/preview/LivePreview";
import { QrContextProvider } from "~/lib/QrContext";
import { RenderContextProvider } from "~/lib/RenderContext";
import { Header } from "~/components/layout/Header";

export default function Home() {
  onMount(() => {
    const viewport = window.visualViewport!;
    let prevHeight = viewport.height;
    const detectMobileKeyboard = () => {
      const prev = prevHeight;
      prevHeight = viewport.height;
      if (!textFocused()) return;
      if (viewport.height === prev) return;
      if (viewport.height > prev) {
        // closing mobile keyboard
        textRef.blur();
      }
    };
    viewport.addEventListener("resize", detectMobileKeyboard);
    onCleanup(() => {
      window.removeEventListener("resize", detectMobileKeyboard);
    });
  });

  let textRef: HTMLTextAreaElement;

  const [textFocused, setTextFocused] = createSignal(false);
  const [isAdvancedOpen, setIsAdvancedOpen] = createSignal(false);

  const onFocus = () => {
    setTextFocused(true);
  };
  const onBlur = () => {
    const before = qrPreview.getBoundingClientRect().top;
    if (before !== 0) {
      qrPreview.animate([{ top: `${before}px` }, { top: 0 }], {
        duration: 1000,
        easing: "ease-out",
      });
      window.scroll({
        top: 0,
        left: 0,
        behavior: "smooth",
      });
    }
    setTextFocused(false);
  };

  let qrPreview!: HTMLDivElement;

  return (
    <QrContextProvider>
      <RenderContextProvider>
        <div class="min-h-screen bg-neutral-0 dark:bg-neutral-900">
          <a href="#main-content" class="skip-link">
            Skip to main content
          </a>

          <Header
            onAdvancedToggle={() => setIsAdvancedOpen(!isAdvancedOpen())}
            isAdvancedOpen={isAdvancedOpen()}
          />

          <main id="main-content" class="container py-6 lg:py-10">
            <div class="grid lg:grid-cols-12 gap-6">
              {/* Left Panel: Editor */}
              <div class="lg:col-span-7 xl:col-span-6">
                <EditorV2
                  onTextFocus={onFocus}
                  onTextBlur={onBlur}
                  textRef={(ref) => (textRef = ref)}
                />
              </div>

              {/* Right Panel: Live Preview */}
              <div class="lg:col-span-5 xl:col-span-6">
                <div class="sticky top-20 lg:top-24">
                  <LivePreview
                    ref={qrPreview!}
                    class="bg-surface-elevated rounded-2xl border border-border p-6 shadow-card"
                  />
                </div>
              </div>
            </div>
          </main>

          <footer class="border-t border-border bg-surface/50 py-8">
            <div class="container flex flex-col md:flex-row items-center justify-between gap-4">
              <p class="text-caption text-fg-muted text-center md:text-left">
                Made with care by <a href="https://www.nexusworld.in" target="_blank" rel="noopener" class="text-brand-primary hover:underline font-medium">Nexus World</a>
              </p>
              <div class="flex items-center gap-4">
                <a
                  class="text-caption font-medium text-fg-secondary hover:text-brand-primary transition-colors"
                  href="https://github.com/nexusworld/nexusqr/issues"
                  target="_blank"
                  rel="noopener"
                >
                  Report bugs
                </a>
                <a
                  class="text-caption font-medium text-fg-secondary hover:text-brand-primary transition-colors"
                  href="https://github.com/nexusworld/nexusqr"
                  target="_blank"
                  rel="noopener"
                >
                  Source code
                </a>
                <a
                  class="text-caption font-medium text-fg-secondary hover:text-brand-primary transition-colors"
                  href="https://www.nexusworld.in"
                  target="_blank"
                  rel="noopener"
                >
                  Nexus World
                </a>
              </div>
            </div>
          </footer>

          <Portal>
            <ErrorToasts />
          </Portal>
        </div>
      </RenderContextProvider>
    </QrContextProvider>
  );
}

// Need to import lazy
import { lazy } from "solid-js";