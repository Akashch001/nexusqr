let previousRequest = { cancelled: true };

// Thumbnails use the same preset renderer and a real Furious QR matrix from
// the editor, so every visible finder pattern corresponds to real QR data.
onmessage = async ({ data: { type, url, qr, params, requestId } }) => {
  previousRequest.cancelled = true;
  const request = { cancelled: false };
  previousRequest = request;

  try {
    if (type === "svg") {
      const { renderSVG } = await import(url);
      const svg = await renderSVG(qr, params);
      if (!request.cancelled) postMessage({ type, svg, requestId });
      return;
    }

    if (type === "canvas") {
      const { renderCanvas } = await import(url);
      const canvas = new OffscreenCanvas(0, 0);
      await renderCanvas(qr, params, canvas);
      if (!request.cancelled) {
        const bitmap = canvas.transferToImageBitmap();
        postMessage({ type, bitmap, requestId }, [bitmap]);
      }
    }
  } catch (error) {
    if (!request.cancelled) postMessage({ type: "error", error: String(error), requestId });
  }
};
