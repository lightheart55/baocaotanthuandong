const GAS_EXEC_URL = 'https://script.google.com/macros/s/AKfycbyLdwd8aBHUrc6RrZ9u7qK8wDWrfHX6ZRRGksicUzw7bC0_oagHsbFDt3bb0e0NovaNVA/exec';

module.exports = async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, service: 'tyt-zalo-webhook' });
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const secretHeader = req.headers['x-bot-api-secret-token'] || '';
    const event = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);

    try {
      const gasResp = await fetch(GAS_EXEC_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          source: 'zalo_webhook',
          secretHeader: String(secretHeader),
          event: event
        }),
        signal: controller.signal
      });
      const text = await gasResp.text();
      let parsed = {};
      try { parsed = JSON.parse(text); } catch { parsed = { ok: true, raw: text.slice(0, 200) }; }
      if (parsed && parsed.error === 'Unauthorized webhook secret') {
        return res.status(401).json(parsed);
      }
      return res.status(200).json({ ok: true, forwarded: parsed });
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    return res.status(200).json({ ok: true, warning: err.message });
  }
};
