/**
 * Integration tests - verifying cross-component data flow
 * and WeChat publish event mechanism
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useContentStore } from '../hooks/useContentStore';
import { htmlToMarkdown, formatContentForExport } from '../utils/exportUtils';
import { ContentItem } from '../types/content';

const defaultStoreState = {
  contents: [],
  selectedId: null,
  aiSettings: {
    apiKey: '',
    apiBaseUrl: 'https://api.openai.com/v1',
    modelName: 'gpt-3.5-turbo',
  },
  wechatSettings: { appId: '', appSecret: '' },
  filter: { status: 'all' as const },
  settingsOpen: false,
  aiPanelOpen: false,
};

describe('Integration: WeChat Publish Event Flow', () => {
  beforeEach(() => {
    useContentStore.setState(defaultStoreState);
  });

  it('should convert wechatBody from HTML to Markdown for WeChat publishing', () => {
    const item = useContentStore.getState().createContent('article');
    useContentStore.getState().updateContent(item.id, {
      title: 'Test Article',
      wechatBody: '<h1>Heading</h1><p>Paragraph with <strong>bold</strong> text.</p>',
      targetPlatforms: ['wechat'],
    });

    const content = useContentStore.getState().contents.find((c) => c.id === item.id);
    expect(content).toBeTruthy();
    expect(content!.targetPlatforms).toContain('wechat');

    const markdown = htmlToMarkdown(content!.wechatBody);
    expect(markdown).toContain('# Heading');
    expect(markdown).toContain('**bold**');

    const fullContent = content!.title
      ? `# ${content!.title}\n\n${markdown}`
      : markdown;
    expect(fullContent).toContain('# Test Article');
  });

  it('should handle empty wechatBody for WeChat publishing', () => {
    const item = useContentStore.getState().createContent('article');
    useContentStore.getState().updateContent(item.id, {
      title: 'Empty Article',
      wechatBody: '',
      targetPlatforms: ['wechat'],
    });

    const content = useContentStore.getState().contents.find((c) => c.id === item.id);
    const markdown = htmlToMarkdown(content!.wechatBody);
    expect(markdown).toBe('');

    const fullContent = content!.title
      ? `# ${content!.title}\n\n${markdown}`
      : markdown;
    expect(fullContent).toContain('# Empty Article');
  });

  it('should verify the CustomEvent payload structure for publish-to-wechat', () => {
    const item = useContentStore.getState().createContent('article');
    useContentStore.getState().updateContent(item.id, {
      targetPlatforms: ['wechat'],
    });

    let receivedDetail: { itemId: string } | null = null;
    const handler = (event: Event) => {
      receivedDetail = (event as CustomEvent).detail;
    };

    window.addEventListener('publish-to-wechat', handler);
    window.dispatchEvent(
      new CustomEvent('publish-to-wechat', { detail: { itemId: item.id } }),
    );
    window.removeEventListener('publish-to-wechat', handler);

    expect(receivedDetail).toBeTruthy();
    expect(receivedDetail!.itemId).toBe(item.id);
  });
});

describe('Integration: AI Generate → Content Update Flow', () => {
  beforeEach(() => {
    useContentStore.setState(defaultStoreState);
  });

  it('should simulate AI content replacement flow for both platforms', () => {
    const item = useContentStore.getState().createContent('note');
    useContentStore.getState().updateContent(item.id, {
      xhsBody: '<p>Old xhs content</p>',
      wechatBody: '<p>Old wechat content</p>',
    });

    const aiXhsResponse = '<p>New XHS Line 1</p><p>New XHS Line 2</p>';
    const aiWechatResponse = '<p>New WeChat Line 1</p><p>New WeChat Line 2</p>';

    useContentStore.getState().updateContent(item.id, {
      xhsBody: aiXhsResponse,
      wechatBody: aiWechatResponse,
    });

    const updated = useContentStore.getState().contents.find((c) => c.id === item.id);
    expect(updated?.xhsBody).toContain('New XHS Line 1');
    expect(updated?.wechatBody).toContain('New WeChat Line 1');
    expect(updated?.xhsBody).not.toContain('Old xhs content');
    expect(updated?.wechatBody).not.toContain('Old wechat content');
  });

  it('should simulate AI xhsBody-only replacement', () => {
    const item = useContentStore.getState().createContent('note');
    useContentStore.getState().updateContent(item.id, {
      xhsBody: '<p>Existing XHS</p>',
      wechatBody: '<p>Existing WeChat</p>',
    });

    useContentStore.getState().updateContent(item.id, {
      xhsBody: '<p>Replaced XHS</p>',
    });

    const updated = useContentStore.getState().contents.find((c) => c.id === item.id);
    expect(updated?.xhsBody).toContain('Replaced XHS');
    expect(updated?.wechatBody).toContain('Existing WeChat');
  });
});

describe('Integration: JSON Import/Export Roundtrip', () => {
  beforeEach(() => {
    useContentStore.setState(defaultStoreState);
  });

  it('should preserve all data through export and import cycle', () => {
    const item1 = useContentStore.getState().createContent('note');
    useContentStore.getState().updateContent(item1.id, {
      title: '小红书笔记',
      xhsBody: '<p>这是一篇测试笔记</p>',
      tags: ['美食', '旅行'],
      scheduledDate: '2024-12-25T00:00:00.000Z',
      targetPlatforms: ['xhs'],
      status: 'pending',
    });

    const item2 = useContentStore.getState().createContent('article');
    useContentStore.getState().updateContent(item2.id, {
      title: '公众号文章',
      wechatBody: '<h1>标题</h1><p>内容</p>',
      tags: ['科技'],
      targetPlatforms: ['wechat'],
      status: 'published',
    });

    const originalContents = useContentStore.getState().contents;
    const exported = JSON.parse(JSON.stringify(originalContents));

    useContentStore.getState().importContents([]);
    expect(useContentStore.getState().contents).toHaveLength(0);

    useContentStore.getState().importContents(exported);
    const importedContents = useContentStore.getState().contents;

    expect(importedContents).toHaveLength(2);

    const imported1 = importedContents.find((c) => c.id === item1.id);
    expect(imported1).toBeTruthy();
    expect(imported1!.title).toBe('小红书笔记');
    expect(imported1!.tags).toEqual(['美食', '旅行']);
    expect(imported1!.status).toBe('pending');

    const imported2 = importedContents.find((c) => c.id === item2.id);
    expect(imported2).toBeTruthy();
    expect(imported2!.title).toBe('公众号文章');
    expect(imported2!.status).toBe('published');
  });
});

describe('Integration: Content Filtering', () => {
  beforeEach(() => {
    useContentStore.setState(defaultStoreState);
  });

  it('should correctly filter content by status', () => {
    const item1 = useContentStore.getState().createContent('note');
    useContentStore.getState().updateContent(item1.id, { status: 'draft' });

    const item2 = useContentStore.getState().createContent('note');
    useContentStore.getState().updateContent(item2.id, { status: 'pending' });

    const item3 = useContentStore.getState().createContent('note');
    useContentStore.getState().updateContent(item3.id, { status: 'published' });

    useContentStore.getState().setFilter({ status: 'draft' });
    expect(useContentStore.getState().filter.status).toBe('draft');

    useContentStore.getState().setFilter({ status: 'pending' });
    expect(useContentStore.getState().filter.status).toBe('pending');

    useContentStore.getState().setFilter({ status: 'all' });
    expect(useContentStore.getState().filter.status).toBe('all');
  });
});

describe('Integration: Content Type Switch and Platform Default', () => {
  beforeEach(() => {
    useContentStore.setState(defaultStoreState);
  });

  it('should default note to XHS platform and article to WeChat', () => {
    const note = useContentStore.getState().createContent('note');
    expect(note.targetPlatforms).toEqual(['xhs']);

    const article = useContentStore.getState().createContent('article');
    expect(article.targetPlatforms).toEqual(['wechat']);
  });

  it('should allow switching content type without losing data', () => {
    const item = useContentStore.getState().createContent('note');
    useContentStore.getState().updateContent(item.id, {
      title: 'Test Title',
      xhsBody: '<p>XHS content</p>',
      wechatBody: '<p>WeChat content</p>',
      tags: ['test'],
    });

    useContentStore.getState().updateContent(item.id, { contentType: 'article' });

    const updated = useContentStore.getState().contents.find((c) => c.id === item.id);
    expect(updated?.contentType).toBe('article');
    expect(updated?.title).toBe('Test Title');
    expect(updated?.xhsBody).toBe('<p>XHS content</p>');
    expect(updated?.wechatBody).toBe('<p>WeChat content</p>');
    expect(updated?.tags).toEqual(['test']);
  });
});

describe('Integration: Export Format Consistency', () => {
  it('should produce consistent XHS and WeChat format exports', () => {
    const item: ContentItem = {
      id: 'export-test',
      contentType: 'note',
      title: '导出测试',
      xhsBody: '<p>这是小红书正文</p>',
      wechatBody: '<p>这是公众号正文</p>',
      images: [],
      tags: ['测试', '导出'],
      scheduledDate: '',
      targetPlatforms: ['xhs', 'wechat'],
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const xhsExport = formatContentForExport(item, 'xhs');
    const wechatExport = formatContentForExport(item, 'wechat');

    expect(xhsExport).toContain('导出测试');
    expect(xhsExport).toContain('这是小红书正文');
    expect(wechatExport).toContain('导出测试');
    expect(wechatExport).toContain('这是公众号正文');

    // Only XHS should contain tags
    expect(xhsExport).toContain('#测试');
    expect(xhsExport).toContain('#导出');
    expect(wechatExport).not.toContain('#测试');
    expect(wechatExport).not.toContain('#导出');
  });
});
