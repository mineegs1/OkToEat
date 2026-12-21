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
  
  function extractImageUrl(imageField) {
    if (!imageField) return null;
    if (typeof imageField === 'string') return imageField;
    if (Array.isArray(imageField)) {
      for (const item of imageField) {
        const found = extractImageUrl(item);
        if (found) return found;
      }
      return null;
    }
    if (typeof imageField === 'object') {
      if (typeof imageField.url === 'string') return imageField.url;
      if (typeof imageField.contentUrl === 'string') return imageField.contentUrl;
    }
    return null;
  }
  
  function extractInstructions(field) {
    const steps = [];
    const collect = (node) => {
      if (!node) return;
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
      return typeField.some((t) => typeof t === 'string' && t.toLowerCase().includes('recipe'));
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
  
  function isSafePublicUrl(rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host.startsWith('192.168.') ||
        host.startsWith('10.') ||
        host.endsWith('.local')
      ) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }
  
  export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }
  
    const targetUrl =
      req.method === 'POST'
        ? req.body?.url
        : typeof req.query?.url === 'string'
          ? req.query.url
          : '';
  
    if (!targetUrl || !isSafePublicUrl(targetUrl)) {
      return res.status(400).json({
        error: 'Inserisci un link valido che inizi con https://',
      });
    }
  
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 9000);
  
      const response = await fetch(targetUrl, {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'it-IT,it;q=0.9,en-US;q=0.8,en;q=0.7',
        },
      });
      clearTimeout(timeoutId);
  
      if (!response.ok) {
        return res.status(502).json({
          error: `Il sito ha risposto con errore ${response.status}. Puoi comunque incollare gli ingredienti manualmente.`,
        });
      }
  
      const html = await response.text();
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
  
      const title = decodeHtmlEntities(recipeNode.name || '');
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
        .map((item) => decodeHtmlEntities(String(item)))
        .filter(Boolean);
  
      const steps = extractInstructions(recipeNode.recipeInstructions);
  
      if (!title || ingredients.length === 0) {
        return res.status(422).json({
          error:
            'Dati incompleti nella pagina. Puoi comunque aggiungerla incollando gli ingredienti.',
        });
      }
  
      const sourceHost = new URL(targetUrl).hostname.replace(/^www\./, '');
  
      return res.status(200).json({
        title,
        subtitle:
          description.slice(0, 160) ||
          `Ricetta importata da ${sourceHost}`,
        imageUrl,
        prepMinutes: totalMinutes,
        servings,
        ingredients,
        steps:
          steps.length > 0
            ? steps
            : [`Segui il procedimento completo sulla pagina originale (${sourceHost}).`],
        sourceUrl: targetUrl,
        sourceName: sourceHost,
      });
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      return res.status(504).json({
        error: isTimeout
          ? 'Il sito ha impiegato troppo tempo a rispondere. Riprova o incolla gli ingredienti.'
          : 'Impossibile leggere il link. Alcuni siti bloccano la lettura automatica: usa la scheda Incolla testo.',
      });
    }
  }
  