// @refresh reload
import { createHandler, StartServer } from "@solidjs/start/server";

export default createHandler(() => (
  <StartServer
    document={({ assets, children, scripts }) => (
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <link rel="icon" href={`${import.meta.env.BASE_URL}favicon.svg`} />
          <title>NexusQR - Free QR Code Design Tool by Nexus World</title>
          <meta
            name="description"
            content="Create beautiful, scannable QR codes with NexusQR - a free, open-source QR code designer by Nexus World. Customize designs with code, export PNG/SVG, no signup required."
          />

          {/* Open Graph / Social Media */}
          <meta property="og:type" content="website" />
          <meta property="og:title" content="NexusQR - Free QR Code Design Tool by Nexus World" />
          <meta property="og:description" content="Create beautiful, scannable QR codes with NexusQR - a free, open-source QR code designer. 17 artistic presets, custom colors, shapes, effects, logo upload. Export PNG/SVG. No signup required." />
          <meta property="og:url" content="https://qr.nexusworld.in/" />
          <meta property="og:image" content="https://qr.nexusworld.in/og-image.png" />
          <meta property="og:site_name" content="NexusQR" />

          {/* Twitter Card */}
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content="NexusQR - Free QR Code Design Tool" />
          <meta name="twitter:description" content="Create beautiful, scannable QR codes with 17 artistic presets. Customize colors, shapes, effects, add logos. Export PNG/SVG. Free, no signup." />
          <meta name="twitter:image" content="https://qr.nexusworld.in/og-image.png" />

          {/* Canonical */}
          <link rel="canonical" href="https://qr.nexusworld.in/" />

          {/* Structured Data - SoftwareApplication */}
          <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            "name": "NexusQR",
            "applicationCategory": "DesignApplication",
            "operatingSystem": "Web",
            "offers": {
              "@type": "Offer",
              "price": "0",
              "priceCurrency": "USD"
            },
            "description": "Free QR code design tool with 17 artistic presets, custom colors, shapes, effects, and logo support. Export as PNG or SVG.",
            "url": "https://qr.nexusworld.in/",
            "publisher": {
              "@type": "Organization",
              "name": "Nexus World",
              "url": "https://www.nexusworld.in"
            }
          })}} />

          {assets}
        </head>
        <body class="bg-back-base text-fore-base">
          <div id="app">{children}</div>
          {scripts}
        </body>
      </html>
    )}
  />
));
