"use client";

/** Requests outside any locale (no layout available) fall back here. */
export default function GlobalNotFound() {
  return (
    <html lang="es">
      <body style={{ fontFamily: "system-ui", display: "grid", placeItems: "center", minHeight: "100svh", margin: 0 }}>
        <a href="/">404 · tlachia</a>
      </body>
    </html>
  );
}
