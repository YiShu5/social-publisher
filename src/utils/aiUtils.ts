import { AISettings } from '../types/content';

/** 向 OpenAI 兼容 API 发起单次请求 */
async function callChatAPI(settings: AISettings, systemPrompt: string, userPrompt: string, maxTokens: number): Promise<string> {
  const url = `${settings.apiBaseUrl.replace(/\/+$/, '')}/chat/completions`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey}`,
    },
    body: JSON.stringify({
      model: settings.modelName || 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.8,
      max_tokens: maxTokens,
    }),
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API 请求失败 (${response.status}): ${errorText}`);
  }
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('API 未返回有效内容');
  return content;
}

const XHS_SYSTEM_PROMPT = '你是一个小红书风格的文案写手，擅长写吸引人的短笔记，语言活泼、有感染力，适当使用 emoji，内容简洁有力。请直接输出文案内容，不要加标题行或其他格式说明。';
const WECHAT_SYSTEM_PROMPT = '你是一个公众号文章写手，擅长写深度长文，逻辑清晰，文风专业但有温度。请直接输出文章内容，不要加标题行或其他格式说明。';

/**
 * 调用 OpenAI 兼容 API 生成单平台内容
 */
export async function generateContent(
  settings: AISettings,
  prompt: string,
  contentType: 'note' | 'article',
): Promise<string> {
  if (!settings.apiKey) throw new Error('请先在设置中配置 API Key');
  if (!settings.apiBaseUrl) throw new Error('请先在设置中配置 API Base URL');
  const systemPrompt = contentType === 'note' ? XHS_SYSTEM_PROMPT : WECHAT_SYSTEM_PROMPT;
  return callChatAPI(settings, systemPrompt, prompt, contentType === 'note' ? 1000 : 3000);
}

/**
 * 生成适合归藏卡片的结构化内容
 * 输出格式：第一行标题，后续行为"要点：说明"
 */
export async function generateGuizangCard(
  settings: AISettings,
  prompt: string,
  layoutHint: 'checklist' | 'pipeline' | 'quote' | 'chart' | 'cover',
): Promise<string> {
  if (!settings.apiKey) throw new Error('请先在设置中配置 API Key');
  if (!settings.apiBaseUrl) throw new Error('请先在设置中配置 API Base URL');

  const hintMap: Record<typeof layoutHint, string> = {
    checklist: '清单型：输出标题 + 5-7条核心要点，每条格式"要点名称：一句话说明"',
    pipeline:  '流程型：输出标题 + 4-6个步骤，每条格式"步骤名称：操作说明"，体现先后顺序',
    quote:     '引言型：输出标题 + 一段50字以内的精辟引言，语言有力量感',
    chart:     '数据型：输出标题 + 4-6条数据，每条格式"指标名称：数值或百分比"',
    cover:     '封面型：输出标题 + 2-3句引言文案，语言克制有深度',
  };

  const systemPrompt = `你是归藏卡片内容策划师，擅长将话题提炼为适合视觉卡片的结构化文案。
要求：${hintMap[layoutHint]}
格式规范：第一行只输出标题（无标点），后续每行一个要点，用中文冒号"："分隔名称和内容。
直接输出内容，不要加序号、不要加任何格式说明。`;

  return callChatAPI(settings, systemPrompt, prompt, 600);
}

/**
 * 根据内容生成小红书话题标签
 */
export async function generateTagSuggestions(
  settings: AISettings,
  title: string,
  body: string,
): Promise<string[]> {
  if (!settings.apiKey) throw new Error('请先在设置中配置 API Key');
  if (!settings.apiBaseUrl) throw new Error('请先在设置中配置 API Base URL');
  const context = [title, body.replace(/<[^>]+>/g, '').slice(0, 300)].filter(Boolean).join('\n');
  const result = await callChatAPI(
    settings,
    '你是小红书话题标签专家。根据提供的内容，生成15个最相关、有搜索量的话题标签。每行输出一个标签，不带#号，不要任何说明。优先选择热门话题，也包含2-3个精准长尾词。',
    context,
    300,
  );
  return result
    .trim()
    .split('\n')
    .map((t) => t.replace(/^[#\s]+/, '').trim())
    .filter((t) => t.length > 0 && t.length <= 30)
    .slice(0, 15);
}

/**
 * 根据话题生成一个吸引人的标题
 */
export async function generateTitle(
  settings: AISettings,
  topic: string,
): Promise<string> {
  if (!settings.apiKey) throw new Error('请先在设置中配置 API Key');
  if (!settings.apiBaseUrl) throw new Error('请先在设置中配置 API Base URL');
  const result = await callChatAPI(
    settings,
    '你是一个社交媒体标题专家，擅长写吸引点击的标题。根据提供的话题，生成一个最佳标题，要求简洁有力、吸引眼球。只输出标题本身，不要编号、引号或任何多余内容。',
    topic,
    80,
  );
  return result.trim().split('\n')[0].trim();
}

/**
 * 并行生成小红书和公众号两份内容
 */
export async function generateBothPlatforms(
  settings: AISettings,
  prompt: string,
): Promise<{ xhsContent: string; wechatContent: string }> {
  if (!settings.apiKey) throw new Error('请先在设置中配置 API Key');
  if (!settings.apiBaseUrl) throw new Error('请先在设置中配置 API Base URL');
  const [xhsContent, wechatContent] = await Promise.all([
    callChatAPI(settings, XHS_SYSTEM_PROMPT, prompt, 1000),
    callChatAPI(settings, WECHAT_SYSTEM_PROMPT, prompt, 3000),
  ]);
  return { xhsContent, wechatContent };
}
