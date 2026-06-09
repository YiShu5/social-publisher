/**
 * Tests for AI utility functions
 * Verifies API call logic, error handling, and input validation
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateContent } from '../utils/aiUtils';
import { AISettings } from '../types/content';

const defaultSettings: AISettings = {
  apiKey: 'sk-test-key',
  apiBaseUrl: 'https://api.openai.com/v1',
  modelName: 'gpt-3.5-turbo',
};

describe('aiUtils - generateContent', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('should throw error when API Key is missing', async () => {
    const settings = { ...defaultSettings, apiKey: '' };
    await expect(generateContent(settings, 'test topic', 'note')).rejects.toThrow(
      '请先在设置中配置 API Key',
    );
  });

  it('should throw error when API Base URL is missing', async () => {
    const settings = { ...defaultSettings, apiBaseUrl: '' };
    await expect(generateContent(settings, 'test topic', 'note')).rejects.toThrow(
      '请先在设置中配置 API Base URL',
    );
  });

  it('should call the correct API endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: 'Generated content' } }],
        }),
    });
    vi.stubGlobal('fetch', fetchSpy);

    await generateContent(defaultSettings, 'test topic', 'note');

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.openai.com/v1/chat/completions',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('should strip trailing slashes from base URL', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: 'Generated content' } }],
        }),
    });
    vi.stubGlobal('fetch', fetchSpy);

    const settings = { ...defaultSettings, apiBaseUrl: 'https://api.openai.com/v1/' };
    await generateContent(settings, 'test topic', 'note');

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.openai.com/v1/chat/completions',
      expect.anything(),
    );
  });

  it('should include Authorization header with Bearer token', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: 'Generated content' } }],
        }),
    });
    vi.stubGlobal('fetch', fetchSpy);

    await generateContent(defaultSettings, 'test topic', 'note');

    const callArgs = fetchSpy.mock.calls[0][1];
    expect(callArgs.headers.Authorization).toBe('Bearer sk-test-key');
  });

  it('should use note system prompt for note content type', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: 'Generated content' } }],
        }),
    });
    vi.stubGlobal('fetch', fetchSpy);

    await generateContent(defaultSettings, 'test', 'note');

    const body = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(body.messages[0].role).toBe('system');
    expect(body.messages[0].content).toContain('小红书');
  });

  it('should use article system prompt for article content type', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: 'Generated content' } }],
        }),
    });
    vi.stubGlobal('fetch', fetchSpy);

    await generateContent(defaultSettings, 'test', 'article');

    const body = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(body.messages[0].content).toContain('公众号');
  });

  it('should set max_tokens to 1000 for notes and 3000 for articles', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: 'Generated content' } }],
        }),
    });
    vi.stubGlobal('fetch', fetchSpy);

    await generateContent(defaultSettings, 'test', 'note');
    let body = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(body.max_tokens).toBe(1000);

    await generateContent(defaultSettings, 'test', 'article');
    body = JSON.parse(fetchSpy.mock.calls[1][1].body);
    expect(body.max_tokens).toBe(3000);
  });

  it('should throw error when API returns non-ok response', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      text: () => Promise.resolve('Rate limited'),
    });
    vi.stubGlobal('fetch', fetchSpy);

    await expect(generateContent(defaultSettings, 'test', 'note')).rejects.toThrow(
      'API 请求失败 (429): Rate limited',
    );
  });

  it('should throw error when API returns empty content', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ choices: [{ message: { content: null } }] }),
    });
    vi.stubGlobal('fetch', fetchSpy);

    await expect(generateContent(defaultSettings, 'test', 'note')).rejects.toThrow(
      'API 未返回有效内容',
    );
  });

  it('should throw error when API returns no choices', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ choices: [] }),
    });
    vi.stubGlobal('fetch', fetchSpy);

    await expect(generateContent(defaultSettings, 'test', 'note')).rejects.toThrow(
      'API 未返回有效内容',
    );
  });

  it('should fall back to gpt-3.5-turbo when modelName is empty', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: 'Generated content' } }],
        }),
    });
    vi.stubGlobal('fetch', fetchSpy);

    const settings = { ...defaultSettings, modelName: '' };
    await generateContent(settings, 'test', 'note');

    const body = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(body.model).toBe('gpt-3.5-turbo');
  });

  it('should return the generated content string on success', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: 'This is generated content' } }],
        }),
    });
    vi.stubGlobal('fetch', fetchSpy);

    const result = await generateContent(defaultSettings, 'test', 'note');
    expect(result).toBe('This is generated content');
  });
});
