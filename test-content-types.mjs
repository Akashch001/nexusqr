// Test script to verify all QR content types encode correctly
// Standalone version for Node.js testing

function escapeWifi(str) {
  return str.replace(/[\\;,:"]/g, "\\$&");
}

function escapeVCard(str) {
  return str
    .replace(/\\/g, "\\\\")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r");
}

function encodeContent(type, values) {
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

      const urls = {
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

console.log("Testing QR Content Types...\n");

const testCases = {
  url: { url: "https://example.com/page?param=value" },
  whatsapp: { phone: "+15551234567", message: "Hello, I'm interested!" },
  "google-review": { placeId: "ChIJN1t_tDeuEmsRUsoyG83frY4", businessName: "Acme Coffee" },
  wifi: { ssid: "MyHomeWiFi", password: "secret123", encryption: "WPA", hidden: "false" },
  social: { platform: "instagram", username: "myhandle" },
  menu: { url: "https://menu.restaurant.com", restaurantName: "Bella Italia" },
  vcard: {
    name: "John Doe",
    organization: "Acme Inc.",
    title: "Director",
    phone: "+1 555 123 4567",
    email: "john@acme.com",
    url: "https://acme.com",
    address: "123 Main St, City, State 12345",
    note: "Met at Conference"
  },
  text: { text: "Hello World!\nMultiline text\nSpecial chars: \" ' ; : ," },
};

// Test each type
let passed = 0;
let failed = 0;

for (const [type, values] of Object.entries(testCases)) {
  console.log(`\n=== ${type.toUpperCase()} ===`);
  console.log("Input values:", values);

  try {
    const encoded = encodeContent(type, values);
    console.log("Encoded:", encoded);

    if (!encoded || typeof encoded !== "string") {
      console.error("❌ FAIL: Empty or invalid output");
      failed++;
    } else {
      console.log("✅ PASS: Valid output generated");
      passed++;
    }
  } catch (e) {
    console.error("❌ FAIL:", e);
    failed++;
  }
}

// Test Wi-Fi open network
console.log("\n=== WIFI OPEN NETWORK ===");
const openWifi = encodeContent("wifi", { ssid: "FreeWiFi", password: "", encryption: "nopass", hidden: "false" });
console.log("Open Wi-Fi:", openWifi);
if (openWifi && openWifi.startsWith("WIFI:")) {
  console.log("✅ PASS");
  passed++;
} else {
  console.error("❌ FAIL");
  failed++;
}

// Test social custom URL
console.log("\n=== SOCIAL CUSTOM ===");
const customSocial = encodeContent("social", { platform: "custom", username: "", customUrl: "https://custom.site/profile" });
console.log("Custom Social:", customSocial);
if (customSocial === "https://custom.site/profile") {
  console.log("✅ PASS");
  passed++;
} else {
  console.error("❌ FAIL");
  failed++;
}

// Test google review fallback
console.log("\n=== GOOGLE REVIEW FALLBACK ===");
const googleFallback = encodeContent("google-review", { placeId: "", businessName: "Best Coffee Shop" });
console.log("Google Review Fallback:", googleFallback);
if (googleFallback === "https://www.google.com/search?q=Best%20Coffee%20Shop+reviews") {
  console.log("✅ PASS");
  passed++;
} else {
  console.error("❌ FAIL");
  failed++;
}

// Test special chars in vCard
console.log("\n=== VCARD SPECIAL CHARS ===");
const vcardSpecial = encodeContent("vcard", {
  name: "John \"Doe\"",
  organization: "Acme, Inc.",
  phone: "+1 (555) 123-4567",
});
console.log("vCard with special chars:", vcardSpecial);
if (vcardSpecial.includes('John "Doe"') && vcardSpecial.includes("Acme\\, Inc.")) {
  console.log("✅ PASS: Special chars escaped");
  passed++;
} else {
  console.error("❌ FAIL: Special chars not escaped properly");
  failed++;
}

// Test WiFi special chars
console.log("\n=== WIFI SPECIAL CHARS ===");
const wifiSpecial = encodeContent("wifi", {
  ssid: "My;WiFi:Name",
  password: "pass\"word",
  encryption: "WPA",
  hidden: "false"
});
console.log("WiFi with special chars:", wifiSpecial);
if (wifiSpecial.includes("My\\;WiFi\\:Name") && wifiSpecial.includes('pass\\"word')) {
  console.log("✅ PASS: Special chars escaped");
  passed++;
} else {
  console.error("❌ FAIL: Special chars not escaped properly");
  failed++;
}

console.log(`\n=== SUMMARY: ${passed} passed, ${failed} failed ===`);
