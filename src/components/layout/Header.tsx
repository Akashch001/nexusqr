import { Menu, X, Code2 } from "lucide-solid";
import { createSignal, Show, type JSX } from "solid-js";
import { Button } from "../Button";

type HeaderProps = {
  onAdvancedToggle: () => void;
  isAdvancedOpen: boolean;
};

export function Header(props: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = createSignal(false);

  return (
    <header class="sticky top-0 z-sticky w-full border-b border-border bg-surface/80 backdrop-blur-sm supports-[backdrop-filter]:bg-surface/60">
      <div class="container flex h-16 items-center justify-between gap-4">
        {/* Logo */}
        <div class="flex items-center gap-2">
          <a href="/" class="flex items-center gap-2" aria-label="NexusQR Home">
            <svg class="h-8 w-8" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <defs>
                <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6366F1"/>
                  <stop offset="100%" stopColor="#F43F5E"/>
                </linearGradient>
              </defs>
              <rect width="32" height="32" rx="6" fill="url(#logoGrad)"/>
              <path d="M8 8h4v4H8zM16 8h4v4h-4zM24 8h4v4h-4zM8 16h4v4H8zM16 16h4v4h-4zM24 16h4v4h-4z" fill="white"/>
            </svg>
            <span class="font-display text-h5 font-bold text-fg-primary">NexusQR</span>
          </a>
        </div>

        {/* Desktop Actions */}
        <div class="hidden md:flex md:items-center md:gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={props.onAdvancedToggle}
            aria-expanded={props.isAdvancedOpen}
            aria-label={props.isAdvancedOpen ? "Close advanced mode" : "Open advanced mode"}
            class="gap-1.5"
            leftIcon={<Code2 class="h-4 w-4" aria-hidden="true" />}
          >
            <span class="hidden sm:inline">Advanced</span>
          </Button>
        </div>

        {/* Mobile Menu Button */}
        <div class="md:hidden">
          <Button
            variant="ghost"
            size="sm"
            class="p-2"
            aria-label={mobileMenuOpen() ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen()}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen())}
          >
            {mobileMenuOpen() ? <X class="h-5 w-5" aria-hidden="true" /> : <Menu class="h-5 w-5" aria-hidden="true" />}
          </Button>
        </div>
      </div>

      {/* Mobile Menu */}
      <Show when={mobileMenuOpen()}>
        <div class="md:hidden border-t border-border bg-surface p-4 animate-slide-down">
          <Button
            variant="ghost"
            size="md"
            fullWidth
            justify="start"
            leftIcon={<Code2 class="h-4 w-4" aria-hidden="true" />}
            onClick={() => { props.onAdvancedToggle(); setMobileMenuOpen(false); }}
            aria-expanded={props.isAdvancedOpen}
          >
            {props.isAdvancedOpen ? "Close Advanced Mode" : "Open Advanced Mode"}
          </Button>
        </div>
      </Show>
    </header>
  );
}