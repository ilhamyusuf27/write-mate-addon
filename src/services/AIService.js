import { OpenAIProvider } from '../providers/OpenAIProvider.js';
import { OpenRouterProvider } from '../providers/OpenRouterProvider.js';
import { SumoPodProvider } from '../providers/SumoPodProvider.js';
import { AnthropicProvider } from '../providers/AnthropicProvider.js';
import { OpenAICompatibleProvider } from '../providers/OpenAICompatibleProvider.js';
import { getCustomPreset } from '../providers/presets.js';
import { ACTIONS, buildPrompt, normalizeAction } from './PromptBuilder.js';
import { aiPunctuationRules, removeAiPunctuation } from './AiPunctuation.js';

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
    case 'anthropic':
      return new AnthropicProvider({
        [keyOption]: settings.anthropicToken,
        model: settings.anthropicModel,
        fetchImpl,
      });
    case 'custom': {
      const preset = getCustomPreset(settings.customPreset);
      return new OpenAICompatibleProvider({
        [keyOption]: settings.customToken,
        baseUrl: settings.customBaseUrl,
        model: settings.customModel,
        name: preset.id === 'other' ? 'your custom provider' : preset.label,
        keyRequired: preset.keyRequired,
        fetchImpl,
      });
    }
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
  const output = await provider.generate(prompt, { signal });
  return removeAiPunctuation(output, aiPunctuationRules({ action: normalizeAction(action), text, targetLanguage, customPrompt }));
}
