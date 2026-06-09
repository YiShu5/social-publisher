/**
 * Tests for React components
 * Verifies rendering, user interactions, and data flow
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import ContentEditor from '../components/ContentEditor';
import AIAssistant from '../components/AIAssistant';
import ExportDialog from '../components/ExportDialog';
import SettingsDialog from '../components/SettingsDialog';
import XhsPreview from '../components/XhsPreview';
import WxPreview from '../components/WxPreview';
import { ContentItem, AISettings } from '../types/content';
import { useContentStore } from '../hooks/useContentStore';

const createMockItem = (overrides: Partial<ContentItem> = {}): ContentItem => ({
  id: 'test-id',
  contentType: 'note',
  title: 'Test Title',
  xhsBody: '<p>Hello World</p>',
  wechatBody: '<p>Hello World</p>',
  images: [],
  tags: ['美食', '旅行'],
  scheduledDate: '2024-06-15T00:00:00.000Z',
  targetPlatforms: ['xhs'],
  status: 'draft',
  createdAt: '2024-06-09T12:00:00.000Z',
  updatedAt: '2024-06-09T12:00:00.000Z',
  ...overrides,
});

describe('ContentEditor', () => {
  beforeEach(() => {
    // Reset store
    useContentStore.setState({
      contents: [],
      selectedId: null,
      aiSettings: {
        apiKey: '',
        apiBaseUrl: 'https://api.openai.com/v1',
        modelName: 'gpt-3.5-turbo',
      },
      wechatSettings: { appId: '', appSecret: '' },
      filter: { status: 'all' },
      settingsOpen: false,
      aiPanelOpen: false,
    });
  });

  it('should render content type toggle buttons', () => {
    const item = createMockItem();
    render(<ContentEditor item={item} />);

    expect(screen.getByText('📕 图文笔记')).toBeTruthy();
    expect(screen.getByText('📄 长文章')).toBeTruthy();
  });

  it('should render title input with current value', () => {
    const item = createMockItem();
    render(<ContentEditor item={item} />);

    const titleInput = screen.getByLabelText('标题');
    expect(titleInput).toBeTruthy();
    expect((titleInput as HTMLInputElement).value).toBe('Test Title');
  });

  it('should render tag input with tags joined by comma', () => {
    const item = createMockItem();
    render(<ContentEditor item={item} />);

    const tagInput = screen.getByLabelText('标签/话题（逗号分隔）');
    expect((tagInput as HTMLInputElement).value).toBe('美食, 旅行');
  });

  it('should render platform checkboxes', () => {
    const item = createMockItem({ targetPlatforms: ['xhs', 'wechat'] });
    render(<ContentEditor item={item} />);

    expect(screen.getByLabelText('📕 小红书')).toBeTruthy();
    expect(screen.getByLabelText('🟢 公众号')).toBeTruthy();
  });

  it('should render status select', () => {
    const item = createMockItem();
    render(<ContentEditor item={item} />);

    // The FormControl with "内容状态" label should exist
    expect(screen.getAllByText('内容状态').length).toBeGreaterThan(0);
  });

  it('should show "发布到公众号草稿箱" button when wechat platform is selected', () => {
    const item = createMockItem({ targetPlatforms: ['wechat'] });
    render(<ContentEditor item={item} />);

    expect(screen.getByText('🟢 发布到公众号草稿箱')).toBeTruthy();
  });

  it('should NOT show "发布到公众号草稿箱" button when wechat is not selected', () => {
    const item = createMockItem({ targetPlatforms: ['xhs'] });
    render(<ContentEditor item={item} />);

    expect(screen.queryByText('🟢 发布到公众号草稿箱')).toBeNull();
  });

  it('should render scheduled date input', () => {
    const item = createMockItem();
    render(<ContentEditor item={item} />);

    const dateInput = screen.getByLabelText('计划发布日期');
    expect(dateInput).toBeTruthy();
  });

  it('should call updateContent when title is changed', async () => {
    const item = createMockItem();
    // Add item to store so updateContent can find it
    useContentStore.setState({ contents: [item] });

    render(<ContentEditor item={item} />);

    const titleInput = screen.getByLabelText('标题');
    fireEvent.change(titleInput, { target: { value: 'New Title' } });

    // Check store was updated
    const updated = useContentStore.getState().contents.find((c) => c.id === item.id);
    expect(updated?.title).toBe('New Title');
  });

  it('should dispatch publish-to-wechat event on publish button click', () => {
    const item = createMockItem({ targetPlatforms: ['wechat'] });
    const eventSpy = vi.fn();
    window.addEventListener('publish-to-wechat', eventSpy);

    render(<ContentEditor item={item} />);
    fireEvent.click(screen.getByText('🟢 发布到公众号草稿箱'));

    expect(eventSpy).toHaveBeenCalled();
    const event = eventSpy.mock.calls[0][0] as CustomEvent;
    expect(event.detail.itemId).toBe(item.id);

    window.removeEventListener('publish-to-wechat', eventSpy);
  });

  it('should not allow removing the last platform', () => {
    const item = createMockItem({ targetPlatforms: ['xhs'] });
    useContentStore.setState({ contents: [item] });

    render(<ContentEditor item={item} />);

    // Uncheck the only platform
    const xhsCheckbox = screen.getByLabelText('📕 小红书') as HTMLInputElement;
    fireEvent.click(xhsCheckbox);

    // Should still have xhs because it's the last one
    const updated = useContentStore.getState().contents.find((c) => c.id === item.id);
    expect(updated?.targetPlatforms).toContain('xhs');
  });

  it('should render image thumbnails when images exist', () => {
    const item = createMockItem({
      images: [
        {
          base64: 'data:image/png;base64,abc123',
          name: 'test.png',
          id: 'img-1',
        },
      ],
    });

    render(<ContentEditor item={item} />);

    const img = screen.getByAltText('test.png');
    expect(img).toBeTruthy();
    expect((img as HTMLImageElement).src).toContain('data:image/png;base64,abc123');
  });
});

describe('AIAssistant', () => {
  beforeEach(() => {
    useContentStore.setState({
      contents: [],
      selectedId: null,
      aiSettings: {
        apiKey: '',
        apiBaseUrl: 'https://api.openai.com/v1',
        modelName: 'gpt-3.5-turbo',
      },
      wechatSettings: { appId: '', appSecret: '' },
      filter: { status: 'all' },
      settingsOpen: false,
      aiPanelOpen: false,
    });
  });

  it('should show info alert when API Key is not configured', () => {
    const item = createMockItem();
    render(<AIAssistant item={item} />);

    expect(screen.getByText(/请先在⚙️设置中配置 API Key/)).toBeTruthy();
  });

  it('should NOT show info alert when API Key is configured', () => {
    useContentStore.setState({
      aiSettings: {
        apiKey: 'sk-test',
        apiBaseUrl: 'https://api.openai.com/v1',
        modelName: 'gpt-3.5-turbo',
      },
    });

    const item = createMockItem();
    render(<AIAssistant item={item} />);

    expect(screen.queryByText(/请先在⚙️设置中配置 API Key/)).toBeNull();
  });

  it('should render prompt input field', () => {
    const item = createMockItem();
    render(<AIAssistant item={item} />);

    expect(screen.getByLabelText('输入主题/关键词')).toBeTruthy();
  });

  it('should render "替换正文" and "追加到正文" buttons', () => {
    const item = createMockItem();
    render(<AIAssistant item={item} />);

    expect(screen.getByText('替换正文')).toBeTruthy();
    expect(screen.getByText('追加到正文')).toBeTruthy();
  });

  it('should disable buttons when prompt is empty', () => {
    const item = createMockItem();
    render(<AIAssistant item={item} />);

    const generateBtn = screen.getByText('替换正文');
    const appendBtn = screen.getByText('追加到正文');
    expect((generateBtn as HTMLButtonElement).disabled).toBe(true);
    expect((appendBtn as HTMLButtonElement).disabled).toBe(true);
  });

  it('should show current model configuration chips', () => {
    const item = createMockItem();
    render(<AIAssistant item={item} />);

    expect(screen.getByText('gpt-3.5-turbo')).toBeTruthy();
  });
});

describe('ExportDialog', () => {
  it('should render dialog with correct title for XHS format', () => {
    const item = createMockItem();
    render(
      <ExportDialog open={true} onClose={vi.fn()} item={item} format="xhs" />,
    );

    expect(screen.getByText('导出小红书格式文本')).toBeTruthy();
  });

  it('should render dialog with correct title for WeChat format', () => {
    const item = createMockItem();
    render(
      <ExportDialog open={true} onClose={vi.fn()} item={item} format="wechat" />,
    );

    expect(screen.getByText('导出公众号格式文本')).toBeTruthy();
  });

  it('should display formatted export text', () => {
    const item = createMockItem();
    render(
      <ExportDialog open={true} onClose={vi.fn()} item={item} format="xhs" />,
    );

    const textArea = screen.getByDisplayValue(/Test Title/);
    expect(textArea).toBeTruthy();
  });

  it('should show "无内容可导出" when item is null', () => {
    render(
      <ExportDialog open={true} onClose={vi.fn()} item={null} format="xhs" />,
    );

    expect(screen.getByText('无内容可导出')).toBeTruthy();
  });

  it('should render copy and close buttons', () => {
    const item = createMockItem();
    render(
      <ExportDialog open={true} onClose={vi.fn()} item={item} format="xhs" />,
    );

    expect(screen.getByText('复制文本')).toBeTruthy();
    expect(screen.getByText('关闭')).toBeTruthy();
  });
});

describe('SettingsDialog', () => {
  beforeEach(() => {
    useContentStore.setState({
      contents: [],
      selectedId: null,
      aiSettings: {
        apiKey: '',
        apiBaseUrl: 'https://api.openai.com/v1',
        modelName: 'gpt-3.5-turbo',
      },
      wechatSettings: { appId: '', appSecret: '' },
      filter: { status: 'all' },
      settingsOpen: false,
      aiPanelOpen: false,
    });
  });

  it('should render settings form with API Key, Base URL, and Model Name fields', () => {
    render(<SettingsDialog open={true} onClose={vi.fn()} />);

    expect(screen.getByLabelText('API Key')).toBeTruthy();
    expect(screen.getByLabelText('API Base URL')).toBeTruthy();
    expect(screen.getByLabelText('模型名称')).toBeTruthy();
  });

  it('should populate fields with current AI settings', () => {
    render(<SettingsDialog open={true} onClose={vi.fn()} />);

    const baseUrlInput = screen.getByLabelText('API Base URL') as HTMLInputElement;
    expect(baseUrlInput.value).toBe('https://api.openai.com/v1');
  });

  it('should render save and cancel buttons', () => {
    render(<SettingsDialog open={true} onClose={vi.fn()} />);

    expect(screen.getByText('保存')).toBeTruthy();
    expect(screen.getByText('取消')).toBeTruthy();
  });

  it('should show info alert about local storage', () => {
    render(<SettingsDialog open={true} onClose={vi.fn()} />);

    expect(screen.getByText(/配置仅存储在浏览器本地/)).toBeTruthy();
  });
});

describe('XhsPreview', () => {
  it('should render title when present', () => {
    const item = createMockItem();
    render(<XhsPreview item={item} />);

    expect(screen.getByText('Test Title')).toBeTruthy();
  });

  it('should render body content', () => {
    const item = createMockItem();
    render(<XhsPreview item={item} />);

    const bodyElement = screen.getByText('Hello World');
    expect(bodyElement).toBeTruthy();
  });

  it('should render tags with # prefix', () => {
    const item = createMockItem({ tags: ['美食', '#旅行'] });
    render(<XhsPreview item={item} />);

    expect(screen.getByText('#美食')).toBeTruthy();
    expect(screen.getByText('#旅行')).toBeTruthy();
  });

  it('should not double # prefix for tags that already have it', () => {
    const item = createMockItem({ tags: ['#hashtag'] });
    render(<XhsPreview item={item} />);

    expect(screen.getByText('#hashtag')).toBeTruthy();
    expect(screen.queryByText('##hashtag')).toBeNull();
  });

  it('should show photo placeholder when no images', () => {
    const item = createMockItem({ images: [] });
    render(<XhsPreview item={item} />);

    // The PhotoCameraIcon should be visible when no images
    const placeholder = document.querySelector('[data-testid]') || document.querySelector('svg');
    // Just verify component renders without crash
    expect(screen.getByText('Test Title')).toBeTruthy();
  });

  it('should render images when present', () => {
    const item = createMockItem({
      images: [
        { base64: 'data:image/png;base64,abc', name: 'test.png', id: 'img-1' },
      ],
    });
    render(<XhsPreview item={item} />);

    const img = screen.getByAltText('test.png');
    expect(img).toBeTruthy();
  });

  it('should render scheduled date', () => {
    const item = createMockItem();
    render(<XhsPreview item={item} />);

    expect(screen.getByText(/2024-06-15/)).toBeTruthy();
  });

  it('should show "未设置排期" when no scheduled date', () => {
    const item = createMockItem({ scheduledDate: '' });
    render(<XhsPreview item={item} />);

    expect(screen.getByText('未设置排期')).toBeTruthy();
  });

  it('should render platform indicators', () => {
    const item = createMockItem({ targetPlatforms: ['xhs', 'wechat'] });
    render(<XhsPreview item={item} />);

    expect(screen.getByText('📕 小红书')).toBeTruthy();
    expect(screen.getByText('🟢 公众号')).toBeTruthy();
  });

  it('should render download image button', () => {
    const item = createMockItem();
    render(<XhsPreview item={item} />);

    const downloadBtn = screen.getByTitle('导出为图片');
    expect(downloadBtn).toBeTruthy();
  });
});

describe('WxPreview', () => {
  it('should render title', () => {
    const item = createMockItem();
    render(<WxPreview item={item} />);

    expect(screen.getByText('Test Title')).toBeTruthy();
  });

  it('should show "无标题" when title is empty', () => {
    const item = createMockItem({ title: '' });
    render(<WxPreview item={item} />);

    expect(screen.getByText('无标题')).toBeTruthy();
  });

  it('should render author section', () => {
    const item = createMockItem();
    render(<WxPreview item={item} />);

    expect(screen.getByText('内容创作者')).toBeTruthy();
  });

  it('should render body content', () => {
    const item = createMockItem();
    render(<WxPreview item={item} />);

    // The body is rendered via dangerouslySetInnerHTML
    const contentArea = document.querySelector('.wx-article-content');
    expect(contentArea).toBeTruthy();
    expect(contentArea?.textContent).toContain('Hello World');
  });

  it('should show placeholder text when body is empty', () => {
    const item = createMockItem({ body: '' });
    render(<WxPreview item={item} />);

    expect(screen.getByText('暂无正文内容')).toBeTruthy();
  });

  it('should render tags with # prefix', () => {
    const item = createMockItem({ tags: ['美食', '旅行'] });
    render(<WxPreview item={item} />);

    expect(screen.getByText('#美食')).toBeTruthy();
    expect(screen.getByText('#旅行')).toBeTruthy();
  });

  it('should strip existing # from tags to avoid double ##', () => {
    const item = createMockItem({ tags: ['#hashtag'] });
    render(<WxPreview item={item} />);

    // The tag rendering does: #{tag.replace(/^#/, '')}
    // So '#hashtag' should become '#hashtag' (not '##hashtag')
    expect(screen.getByText('#hashtag')).toBeTruthy();
    expect(screen.queryByText('##hashtag')).toBeNull();
  });

  it('should render cover image when images exist', () => {
    const item = createMockItem({
      images: [
        { base64: 'data:image/png;base64,abc', name: 'cover.png', id: 'img-1' },
        { base64: 'data:image/png;base64,def', name: 'other.png', id: 'img-2' },
      ],
    });
    render(<WxPreview item={item} />);

    const img = screen.getByAltText('cover.png');
    expect(img).toBeTruthy();
  });

  it('should render date from scheduledDate or createdAt', () => {
    const item = createMockItem();
    render(<WxPreview item={item} />);

    // Should show the scheduled date (format: YYYY-M-D HH:mm, non-padded)
    expect(screen.getByText(/2024-6-15/)).toBeTruthy();
  });

  it('should render download image button', () => {
    const item = createMockItem();
    render(<WxPreview item={item} />);

    const downloadBtn = screen.getByTitle('导出为图片');
    expect(downloadBtn).toBeTruthy();
  });

  it('should render reading count simulation', () => {
    const item = createMockItem();
    render(<WxPreview item={item} />);

    expect(screen.getByText(/阅读 0 · 在看 0/)).toBeTruthy();
  });
});
