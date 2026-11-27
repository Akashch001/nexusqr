import {
  Globe,
  MessageCircle,
  Star,
  Wifi,
  Users,
  Utensils,
  User,
  Type,
  ChevronDown,
  Check
} from "lucide-solid";
import { createSignal, createMemo, type JSX, onMount, Show } from "solid-js";
import { useQrContext } from "~/lib/QrContext";
import { Button } from "../Button";

export type QrContentType =
  | "url"
  | "whatsapp"
  | "google-review"
  | "wifi"
  | "social"
  | "menu"
  | "vcard"
  | "text";

interface ContentTypeConfig {
  id: QrContentType;
  label: string;
  description: string;
  icon: JSX.Element;
  placeholder: string;
}

const CONTENT_TYPES: ContentTypeConfig[] = [
  {
    id: "url",
    label: "Website URL",
    description: "Link to any website or landing page",
    icon: <Globe class="h-5 w-5" aria-hidden="true" />,
    placeholder: "https://example.com",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    description: "Start a chat with prefilled message",
    icon: <MessageCircle class="h-5 w-5" aria-hidden="true" />,
    placeholder: "Phone number with country code",
  },
  {
    id: "google-review",
    label: "Google Review",
    description: "Direct link to leave a Google review",
    icon: <Star class="h-5 w-5" aria-hidden="true" />,
    placeholder: "Place ID or business name",
  },
  {
    id: "wifi",
    label: "Wi-Fi",
    description: "Share network credentials",
    icon: <Wifi class="h-5 w-5" aria-hidden="true" />,
    placeholder: "Network name (SSID)",
  },
  {
    id: "social",
    label: "Social Media",
    description: "Profile link for any platform",
    icon: <Users class="h-5 w-5" aria-hidden="true" />,
    placeholder: "Username or profile URL",
  },
  {
    id: "menu",
    label: "Digital Menu",
    description: "Link to online menu or ordering",
    icon: <Utensils class="h-5 w-5" aria-hidden="true" />,
    placeholder: "https://menu.example.com",
  },
  {
    id: "vcard",
    label: "Contact Card",
    description: "vCard for contact sharing",
    icon: <User class="h-5 w-5" aria-hidden="true" />,
    placeholder: "Full name",
  },
  {
    id: "text",
    label: "Plain Text",
    description: "Any text content",
    icon: <Type class="h-5 w-5" aria-hidden="true" />,
    placeholder: "Enter any text...",
  },
];

type QrContentSelectorProps = {
  class?: string;
  value: QrContentType;
  onChange: (type: QrContentType) => void;
};

export function QrContentSelector(props: QrContentSelectorProps) {
  const { class: className, value, onChange } = props;
  const { inputQr, setInputQr } = useQrContext();
  const [open, setOpen] = createSignal(false);
  let dropdownRef!: HTMLDivElement;

  const handleClickOutside = (e: MouseEvent) => {
    if (dropdownRef && !dropdownRef.contains(e.target as Node)) {
      setOpen(false);
    }
  };

  onMount(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  });

  const handleSelect = (type: QrContentType) => {
    setOpen(false);
    onChange(type);
    // Reset input to appropriate placeholder when type changes
    const config = CONTENT_TYPES.find(c => c.id === type);
    if (config) {
      setInputQr("text", "");
    }
  };

  const currentConfig = createMemo(() => CONTENT_TYPES.find(c => c.id === value()) || CONTENT_TYPES[0]);

  return (
    <div class={`relative ${className || ""}`} ref={dropdownRef}>
      {/* Selected Type Button */}
      <button
        type="button"
        class="w-full h-12 flex items-center gap-3 px-4 py-3 bg-surface border-2 border-border rounded-xl
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2
          hover:border-brand-primary/50
          transition-all duration-fast"
        onClick={() => setOpen(!open())}
        aria-expanded={open()}
        aria-haspopup="listbox"
        aria-label="QR code content type"
      >
        <div class="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-lg bg-brand-primary-soft text-brand-primary">
          {currentConfig().icon}
        </div>
        <div class="flex-1 text-left min-w-0">
          <span class="text-body-sm font-medium text-fg-primary truncate block">
            {currentConfig().label}
          </span>
          <span class="text-caption-sm text-fg-muted">{currentConfig.description}</span>
        </div>
        <ChevronDown class="h-5 w-5 text-fg-muted flex-shrink-0 transition-transform duration-fast {open() ? 'rotate-180' : ''}" aria-hidden="true" />
      </button>

      {/* Dropdown */}
      <Show when={open()}>
        <div class="absolute z-popover mt-2 w-full origin-top animate-scale-in" role="listbox" aria-label="Content types">
          <div class="bg-surface border border-border rounded-xl shadow-xl overflow-hidden py-1">
            <For each={CONTENT_TYPES}>
              {(config) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={value() === config.id}
                  class="w-full flex items-center gap-3 px-4 py-3 text-left transition-colors duration-fast
                    hover:bg-neutral-50 dark:hover:bg-neutral-800
                    {value() === config.id ? 'bg-brand-primary-soft dark:bg-brand-primary/20' : ''}"
                  onClick={() => handleSelect(config.id)}
                >
                  <div class="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-800">
                    {config.icon}
                  </div>
                  <div class="flex-1 text-left min-w-0">
                    <span class="text-body-sm font-medium text-fg-primary truncate block">{config.label}</span>
                    <span class="text-caption-sm text-fg-muted truncate block">{config.description}</span>
                  </div>
                  <Show when={value === config.id}>
                    <Check class="h-5 w-5 text-brand-primary flex-shrink-0" aria-hidden="true" />
                  </Show>
                </button>
              )}
            </For>
          </div>
        </div>
      </Show>

      {/* Hidden input to track type for form submission */}
      <input type="hidden" name="qrContentType" value={value()} />
    </div>
  );
}

// Detect content type from existing QR text
function detectContentType(text: string): QrContentType {
  if (!text) return "url";

  // WhatsApp: wa.me or api.whatsapp.com
  if (text.includes("wa.me/") || text.includes("api.whatsapp.com")) {
    return "whatsapp";
  }

  // Google Review: search.google.com/local/writereview or place ID pattern
  if (text.includes("search.google.com/local/writereview") || /^ChIJ[a-zA-Z0-9_-]+$/.test(text)) {
    return "google-review";
  }

  // Wi-Fi: WIFI:T:WPA;S:...;P:...;;
  if (text.startsWith("WIFI:")) {
    return "wifi";
  }

  // vCard: BEGIN:VCARD
  if (text.startsWith("BEGIN:VCARD")) {
    return "vcard";
  }

  // URL detection
  if (text.startsWith("http://") || text.startsWith("https://")) {
    // Check for social media patterns
    const socialDomains = [
      "facebook.com", "fb.com", "instagram.com", "twitter.com", "x.com",
      "linkedin.com", "youtube.com", "tiktok.com", "pinterest.com",
      "snapchat.com", "github.com", "behance.net", "dribbble.com"
    ];
    if (socialDomains.some(d => text.includes(d))) {
      return "social";
    }
    // Check for menu/ordering platforms
    const menuDomains = ["menuless", "toasttab", "squareup", "clover", "grubhub", "doordash", "ubereats", "menufy", "menupages"];
    if (menuDomains.some(d => text.includes(d))) {
      return "menu";
    }
    return "url";
  }

  // Phone number or email
  if (text.startsWith("tel:") || text.startsWith("mailto:") || /^\+?\d{10,}$/.test(text.replace(/[\s\-\(\)]/g, ""))) {
    return "text";
  }

  return "text";
}

interface FormField {
  id: string;
  label: string;
  type: "text" | "tel" | "email" | "url" | "password" | "select" | "textarea";
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  helpText?: string;
}

const TYPE_FIELDS: Record<QrContentType, FormField[]> = {
  url: [
    { id: "url", label: "Website URL", type: "url", placeholder: "https://example.com", required: true },
  ],
  whatsapp: [
    { id: "phone", label: "Phone Number", type: "tel", placeholder: "+1 555 123 4567", required: true, helpText: "Include country code (e.g., +1 for US/CA)" },
    { id: "message", label: "Prefilled Message", type: "textarea", placeholder: "Hello, I'm interested in...", required: false, helpText: "Optional message to start the chat" },
  ],
  "google-review": [
    { id: "placeId", label: "Google Place ID", type: "text", placeholder: "ChIJN1t_tDeuEmsRUsoyG83frY4", required: true, helpText: "Find it at placeidfinder.com or use business name" },
    { id: "businessName", label: "Business Name (fallback)", type: "text", placeholder: "Acme Coffee Shop", required: false, helpText: "Used if Place ID is not available" },
  ],
  wifi: [
    { id: "ssid", label: "Network Name (SSID)", type: "text", placeholder: "MyWiFi", required: true },
    { id: "password", label: "Password", type: "password", placeholder: "••••••••", required: false, helpText: "Leave empty for open networks" },
    { id: "encryption", label: "Encryption", type: "select", required: true, options: [
      { value: "WPA", label: "WPA/WPA2/WPA3 (Personal)" },
      { value: "WEP", label: "WEP" },
      { value: "nopass", label: "No Password (Open)" },
    ]},
    { id: "hidden", label: "Hidden Network", type: "select", required: false, options: [
      { value: "false", label: "Visible (default)" },
      { value: "true", label: "Hidden SSID" },
    ]},
  ],
  social: [
    { id: "platform", label: "Platform", type: "select", required: true, options: [
      { value: "instagram", label: "Instagram" },
      { value: "facebook", label: "Facebook" },
      { value: "twitter", label: "X (Twitter)" },
      { value: "linkedin", label: "LinkedIn" },
      { value: "youtube", label: "YouTube" },
      { value: "tiktok", label: "TikTok" },
      { value: "pinterest", label: "Pinterest" },
      { value: "github", label: "GitHub" },
      { value: "custom", label: "Custom URL" },
    ]},
    { id: "username", label: "Username / Handle", type: "text", placeholder: "yourhandle", required: true, helpText: "Without @ symbol" },
    { id: "customUrl", label: "Custom Profile URL", type: "url", placeholder: "https://custom-platform.com/profile", required: false, helpText: "Only for Custom platform" },
  ],
  menu: [
    { id: "url", label: "Menu URL", type: "url", placeholder: "https://menu.restaurant.com", required: true },
    { id: "restaurantName", label: "Restaurant Name", type: "text", placeholder: "Bella Italia", required: false },
  ],
  vcard: [
    { id: "name", label: "Full Name", type: "text", placeholder: "John Doe", required: true },
    { id: "organization", label: "Company", type: "text", placeholder: "Acme Inc.", required: false },
    { id: "title", label: "Job Title", type: "text", placeholder: "Marketing Director", required: false },
    { id: "phone", label: "Phone", type: "tel", placeholder: "+1 555 123 4567", required: false },
    { id: "email", label: "Email", type: "email", placeholder: "john@acme.com", required: false },
    { id: "url", label: "Website", type: "url", placeholder: "https://acme.com", required: false },
    { id: "address", label: "Address", type: "textarea", placeholder: "123 Main St, City, State 12345", required: false },
    { id: "note", label: "Note", type: "textarea", placeholder: "Met at Conference 2024", required: false },
  ],
  text: [
    { id: "text", label: "Text Content", type: "textarea", placeholder: "Enter any text...", required: true, helpText: "Supports multiline text" },
  ],
};

export function getFieldsForType(type: QrContentType): FormField[] {
  return TYPE_FIELDS[type] || TYPE_FIELDS.text;
}

export function encodeContent(type: QrContentType, values: Record<string, string>): string {
  switch (type) {
    case "url":
      return values.url || "";

    case "whatsapp": {
      const phone = (values.phone || "").replace(/[\s\-\(\)]/g, "");
      const message = values.message ? encodeURIComponent(values.message) : "";
      return `https://wa.me/${phone}${message ? `?text=${message}` : ""}`;
    }

    case "google-review": {
      const placeId = values.placeId || "";
      if (placeId.startsWith("ChIJ")) {
        return `https://search.google.com/local/writereview?placeid=${placeId}`;
      }
      // Fallback: search by business name
      const name = encodeURIComponent(values.businessName || placeId);
      return `https://www.google.com/search?q=${name}+reviews`;
    }

    case "wifi": {
      const ssid = values.ssid || "";
      const password = values.password || "";
      const encryption = values.encryption || "WPA";
      const hidden = values.hidden === "true";
      if (encryption === "nopass") {
        return `WIFI:T:;S:${escapeWifi(ssid)};P:;;H:${hidden ? "true" : "false"};;`;
      }
      return `WIFI:T:${encryption};S:${escapeWifi(ssid)};P:${escapeWifi(password)};H:${hidden ? "true" : "false"};;`;
    }

    case "social": {
      const platform = values.platform || "custom";
      const username = values.username || "";
      const customUrl = values.customUrl || "";

      const urls: Record<string, string> = {
        instagram: `https://instagram.com/${username}`,
        facebook: `https://facebook.com/${username}`,
        twitter: `https://x.com/${username}`,
        linkedin: `https://linkedin.com/in/${username}`,
        youtube: `https://youtube.com/@${username}`,
        tiktok: `https://tiktok.com/@${username}`,
        pinterest: `https://pinterest.com/${username}`,
        github: `https://github.com/${username}`,
      };

      if (platform === "custom" && customUrl) {
        return customUrl;
      }
      return urls[platform] || customUrl || "";
    }

    case "menu":
      return values.url || "";

    case "vcard": {
      const parts = ["BEGIN:VCARD", "VERSION:3.0"];
      if (values.name) parts.push(`FN:${escapeVCard(values.name)}`);
      if (values.organization) parts.push(`ORG:${escapeVCard(values.organization)}`);
      if (values.title) parts.push(`TITLE:${escapeVCard(values.title)}`);
      if (values.phone) parts.push(`TEL;TYPE=CELL:${escapeVCard(values.phone)}`);
      if (values.email) parts.push(`EMAIL:${escapeVCard(values.email)}`);
      if (values.url) parts.push(`URL:${escapeVCard(values.url)}`);
      if (values.address) parts.push(`ADR;TYPE=WORK:;;${escapeVCard(values.address)};;;;`);
      if (values.note) parts.push(`NOTE:${escapeVCard(values.note)}`);
      parts.push("END:VCARD");
      return parts.join("\r\n");
    }

    case "text":
      return values.text || "";

    default:
      return "";
  }
}

function escapeWifi(str: string): string {
  return str.replace(/[\\;,:"]/g, "\\$&");
}

function escapeVCard(str: string): string {
  return str
    .replace(/\\/g, "\\\\")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r");
}