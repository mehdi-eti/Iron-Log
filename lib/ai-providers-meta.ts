import type { AiProviderType } from '@/types/ironlog';

export interface AiProviderMeta {
  id: AiProviderType;
  name: string;
  shortName: string;
  defaultModel: string;
  presetModels: string[];
  keyPlaceholder: string;
  keyHint: string;
  requiresBaseUrl: boolean;
  defaultBaseUrl: string;
  accentBadgeClass: string;
}

export const AI_PROVIDER_LIST: AiProviderMeta[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    shortName: 'Gemini',
    defaultModel: 'gemini-4-hydrogen',
    presetModels: ['gemini-4-hydrogen', 'gemini-2.5-flash', 'gemini-2.5-pro'],
    keyPlaceholder: 'AIzaSy...',
    keyHint: 'کلید API مربوط به Gemini',
    requiresBaseUrl: false,
    defaultBaseUrl: '',
    accentBadgeClass: 'bg-sky-500/15 text-sky-500 border-sky-500/30',
  },
  {
    id: 'openai',
    name: 'OpenAI (ChatGPT)',
    shortName: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    presetModels: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1', 'o4-mini'],
    keyPlaceholder: 'sk-proj-...',
    keyHint: 'کلید API از platform.openai.com',
    requiresBaseUrl: false,
    defaultBaseUrl: 'https://api.openai.com/v1',
    accentBadgeClass: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
  },
  {
    id: 'claude',
    name: 'Anthropic Claude',
    shortName: 'Claude',
    defaultModel: 'claude-sonnet-4-20250514',
    presetModels: [
      'claude-sonnet-4-20250514',
      'claude-3-7-sonnet-latest',
      'claude-3-5-haiku-latest',
    ],
    keyPlaceholder: 'sk-ant-api03-...',
    keyHint: 'کلید API از console.anthropic.com',
    requiresBaseUrl: false,
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    accentBadgeClass: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    shortName: 'OpenRouter',
    defaultModel: 'openai/gpt-4o-mini',
    presetModels: [
      'openai/gpt-4o-mini',
      'anthropic/claude-3.7-sonnet',
      'google/gemini-2.5-flash',
      'deepseek/deepseek-chat',
    ],
    keyPlaceholder: 'sk-or-v1-...',
    keyHint: 'دسترسی به صدها مدل از openrouter.ai',
    requiresBaseUrl: false,
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    accentBadgeClass: 'bg-violet-500/15 text-violet-500 border-violet-500/30',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    shortName: 'DeepSeek',
    defaultModel: 'deepseek-chat',
    presetModels: ['deepseek-chat', 'deepseek-reasoner'],
    keyPlaceholder: 'sk-...',
    keyHint: 'کلید API از platform.deepseek.com',
    requiresBaseUrl: false,
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    accentBadgeClass: 'bg-indigo-500/15 text-indigo-500 border-indigo-500/30',
  },
  {
    id: 'groq',
    name: 'Groq',
    shortName: 'Groq',
    defaultModel: 'llama-3.3-70b-versatile',
    presetModels: ['llama-3.3-70b-versatile', 'qwen-qwq-32b', 'mixtral-8x7b-32768'],
    keyPlaceholder: 'gsk_...',
    keyHint: 'کلید سرعت‌بالا از console.groq.com',
    requiresBaseUrl: false,
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    accentBadgeClass: 'bg-orange-500/15 text-orange-500 border-orange-500/30',
  },
  {
    id: 'custom_openai',
    name: 'سرویس سفارشی (OpenAI Compatible)',
    shortName: 'Custom API',
    defaultModel: 'gpt-4o-mini',
    presetModels: ['gpt-4o-mini', 'gpt-4o'],
    keyPlaceholder: 'sk-...',
    keyHint: 'هر سرویس سازگار با فرمت Chat Completions و آدرس HTTPS',
    requiresBaseUrl: true,
    defaultBaseUrl: '',
    accentBadgeClass: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
  },
];

export const AI_PROVIDER_META_MAP: Record<AiProviderType, AiProviderMeta> =
  AI_PROVIDER_LIST.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<AiProviderType, AiProviderMeta>
  );

export function isValidAiProviderType(value: unknown): value is AiProviderType {
  return typeof value === 'string' && value in AI_PROVIDER_META_MAP;
}
