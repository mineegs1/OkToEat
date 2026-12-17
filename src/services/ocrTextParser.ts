export interface OcrParseResult {
    extractedText: string;
    fullCleanedText: string;
    wasTrimmed: boolean;
  }
  
  const INGREDIENTS_START_REGEX =
    /\b(ingredienti|ingredients|ingrediente|ingredient|lista\s+ingredienti|ingredients\s+list)\b\s*[:;\-–.]?\s*/i;
  
  const SECTION_END_PATTERNS: RegExp[] = [
    /\b(valori\s+nutrizionali|dichiarazione\s+nutrizionale|informazioni\s+nutrizionali|tabella\s+nutrizionale|valori\s+medi)\b/i,
    /\b(nutrition\s+facts|nutritional\s+information|nutrition\s+declaration|typical\s+values)\b/i,
    /\b(per\s+100\s*(g|ml)|valore\s+energetico|energia\s*\d|energy\s*\d)\b/i,
    /\b(modalita\s+di\s+conservazione|conservare\s+in\s+luogo|conservare\s+a|conservazione\s*:)\b/i,
    /\b(store\s+in\s+a\s+cool|keep\s+refrigerated|storage\s*:|da\s+consumarsi\s+(preferibilmente|entro)|best\s+before|use\s+by)\b/i,
    /\b(prodotto\s+e\s+confezionato|prodotto\s+da|confezionato\s+da|distribuito\s+da|importato\s+da|commercializzato\s+da)\b/i,
    /\b(produced\s+by|manufactured\s+by|packed\s+by|distributed\s+by)\b/i,
    /\b(raccolta\s+differenziata|verifica\s+le\s+disposizioni|peso\s+netto|net\s+weight|servizio\s+consumatori|numero\s+verde)\b/i,
    /(https?:\/\/|www\.)/i,
  ];
  
  const ALLERGEN_WARNING_RESCUE_REGEX =
    /\b(puo\s+contenere|possibili\s+tracce|tracce\s+di|contiene\s+[a-z]|allergeni|stabilimento\s+che|may\s+contain|possible\s+traces|traces\s+of|contains\s+[a-z]|allergens|facility\s+that)\b/i;
  
  /**
   * Converte accenti e maiuscole mantenendo ESATTAMENTE la stessa lunghezza stringa,
   * così gli indici trovati con regex corrispondono 1:1 al testo originale.
   */
  function foldSameLength(input: string): string {
    let out = '';
    for (let i = 0; i < input.length; i += 1) {
      const ch = input[i];
      const folded = ch
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      out += folded.length === 1 ? folded : ch.toLowerCase();
    }
    return out;
  }
  
  function normalizeMultiline(rawText: string): string {
    return rawText
      .replace(/\r\n/g, '\n')
      .replace(/-\s*\n\s*/g, '')
      .split('\n')
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter((line) => line.length > 0)
      .join('\n');
  }
  
  export function cleanRawOcrText(rawText: string): string {
    return normalizeMultiline(rawText)
      .replace(/\n+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }
  
  function findEarliestEndIndex(foldedSlice: string): number {
    let earliest = -1;
    for (const pattern of SECTION_END_PATTERNS) {
      const match = pattern.exec(foldedSlice);
      if (match && match.index > 0) {
        if (earliest === -1 || match.index < earliest) {
          earliest = match.index;
        }
      }
    }
    return earliest;
  }
  
  function rescueAllergenStatements(
    remainderOriginal: string,
    alreadyIncludedFolded: string
  ): string[] {
    if (!remainderOriginal.trim()) return [];
  
    const segments = remainderOriginal
      .split(/\n|(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 6);
  
    const rescued: string[] = [];
  
    for (const segment of segments) {
      const foldedSeg = foldSameLength(segment);
  
      // Ignora righe della tabella nutrizionale
      if (
        /\b(kcal|kj|grassi|carboidrati|zuccheri\s+\d|proteine\s+\d|sale\s+\d|per\s+100)\b/i.test(
          foldedSeg
        )
      ) {
        continue;
      }
  
      if (ALLERGEN_WARNING_RESCUE_REGEX.test(foldedSeg)) {
        if (!alreadyIncludedFolded.includes(foldedSeg)) {
          rescued.push(segment);
        }
      }
    }
  
    return rescued;
  }
  
  /**
   * Isola la lista ingredienti dal testo completo di un'etichetta fotografata,
   * rimuovendo slogan iniziali, tabelle nutrizionali, indirizzi e indicazioni di smaltimento,
   * preservando però sempre gli avvisi di allergeni e possibili tracce.
   */
  export function extractIngredientsSection(rawText: string): OcrParseResult {
    const multiline = normalizeMultiline(rawText);
    const fullCleanedText = multiline
      .replace(/\n+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  
    if (fullCleanedText.length < 3) {
      return {
        extractedText: fullCleanedText,
        fullCleanedText,
        wasTrimmed: false,
      };
    }
  
    const foldedAll = foldSameLength(multiline);
    const startMatch = INGREDIENTS_START_REGEX.exec(foldedAll);
  
    const startIndex = startMatch
      ? startMatch.index + startMatch[0].length
      : 0;
  
    const afterStartOriginal = multiline.slice(startIndex);
    const afterStartFolded = foldedAll.slice(startIndex);
  
    const endOffset = findEarliestEndIndex(afterStartFolded);
  
    const mainPartOriginal =
      endOffset !== -1
        ? afterStartOriginal.slice(0, endOffset)
        : afterStartOriginal;
  
    const remainderOriginal =
      endOffset !== -1 ? afterStartOriginal.slice(endOffset) : '';
  
    const mainCleaned = mainPartOriginal
      .replace(/\n+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .replace(/^[:;\-–.\s]+/, '')
      .trim();
  
    const rescuedWarnings = rescueAllergenStatements(
      remainderOriginal,
      foldSameLength(mainCleaned)
    );
  
    let combined = mainCleaned;
    if (rescuedWarnings.length > 0) {
      const suffix = rescuedWarnings.join(' ');
      combined = combined
        ? `${combined.replace(/[.\s]+$/, '')}. ${suffix}`
        : suffix;
    }
  
    if (combined.length < 5) {
      return {
        extractedText: fullCleanedText,
        fullCleanedText,
        wasTrimmed: false,
      };
    }
  
    const wasTrimmed = combined.length < fullCleanedText.length - 5;
  
    return {
      extractedText: combined,
      fullCleanedText,
      wasTrimmed,
    };
  }
  