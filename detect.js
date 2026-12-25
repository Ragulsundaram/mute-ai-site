// Copied unchanged from the extension (linkedin-filter.js), so the demo makes the same calls.
// False positive handling for common Hindi words
const HINDI_FALSE_POSITIVES = new Set([
  'kaise', 'bhai', 'aisa', 'kaisa', 'baigan', 'main',
  'nahi', 'jaise', 'waisa', 'saiyaan', 'ghai', 'chai'
]);

// AI pattern list
const AI_PATTERNS = [
    /\bartificial intelligence\b/i,
    /\bmachine learning\b/i,
    /\bdeep learning\b/i,
    /\bneural networks?\b/i,
    /\bnatural language processing\b/i,
    /\bcomputer vision\b/i,
    /\breinforcement learning\b/i,
    /\bgenerative AI\b/i,
    /\bpredictive analytics\b/i,
    /\bdata science\b/i,
    /\bautonomous agents?\b/i,
    /\btransformer models?\b/i,
    /\bdiffusion models?\b/i,
    /\bvector database\b/i,
    /\bRAG\b/i,
    /\bGPT-?[345](\.5)?\b/i,
    /\bChatGPT\b/i,
    /\bOpenAI\b/i,
    /\bAnthropic\b/i,
    /\bDeepMind\b/i,
    /\bClaude\b/i,
    /\bBard\b/i,
    /\bGemini\b/i,
    /\bSora\b/i,
    /\bMidjourney\b/i,
    /\bDALL[\\-\\s]?E\b/i,
    /\bStable Diffusion\b/i,
    /\bLlama[\s-]?2\b/i,
    /\bPaLM\b/i,
    /\bMeta\s+AI\b/i,
    /\bPerplexity\b/i,
    /\bCopilot\b/i,
    /\bAuto-?GPT\b/i,
    /\bBabyAGI\b/i,
    /\bAgentGPT\b/i,
    /\bLangChain\b/i,
    /\bHugging\s?Face\b/i,
    /\bTensorFlow\b/i,
    /\bPyTorch\b/i,
    /\bKeras\b/i,
    /\bscikit-learn\b/i,
    /\bAzure AI\b/i,
    /\bAWS AI\b/i,
    /\bIBM Watson\b/i,
    /\bchatbot(s)?\b/i,
    /\bvoice assistant(s)?\b/i,
    /\bimage recognition\b/i,
    /\brecommendation engine(s)?\b/i,
    /\bsemantic search\b/i,
    /\bknowledge graph(s)?\b/i,
    /\bprompt engineering\b/i,
    /\bAI ethics\b/i,
    /\bAI safety\b/i,
    /\bAI bias\b/i,
    /\bSingularity\b/i,
    /\bAGI\b/i,
    /\bfoundation models\b/i,
    /\bAI (?:in|for) (business|marketing|development|innovation|research|healthcare|finance|education|etc)\b/i,
    /\bAI[-\s]?(powered|driven|enabled|based|revolution|systems?)\b/i,
    /\b(powered|driven|enabled|based|revolution|systems?)[\s-]?AI\b/i,
    /\bAI\s+(app|tool|model|system|solution)\b/i,
    /\bAI\s+revolution\b/i,
    /\b(revolutionizing|revolutionized by)\s+AI\b/i,
    /\bdisruptive AI\b/i,
    /\bAI\s+game[-\s]?changer\b/i,
    /\btransformative AI\b/i,
    /\bharnessing AI\b/i,
    /\bthe future of AI\b/i,
    /\bAI is taking over\b/i,
    /\b(age of|era of) AI\b/i,
    /\bsuperintelligence\b/i,
    /\b(just built|just launched|created|built with|launched my) an? AI (app|tool|model|system|solution)\b/i,
    /\bexcited to (share|announce) my new AI (app|tool|model|system|solution)\b/i,
    /\bmy take on (the|how|why|what|impact|benefits|challenges) .*AI\b/i,
    /\bthe power of AI (to|in|for) (business|marketing|development|innovation|research|healthcare|finance|education|etc)\b/i,
    // Extra patterns to catch AI-native and other variants
    /\bAI[-\s]?native\b/i,
    /\bDeepScribe\b/i
];

// Simple and standalone AI pattern for checking standard mentions
const STANDALONE_AI_PATTERN = /\b(AI|A\.I\.)\b/i;

/**
 * Check if text contains AI-related content
 */
function containsAIContent(text) {
  if (!text) return false;
  
  const lowerText = text.toLowerCase();
  
  // First check against our comprehensive patterns list
  for (const pattern of AI_PATTERNS) {
    if (pattern.test(text)) {
      return true;
    }
  }
  
  // Then check for standalone AI mentions
  const aiMatches = text.match(STANDALONE_AI_PATTERN);
  if (aiMatches) {
    // Check if this is a false positive from Hindi words
    const hasHindiWords = Array.from(HINDI_FALSE_POSITIVES).some(word => 
      lowerText.includes(word)
    );
    
    if (hasHindiWords) {
      // Only consider it a match if there are multiple AI mentions
      // or explicit AI context that outweighs the false positives
      return aiMatches.length >= 3 || 
             lowerText.includes('artificial intelligence') ||
             /\b(using|with|by|powered|driven)\s+ai\b/i.test(lowerText);
    }
    
    return true;
  }
  
  return false;
}
