import { useState, useCallback, useMemo } from 'react';

interface SentimentResult {
  score: number; // -1 to 1
  label: 'positive' | 'negative' | 'neutral';
  confidence: number;
}

interface EntityResult {
  text: string;
  label: 'PERSON' | 'ORGANIZATION' | 'LOCATION' | 'DATE' | 'MONEY' | 'OTHER';
  start: number;
  end: number;
  confidence: number;
}

interface KeywordResult {
  word: string;
  score: number;
  frequency: number;
}

interface LanguageResult {
  language: string;
  confidence: number;
}

interface TextSummary {
  summary: string;
  keyPoints: string[];
  readingTime: number; // in minutes
  complexity: 'simple' | 'moderate' | 'complex';
}

interface UseNLPReturn {
  isProcessing: boolean;
  analyzeSentiment: (text: string) => SentimentResult;
  extractEntities: (text: string) => EntityResult[];
  extractKeywords: (text: string, limit?: number) => KeywordResult[];
  detectLanguage: (text: string) => LanguageResult;
  summarizeText: (text: string, maxSentences?: number) => TextSummary;
  classifyText: (text: string, categories: string[]) => { category: string; confidence: number }[];
  translateText: (text: string, targetLang: string) => Promise<string>;
  generateText: (prompt: string, maxLength?: number) => string;
  checkGrammar: (text: string) => { errors: Array<{ message: string; start: number; end: number }> };
}

export function useNLP(): UseNLPReturn {
  const [isProcessing, setIsProcessing] = useState(false);

  // Sentiment lexicon (simplified)
  const sentimentLexicon = useMemo(() => ({
    positive: [
      'good', 'great', 'excellent', 'amazing', 'wonderful', 'fantastic', 'awesome',
      'love', 'like', 'enjoy', 'happy', 'pleased', 'satisfied', 'perfect',
      'brilliant', 'outstanding', 'superb', 'magnificent', 'incredible'
    ],
    negative: [
      'bad', 'terrible', 'awful', 'horrible', 'disgusting', 'hate', 'dislike',
      'angry', 'frustrated', 'disappointed', 'sad', 'upset', 'annoyed',
      'worst', 'pathetic', 'useless', 'broken', 'failed', 'wrong'
    ]
  }), []);

  // Common entity patterns
  const entityPatterns = useMemo(() => ({
    PERSON: /\b[A-Z][a-z]+ [A-Z][a-z]+\b/g,
    ORGANIZATION: /\b[A-Z][a-z]+ (?:Inc|Corp|LLC|Ltd|Company|Corporation)\b/g,
    LOCATION: /\b(?:New York|London|Paris|Tokyo|Sydney|[A-Z][a-z]+ City)\b/g,
    DATE: /\b(?:\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2}|(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4})\b/g,
    MONEY: /\$\d+(?:,\d{3})*(?:\.\d{2})?/g,
  }), []);

  // Stop words for keyword extraction
  const stopWords = useMemo(() => new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
    'by', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
    'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must',
    'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them',
    'this', 'that', 'these', 'those', 'what', 'which', 'who', 'when', 'where', 'why', 'how'
  ]), []);

  const tokenize = useCallback((text: string): string[] => {
    return text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 0);
  }, []);

  const analyzeSentiment = useCallback((text: string): SentimentResult => {
    const tokens = tokenize(text);
    let positiveScore = 0;
    let negativeScore = 0;

    tokens.forEach(token => {
      if (sentimentLexicon.positive.indexOf(token) !== -1) {
        positiveScore++;
      } else if (sentimentLexicon.negative.indexOf(token) !== -1) {
        negativeScore++;
      }
    });

    const totalSentimentWords = positiveScore + negativeScore;
    const score = totalSentimentWords > 0 
      ? (positiveScore - negativeScore) / totalSentimentWords 
      : 0;

    let label: 'positive' | 'negative' | 'neutral';
    if (score > 0.1) label = 'positive';
    else if (score < -0.1) label = 'negative';
    else label = 'neutral';

    const confidence = Math.min(Math.abs(score) * 2, 1);

    return { score, label, confidence };
  }, [tokenize, sentimentLexicon]);

  const extractEntities = useCallback((text: string): EntityResult[] => {
    const entities: EntityResult[] = [];

    for (const label in entityPatterns) {
      if (entityPatterns.hasOwnProperty(label)) {
        const pattern = (entityPatterns as any)[label];
        let match;
        while ((match = pattern.exec(text)) !== null) {
          entities.push({
            text: match[0],
            label: label as any,
            start: match.index,
            end: match.index + match[0].length,
            confidence: 0.8,
          });
        }
      }
    }

    return entities;
  }, [entityPatterns]);

  const extractKeywords = useCallback((text: string, limit: number = 10): KeywordResult[] => {
    const tokens = tokenize(text);
    const wordFreq = new Map<string, number>();

    // Count word frequencies
    tokens.forEach(token => {
      if (!stopWords.has(token) && token.length > 2) {
        wordFreq.set(token, (wordFreq.get(token) || 0) + 1);
      }
    });

    // Calculate TF-IDF-like scores
    const totalWords = tokens.length;
    const keywords: KeywordResult[] = [];

    wordFreq.forEach((frequency, word) => {
      const tf = frequency / totalWords;
      const score = tf * Math.log(totalWords / frequency); // Simplified TF-IDF
      
      keywords.push({
        word,
        score,
        frequency,
      });
    });

    return keywords
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }, [tokenize, stopWords]);

  const detectLanguage = useCallback((text: string): LanguageResult => {
    // Simplified language detection based on character patterns
    const patterns = {
      english: /^[a-zA-Z\s.,!?'"()-]+$/,
      spanish: /[ñáéíóúü]/i,
      french: /[àâäéèêëïîôöùûüÿç]/i,
      german: /[äöüß]/i,
      italian: /[àèéìíîòóù]/i,
    };

    let bestMatch = 'english';
    let confidence = 0.5;

    for (const lang in patterns) {
      if (patterns.hasOwnProperty(lang)) {
        const pattern = (patterns as any)[lang];
        if (pattern.test(text)) {
          const matches = text.match(pattern);
          if (matches && matches.length > confidence * text.length) {
            bestMatch = lang;
            confidence = Math.min(matches.length / text.length, 1);
          }
        }
      }
    }

    return { language: bestMatch, confidence };
  }, []);

  const summarizeText = useCallback((text: string, maxSentences: number = 3): TextSummary => {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    
    if (sentences.length <= maxSentences) {
      return {
        summary: text,
        keyPoints: sentences,
        readingTime: Math.ceil(text.split(' ').length / 200), // 200 WPM
        complexity: text.split(' ').some(word => word.length > 10) ? 'complex' : 'simple',
      };
    }

    // Score sentences based on keyword frequency
    const keywords = extractKeywords(text, 20);
    const keywordSet = new Set(keywords.map(k => k.word));

    const sentenceScores = sentences.map(sentence => {
      const tokens = tokenize(sentence);
      const score = tokens.reduce((acc, token) => {
        return acc + (keywordSet.has(token) ? 1 : 0);
      }, 0);
      return { sentence: sentence.trim(), score };
    });

    const topSentences = sentenceScores
      .sort((a, b) => b.score - a.score)
      .slice(0, maxSentences)
      .map(s => s.sentence);

    const avgWordLength = text.split(' ').reduce((acc, word) => acc + word.length, 0) / text.split(' ').length;
    const complexity = avgWordLength > 6 ? 'complex' : avgWordLength > 4 ? 'moderate' : 'simple';

    return {
      summary: topSentences.join('. ') + '.',
      keyPoints: topSentences,
      readingTime: Math.ceil(text.split(' ').length / 200),
      complexity,
    };
  }, [tokenize, extractKeywords]);

  const classifyText = useCallback((text: string, categories: string[]) => {
    const tokens = tokenize(text);
    
    return categories.map(category => {
      const categoryTokens = tokenize(category);
      let matches = 0;
      
      tokens.forEach(token => {
        if (categoryTokens.indexOf(token) !== -1) {
          matches++;
        }
      });

      const confidence = matches / Math.max(tokens.length, categoryTokens.length);
      
      return { category, confidence };
    }).sort((a, b) => b.confidence - a.confidence);
  }, [tokenize]);

  const translateText = useCallback(async (text: string, targetLang: string): Promise<string> => {
    // Simplified translation - in production, use Google Translate API or similar
    const translations: Record<string, Record<string, string>> = {
      'es': {
        'hello': 'hola',
        'goodbye': 'adiós',
        'thank you': 'gracias',
        'yes': 'sí',
        'no': 'no',
      },
      'fr': {
        'hello': 'bonjour',
        'goodbye': 'au revoir',
        'thank you': 'merci',
        'yes': 'oui',
        'no': 'non',
      }
    };

    const targetTranslations = translations[targetLang] || {};
    let translated = text.toLowerCase();

    for (const english in targetTranslations) {
      if (targetTranslations.hasOwnProperty(english)) {
        const foreign = targetTranslations[english];
        translated = translated.replace(new RegExp(english, 'gi'), foreign);
      }
    }

    return translated;
  }, []);

  const generateText = useCallback((prompt: string, maxLength: number = 100): string => {
    // Simplified text generation using Markov chains
    const tokens = tokenize(prompt);
    const generated = [...tokens];

    // Simple bigram model
    const bigrams = new Map<string, string[]>();
    
    for (let i = 0; i < tokens.length - 1; i++) {
      const current = tokens[i];
      const next = tokens[i + 1];
      
      if (!bigrams.has(current)) {
        bigrams.set(current, []);
      }
      bigrams.get(current)!.push(next);
    }

    let currentWord = tokens[tokens.length - 1];
    
    while (generated.length < maxLength && bigrams.has(currentWord)) {
      const nextWords = bigrams.get(currentWord)!;
      const nextWord = nextWords[Math.floor(Math.random() * nextWords.length)];
      generated.push(nextWord);
      currentWord = nextWord;
    }

    return generated.join(' ');
  }, [tokenize]);

  const checkGrammar = useCallback((text: string) => {
    const errors: Array<{ message: string; start: number; end: number }> = [];
    
    // Simple grammar checks
    const sentences = text.split(/[.!?]+/);
    
    sentences.forEach((sentence, index) => {
      const trimmed = sentence.trim();
      if (trimmed.length === 0) return;

      // Check for capitalization
      if (trimmed[0] !== trimmed[0].toUpperCase()) {
        errors.push({
          message: 'Sentence should start with a capital letter',
          start: index * 50, // Approximate
          end: index * 50 + 1,
        });
      }

      // Check for double spaces
      if (trimmed.includes('  ')) {
        errors.push({
          message: 'Remove extra spaces',
          start: index * 50,
          end: index * 50 + trimmed.length,
        });
      }
    });

    return { errors };
  }, []);

  return {
    isProcessing,
    analyzeSentiment,
    extractEntities,
    extractKeywords,
    detectLanguage,
    summarizeText,
    classifyText,
    translateText,
    generateText,
    checkGrammar,
  };
}