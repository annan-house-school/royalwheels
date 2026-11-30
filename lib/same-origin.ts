// Next may construct the internal URL with localhost behind a reverse proxy.
// The browser's Host and Origin must agree; do not trust x-forwarded-host here.
export function sameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  try {
    const url = new URL(origin);
    return ['http:', 'https:'].includes(url.protocol) && url.origin === origin && url.host === (req.headers.get('host') || new URL(req.url).host);
  } catch { return false; }
}
