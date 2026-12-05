const integrityError = () =>
  new Error("The game data could not be loaded. Please try again.");

async function sha256(buffer) {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export async function decodeIndex(bytes, file) {
  let buffer = bytes;
  const magic = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength));
  if (magic[0] === 0x1f && magic[1] === 0x8b) {
    if (typeof DecompressionStream === "undefined")
      throw new Error(
        "This browser can’t load the game yet. Update it or try a newer browser.",
      );
    const reader = new Blob([bytes])
      .stream()
      .pipeThrough(new DecompressionStream("gzip"))
      .getReader();

    const output = new Uint8Array(file.inflatedBytes);
    let offset = 0;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (offset + value.byteLength > output.length) throw integrityError();
        output.set(value, offset);
        offset += value.byteLength;
      }
      if (offset !== output.length) throw integrityError();
      buffer = output.buffer;
    } catch {
      await reader.cancel().catch(() => {});
      throw integrityError();
    } finally {
      reader.releaseLock();
    }
  }
  if (
    buffer.byteLength !== file.inflatedBytes ||
    (await sha256(buffer)) !== file.inflatedSha256
  )
    throw integrityError();
  return buffer;
}

// The bytes are fetched directly. The Worker serves them gzip-encoded with a
// content hash in the file name, so the transfer is already compressed and the
// browser can cache it as an immutable asset. Older builds wrapped the payload
// in a JSON base64 envelope; that shape is still accepted so a tab running an
// old service worker cannot fail after a deploy.
export async function readIndex(file, baseURL, fetcher = fetch) {
  const path = String(file.transportPath ?? "").replace(/^\//, "");
  const attempt = async (url) => {
    const response = await fetcher(url);
    if (!response.ok)
      throw new Error(
        "The game data could not be downloaded. Check your connection and try again.",
      );
    const type = String(response.headers?.get?.("content-type") ?? "");
    if (type.includes("json")) {
      let payload;
      try {
        payload = await response.json();
      } catch {
        throw integrityError();
      }
      if (
        payload?.encoding !== "gzip-base64" ||
        typeof payload.data !== "string"
      )
        throw integrityError();
      let raw;
      try {
        raw = atob(payload.data);
      } catch {
        throw integrityError();
      }
      return decodeIndex(
        Uint8Array.from(raw, (char) => char.charCodeAt(0)).buffer,
        file,
      );
    }
    let bytes;
    try {
      bytes = await response.arrayBuffer();
    } catch {
      throw integrityError();
    }
    return decodeIndex(bytes, file);
  };
  try {
    return await attempt(`${baseURL}${path}`);
  } catch (error) {
    // A stale cached table fails the hash check even though the network is
    // fine. One cache-busting retry recovers it without forcing a reload.
    try {
      return await attempt(
        `${baseURL}${path}${path.includes("?") ? "&" : "?"}retry=${Date.now().toString(36)}`,
      );
    } catch {
      throw error;
    }
  }
}
