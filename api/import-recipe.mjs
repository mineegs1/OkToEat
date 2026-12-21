import { Buffer } from 'node:buffer';
import dns from 'node:dns/promises';
import net from 'node:net';

const MAX_HTML_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_REDIRECTS = 3;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 15;

const ipHits = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  if (ipHits.size > 500) {
    for (const [key, entry] of ipHits.entries()) {
      if (now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
        ipHits.delete(key);
      }
    }
  }

  const current = ipHits.get(ip);
  if (!current || now - current.windowStart > RATE_LIMIT_WINDOW_MS) {
    ipHits.set(ip, { count: 1, windowStart: now });
    return true;
  }

  if (current.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }

  current.count += 1;
  return true;
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function isAllowedOrigin(origin, reqHost) {
  if (!origin) return true; // App nativa Android/iOS o chiamata same-origin
  try {
    const parsed = new URL(origin);
    const host = parsed.host.toLowerCase();
    if (reqHost && host === reqHost.toLowerCase()) return true;
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return true;
    }
    const configured = process.env.EXPO_PUBLIC_APP_URL?.trim();
    if (configured) {
      const configuredHost = new URL(configured).host.toLowerCase();
      if (host === configuredHost) return true;
    }
    return false;
  } catch {
    return false;
  }
}

function isPrivateOrReservedIp(ip) {
  const version = net.isIP(ip);
  if (version === 4) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (version === 6) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('fe80:')) return true;
    if (lower.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(lower.replace('::ffff:', ''));
    }
    return false;
  }

  return true;
}

async function validatePublicUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    return null;
  }

  if (net.isIP(hostname)) {
    return isPrivateOrReservedIp(hostname) ? null : parsed;
  }

  try {
    const addresses = await dns.lookup(hostname, { all: true });
    if (!addresses || addresses.length === 0) return null;
    for (const entry of addresses) {
      if (isPrivateOrReservedIp(entry.address)) {
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

async function fetchHtmlSafely(initialUrl, signal) {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const validated = await validatePublicUrl(currentUrl);
    if (!validated) {
      return { errorStatus: 400, error: 'Indirizzo non valido o non consentito.' };
    }

    const response = await fetch(validated.toString(), {
      signal,
      redirect: 'manual',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'it-IT,it;q=0.9,en-US;q=0.8,en;q=0.7',
      },
    });

    if (
      response.status >= 300 &&
      response.status < 400 &&
      response.headers.get('location')
    ) {
      if (hop === MAX_REDIRECTS) {
        return { errorStatus: 502, error: 'Troppi reindirizzamenti dal sito.' };
      }
      currentUrl = new URL(
        response.headers.get('location'),
        validated
      ).toString();
      continue;
    }

    if (!response.ok) {
      return {
        errorStatus: 502,
        error: `Il sito ha risposto con errore ${response.status}. Puoi comunque incollare gli ingredienti manualmente.`,
      };
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (
      contentType &&
      !contentType.includes('text/html') &&
      !contentType.includes('application/xhtml') &&
      !contentType.includes('text/plain')
    ) {
      return {
        errorStatus: 415,
        error: 'Il link non punta a una pagina web di ricette.',
      };
    }

    const chunks = [];
    let totalBytes = 0;
    const reader = response.body?.getReader();

    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > MAX_HTML_BYTES) {
          await reader.cancel();
          break;
        }
        chunks.push(value);
      }
      const html = Buffer.concat(chunks.map((c) => Buffer.from(c))).toString(
        'utf-8'
      );
      return { html, finalUrl: validated.toString() };
    }

    const text = (await response.text()).slice(0, MAX_HTML_BYTES);
    return { html: text, finalUrl: validated.toString() };
  }

  return { errorStatus: 502, error: 'Impossibile raggiungere la pagina.' };
}

function decodeHtmlEntities(input) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&egrave;/g, 'è')
    .replace(/&eacute;/g, 'é')
    .replace(/&agrave;/g, 'à')
    .replace(/&ograve;/g, 'ò')
    .replace(/&ugrave;/g, 'ù')
    .replace(/&igrave;/g, 'ì')
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseIsoDurationMinutes(value) {
  if (typeof value !== 'string') return null;
  const match = value.match(/PT(?:(\d+)H)?(?:(\d+)M)?/i);
  if (!match) return null;
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const total = hours * 60 + minutes;
  return total > 0 ? total : null;
}

function parseServings(value) {
  if (typeof value === 'number' && value > 0) return Math.round(value);
  const raw = Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '');
  const match = raw.match(/\d+/);
  const num = match ? Number(match[0]) : 2;
  return num > 0 && num <= 30 ? num : 2;
}

function sanitizeImageUrl(candidate) {
  if (typeof candidate !== 'string') return null;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function extractImageUrl(imageField) {
  if (!imageField) return null;
  if (typeof imageField === 'string') return sanitizeImageUrl(imageField);
  if (Array.isArray(imageField)) {
    for (const item of imageField) {
      const found = extractImageUrl(item);
      if (found) return found;
    }
    return null;
  }
  if (typeof imageField === 'object') {
    if (typeof imageField.url === 'string') return sanitizeImageUrl(imageField.url);
    if (typeof imageField.contentUrl === 'string') {
      return sanitizeImageUrl(imageField.contentUrl);
    }
  }
  return null;
}

function extractInstructions(field) {
  const steps = [];
  const collect = (node) => {
    if (!node || steps.length >= 40) return;
    if (typeof node === 'string') {
      const cleaned = decodeHtmlEntities(node);
      if (cleaned) steps.push(cleaned);
      return;
    }
    if (Array.isArray(node)) {
      node.forEach(collect);
      return;
    }
    if (typeof node === 'object') {
      if (Array.isArray(node.itemListElement)) {
        node.itemListElement.forEach(collect);
        return;
      }
      if (typeof node.text === 'string') {
        const cleaned = decodeHtmlEntities(node.text);
        if (cleaned) steps.push(cleaned);
      } else if (typeof node.name === 'string') {
        const cleaned = decodeHtmlEntities(node.name);
        if (cleaned) steps.push(cleaned);
      }
    }
  };
  collect(field);
  return steps;
}

function isRecipeType(typeField) {
  if (typeof typeField === 'string') {
    return typeField.toLowerCase().includes('recipe');
  }
  if (Array.isArray(typeField)) {
    return typeField.some(
      (t) => typeof t === 'string' && t.toLowerCase().includes('recipe')
    );
  }
  return false;
}

function findRecipeNode(node) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findRecipeNode(item);
      if (found) return found;
    }
    return null;
  }
  if (isRecipeType(node['@type'])) {
    return node;
  }
  if (Array.isArray(node['@graph'])) {
    return findRecipeNode(node['@graph']);
  }
  return null;
}

export default async function handler(req, res) {
  const origin = req.headers.origin;
  const reqHost = req.headers.host;

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'Origin');

  if (!isAllowedOrigin(origin, reqHost)) {
    return res.status(403).json({ error: 'Origine non autorizzata.' });
  }

  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Metodo non consentito.' });
  }

  const clientIp = getClientIp(req);
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      error: 'Troppe richieste ravvicinate. Attendi un minuto e riprova.',
    });
  }

  const targetUrl =
    req.method === 'POST'
      ? req.body?.url
      : typeof req.query?.url === 'string'
        ? req.query.url
        : '';

  if (
    typeof targetUrl !== 'string' ||
    targetUrl.length === 0 ||
    targetUrl.length > 1000
  ) {
    return res.status(400).json({
      error: 'Inserisci un link valido che inizi con https://',
    });
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const fetched = await fetchHtmlSafely(targetUrl.trim(), controller.signal);
    clearTimeout(timeoutId);

    if (fetched.error) {
      return res.status(fetched.errorStatus || 502).json({
        error: fetched.error,
      });
    }

    const html = fetched.html;
    const scriptRegex =
      /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

    let recipeNode = null;
    let match = scriptRegex.exec(html);
    while (match !== null) {
      const rawJson = match[1]?.trim();
      if (rawJson) {
        try {
          const parsed = JSON.parse(rawJson);
          const candidate = findRecipeNode(parsed);
          if (candidate) {
            recipeNode = candidate;
            break;
          }
        } catch {
          // Ignora blocchi JSON-LD malformati
        }
      }
      match = scriptRegex.exec(html);
    }

    if (!recipeNode) {
      return res.status(422).json({
        error:
          'Nessuna scheda ricetta strutturata trovata in questa pagina. Prova un altro link o incolla gli ingredienti.',
      });
    }

    const title = decodeHtmlEntities(recipeNode.name || '').slice(0, 140);
    const description = decodeHtmlEntities(recipeNode.description || '');
    const imageUrl = extractImageUrl(recipeNode.image);
    const totalMinutes =
      parseIsoDurationMinutes(recipeNode.totalTime) ??
      ((parseIsoDurationMinutes(recipeNode.prepTime) || 0) +
        (parseIsoDurationMinutes(recipeNode.cookTime) || 0) ||
        25);
    const servings = parseServings(recipeNode.recipeYield);

    const rawIngredients = Array.isArray(recipeNode.recipeIngredient)
      ? recipeNode.recipeIngredient
      : [];
    const ingredients = rawIngredients
      .slice(0, 60)
      .map((item) => decodeHtmlEntities(String(item)).slice(0, 180))
      .filter(Boolean);

    const steps = extractInstructions(recipeNode.recipeInstructions);

    if (!title || ingredients.length === 0) {
      return res.status(422).json({
        error:
          'Dati incompleti nella pagina. Puoi comunque aggiungerla incollando gli ingredienti.',
      });
    }

    const sourceHost = new URL(fetched.finalUrl).hostname.replace(/^www\./, '');

    return res.status(200).json({
      title,
      subtitle:
        description.slice(0, 160) || `Ricetta importata da ${sourceHost}`,
      imageUrl,
      prepMinutes: totalMinutes,
      servings,
      ingredients,
      steps:
        steps.length > 0
          ? steps
          : [
              `Segui il procedimento completo sulla pagina originale (${sourceHost}).`,
            ],
      sourceUrl: fetched.finalUrl,
      sourceName: sourceHost,
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return res.status(504).json({
      error: isTimeout
        ? 'Il sito ha impiegato troppo tempo a rispondere. Riprova o incolla gli ingredienti.'
        : 'Impossibile leggere il link. Alcuni siti bloccano la lettura automatica: usa la scheda Scrivi / Incolla.',
    });
  }
}
