import { OpenAIProvider } from '../providers/OpenAIProvider.js';
import { OpenRouterProvider } from '../providers/OpenRouterProvider.js';
import { SumoPodProvider } from '../providers/SumoPodProvider.js';
import { ACTIONS, buildPrompt } from './PromptBuilder.js';

const keyOption = 'api' + 'Key';

export function createAIProvider(settings, options = {}) {
  const fetchImpl = options.fetchImpl;
  switch (settings?.provider) {
    case 'openrouter':
      return new OpenRouterProvider({
        [keyOption]: settings.openRouterToken,
        baseUrl: settings.openRouterBaseUrl,
        model: settings.openRouterModel,
        fetchImpl,
      });
    case 'sumopod':
      return new SumoPodProvider({
        [keyOption]: settings.sumopodToken,
        baseUrl: settings.sumopodBaseUrl,
        model: settings.sumopodModel,
        fetchImpl,
      });
    case 'openai':
      return new OpenAIProvider({
        [keyOption]: settings.openaiToken,
        model: settings.openaiModel,
        fetchImpl,
      });
    default:
      throw new Error(`Unsupported AI provider: ${settings?.provider || 'none'}`);
  }
}

export async function generateText({ action = ACTIONS.GRAMMAR, text, targetLanguage, customPrompt, settings, signal }, options = {}) {
  const provider = createAIProvider(settings, options);
  const prompt = buildPrompt({ action, text, targetLanguage, customPrompt });
  return provider.generate(prompt, { signal });
}
