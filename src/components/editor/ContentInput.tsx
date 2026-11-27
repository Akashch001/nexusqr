import { Globe, Link2, X, Loader2 } from "lucide-solid";
import { createSignal, createMemo, type JSX, onMount, For, Show } from "solid-js";
import { useQrContext } from "~/lib/QrContext";
import { Button } from "../Button";
import { QrContentSelector, getFieldsForType, encodeContent, QrContentType } from "./QrContentSelector";
import { TextInput } from "../TextInput";

export function ContentInput() {
  const { inputQr, setInputQr } = useQrContext();
  const [contentType, setContentType] = createSignal<QrContentType>("url");
  const [formValues, setFormValues] = createSignal<Record<string, string>>({});
  const [isGenerating, setIsGenerating] = createSignal(false);

  // Initialize form values from existing QR text
  onMount(() => {
    const text = inputQr.text;
    const detectedType = detectContentType(text);
    setContentType(detectedType);
    const fields = getFieldsForType(detectedType);
    const values = parseExistingContent(detectedType, text);
    setFormValues(values);
    // Set initial input
    setInputQr("text", encodeContent(detectedType, values) || "https://qr.nexusworld.in");
  });

  const handleTypeChange = (type: QrContentType) => {
    setContentType(type);
    setFormValues({});
    // Don't update QR yet - wait for user to fill fields
  };

  const handleFieldChange = (fieldId: string, value: string) => {
    setFormValues(prev => ({ ...prev, [fieldId]: value }));
    // Debounce QR generation
    clearTimeout((window as any).qrDebounce);
    (window as any).qrDebounce = setTimeout(() => {
      const type = contentType();
      const newValues = { ...formValues(), [fieldId]: value };
      const encoded = encodeContent(type, newValues);
      if (encoded) {
        setIsGenerating(true);
        setInputQr("text", encoded);
        setTimeout(() => setIsGenerating(false), 100);
      }
    }, 150);
  };

  const handlePaste = async (e: ClipboardEvent) => {
    const text = e.clipboardData?.getData("text");
    if (text) {
      const detectedType = detectContentType(text.trim());
      setContentType(detectedType);
      const values = parseExistingContent(detectedType, text.trim());
      setFormValues(values);
      setInputQr("text", encodeContent(detectedType, values) || text.trim());
    }
  };

  const currentFields = createMemo(() => getFieldsForType(contentType()));

  return (
    <div class="space-y-4">
      {/* Content Type Selector */}
      <div>
        <label class="block text-body-sm font-medium text-fg-primary mb-2">QR Code Type</label>
        <QrContentSelector value={contentType} onChange={handleTypeChange} />
      </div>

      {/* Dynamic Form Fields */}
      <div class="space-y-3 animate-slide-up">
        <For each={currentFields()}>
          {(field) => (
            <div class="space-y-1">
              <label htmlFor={`qr-field-${field.id}`} class="block text-body-sm font-medium text-fg-primary">
                {field.label} {field.required && <span class="text-semantic-error" aria-hidden="true">*</span>}
              </label>
              <Show when={field.type === "textarea"}>
                <textarea
                  id={`qr-field-${field.id}`}
                  class="w-full bg-surface border-2 border-border rounded-xl px-4 py-3 text-body text-fg-primary placeholder:text-fg-muted transition-all duration-fast
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2
                    hover:border-border-dark
                    disabled:bg-neutral-50 disabled:text-fg-muted dark:disabled:bg-neutral-800"
                  placeholder={field.placeholder || ""}
                  value={formValues()[field.id] || ""}
                  onInput={(e) => handleFieldChange(field.id, e.currentTarget.value)}
                  rows={field.id === "message" || field.id === "address" || field.id === "note" ? 3 : 4}
                  style={{ minHeight: field.id === "message" ? "80px" : "100px", resize: "vertical" }}
                  aria-describedby={field.helpText ? `qr-field-${field.id}-help` : undefined}
                />
              </Show>
              <Show when={field.type === "select"}>
                <select
                  id={`qr-field-${field.id}`}
                  class="w-full bg-surface border-2 border-border rounded-xl px-4 py-3 text-body text-fg-primary transition-all duration-fast
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2
                    hover:border-border-dark
                    disabled:bg-neutral-50 disabled:text-fg-muted dark:disabled:bg-neutral-800"
                  value={formValues()[field.id] || (field.options?.[0]?.value || "")}
                  onChange={(e) => handleFieldChange(field.id, e.currentTarget.value)}
                >
                  <For each={field.options || []}>
                    {(opt) => <option value={opt.value}>{opt.label}</option>}
                  </For>
                </select>
              </Show>
              <Show when={field.type !== "textarea" && field.type !== "select"}>
                <input
                  id={`qr-field-${field.id}`}
                  type={field.type}
                  class="w-full bg-surface border-2 border-border rounded-xl px-4 py-3 text-body text-fg-primary placeholder:text-fg-muted transition-all duration-fast
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2
                    hover:border-border-dark
                    disabled:bg-neutral-50 disabled:text-fg-muted dark:disabled:bg-neutral-800"
                  placeholder={field.placeholder || ""}
                  value={formValues()[field.id] || ""}
                  onInput={(e) => handleFieldChange(field.id, e.currentTarget.value)}
                  aria-describedby={field.helpText ? `qr-field-${field.id}-help` : undefined}
                />
              </Show>
              <Show when={field.helpText}>
                <p id={`qr-field-${field.id}-help`} class="text-caption-sm text-fg-muted">{field.helpText}</p>
              </Show>
            </div>
          )}
        </For>
      </div>

      {/* Generated QR Preview / Raw Text Toggle */}
      <div class="pt-2 border-t border-border">
        <label class="block text-body-sm font-medium text-fg-primary mb-2">Generated Content</label>
        <div class="relative">
          <div class="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-fg-muted">
            <Globe class="h-5 w-5" aria-hidden="true" />
          </div>
          <Show when={isGenerating()}>
            <div class="absolute inset-y-0 right-0 flex items-center pr-4">
              <Loader2 class="h-5 w-5 text-brand-primary animate-spin" aria-hidden="true" />
            </div>
          </Show>
          <textarea
            id="qr-generated-content"
            class="w-full bg-surface border-2 border-border rounded-xl px-12 py-3 pr-12 text-body-sm font-mono text-fg-secondary placeholder:text-fg-muted transition-all duration-fast
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2
              hover:border-border-dark"
            placeholder="Content will appear here..."
            value={inputQr.text}
            readOnly
            rows={2}
            style={{ minHeight: "72px", resize: "vertical" }}
            aria-label="Generated QR code content"
          />
        </div>
        <p class="mt-2 text-caption text-fg-muted">
          This is the exact content that will be encoded. <kbd class="px-1.5 py-0.5 bg-neutral-100 dark:bg-neutral-800 rounded text-caption-sm font-mono">⌘+C</kbd> to copy.
        </p>
      </div>
    </div>
  );
}

// Detect content type from existing QR text
function detectContentType(text: string): QrContentType {
  if (!text) return "url";

  if (text.includes("wa.me/") || text.includes("api.whatsapp.com")) {
    return "whatsapp";
  }

  if (text.includes("search.google.com/local/writereview") || /^ChIJ[a-zA-Z0-9_-]+$/.test(text)) {
    return "google-review";
  }

  if (text.startsWith("WIFI:")) {
    return "wifi";
  }

  if (text.startsWith("BEGIN:VCARD")) {
    return "vcard";
  }

  if (text.startsWith("http://") || text.startsWith("https://")) {
    const socialDomains = [
      "facebook.com", "fb.com", "instagram.com", "twitter.com", "x.com",
      "linkedin.com", "youtube.com", "tiktok.com", "pinterest.com",
      "snapchat.com", "github.com", "behance.net", "dribbble.com"
    ];
    if (socialDomains.some(d => text.includes(d))) {
      return "social";
    }
    const menuDomains = ["menuless", "toasttab", "squareup", "clover", "grubhub", "doordash", "ubereats", "menufy", "menupages"];
    if (menuDomains.some(d => text.includes(d))) {
      return "menu";
    }
    return "url";
  }

  if (text.startsWith("tel:") || text.startsWith("mailto:") || /^\+?\d{10,}$/.test(text.replace(/[\s\-\(\)]/g, ""))) {
    return "text";
  }

  return "text";
}

// Parse existing QR content back into form fields
function parseExistingContent(type: QrContentType, text: string): Record<string, string> {
  const values: Record<string, string> = {};

  switch (type) {
    case "url":
    case "menu":
      values.url = text;
      break;

    case "whatsapp": {
      try {
        const url = new URL(text);
        const phone = url.pathname.replace("/", "");
        values.phone = phone;
        values.message = url.searchParams.get("text") || "";
      } catch {
        values.phone = text.replace("https://wa.me/", "").replace("?text=", "");
      }
      break;
    }

    case "google-review": {
      try {
        const url = new URL(text);
        const placeId = url.searchParams.get("placeid");
        if (placeId) {
          values.placeId = placeId;
        } else {
          values.businessName = text;
        }
      } catch {
        values.placeId = text;
      }
      break;
    }

    case "wifi": {
      // Parse WIFI:T:WPA;S:MyWiFi;P:password;H:false;;
      const ssidMatch = text.match(/S:([^;]*);/);
      const passMatch = text.match(/P:([^;]*);/);
      const encMatch = text.match(/T:([^;]*);/);
      const hiddenMatch = text.match(/H:([^;]*);/);

      if (ssidMatch) values.ssid = unescapeWifi(ssidMatch[1]);
      if (passMatch) values.password = unescapeWifi(passMatch[1]);
      if (encMatch) values.encryption = encMatch[1] || "WPA";
      if (hiddenMatch) values.hidden = hiddenMatch[1];
      break;
    }

    case "social": {
      // Try to detect platform from URL
      const platforms = {
        "instagram.com": "instagram",
        "facebook.com": "facebook",
        "fb.com": "facebook",
        "twitter.com": "twitter",
        "x.com": "twitter",
        "linkedin.com": "linkedin",
        "youtube.com": "youtube",
        "tiktok.com": "tiktok",
        "pinterest.com": "pinterest",
        "github.com": "github",
      };

      let detected = "custom";
      let username = "";

      for (const [domain, platform] of Object.entries(platforms)) {
        if (text.includes(domain)) {
          detected = platform;
          const match = text.match(new RegExp(`${domain.replace(".", "\\.")}[/@]([^/?#]+)`));
          if (match) username = match[1];
          break;
        }
      }

      values.platform = detected;
      values.username = username;
      if (detected === "custom") values.customUrl = text;
      break;
    }

    case "vcard": {
      // Parse vCard fields
      const lines = text.split(/\r?\n/);
      for (const line of lines) {
        if (line.startsWith("FN:")) values.name = unescapeVCard(line.slice(3));
        else if (line.startsWith("ORG:")) values.organization = unescapeVCard(line.slice(4));
        else if (line.startsWith("TITLE:")) values.title = unescapeVCard(line.slice(6));
        else if (line.startsWith("TEL")) values.phone = unescapeVCard(line.split(":")[1] || "");
        else if (line.startsWith("EMAIL:")) values.email = unescapeVCard(line.slice(6));
        else if (line.startsWith("URL:")) values.url = unescapeVCard(line.slice(4));
        else if (line.startsWith("ADR")) values.address = unescapeVCard(line.split(":")[1] || "");
        else if (line.startsWith("NOTE:")) values.note = unescapeVCard(line.slice(5));
      }
      break;
    }

    case "text":
      values.text = text;
      break;
  }

  return values;
}

function unescapeWifi(str: string): string {
  return str.replace(/\\([\\;,:"])/g, "$1");
}

function unescapeVCard(str: string): string {
  return str
    .replace(/\\\\/g, "\\")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r");
}