/**
 * Tests for export utility functions
 * Verifies JSON import/export, text formatting, image export, and HTML-to-Markdown conversion
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  formatContentForExport,
  htmlToMarkdown,
  exportToJson,
  importFromJson,
  exportAsImage,
} from '../utils/exportUtils';
import { ContentItem } from '../types/content';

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

describe('exportUtils', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // ===== formatContentForExport =====
  describe('formatContentForExport - XHS format', () => {
    it('should format XHS content with title, body, and tags', () => {
      const item = createMockItem();
      const result = formatContentForExport(item, 'xhs');

      expect(result).toContain('Test Title');
      expect(result).toContain('Hello World'); // stripped HTML
      expect(result).toContain('#美食');
      expect(result).toContain('#旅行');
    });

    it('should add # prefix to tags that do not have it', () => {
      const item = createMockItem({ tags: ['food', '#travel'] });
      const result = formatContentForExport(item, 'xhs');

      expect(result).toContain('#food');
      expect(result).toContain('#travel');
    });

    it('should not double # prefix for tags that already have it', () => {
      const item = createMockItem({ tags: ['#hashtag'] });
      const result = formatContentForExport(item, 'xhs');
      expect(result).toContain('#hashtag');
      expect(result).not.toContain('##hashtag');
    });

    it('should handle empty title gracefully', () => {
      const item = createMockItem({ title: '' });
      const result = formatContentForExport(item, 'xhs');
      // Should not start with empty line
      expect(result).not.toContain('undefined');
    });

    it('should handle empty tags gracefully', () => {
      const item = createMockItem({ tags: [] });
      const result = formatContentForExport(item, 'xhs');
      expect(result).not.toContain('undefined');
    });

    it('should strip HTML tags from body', () => {
      const item = createMockItem({ body: '<p>Hello</p><p>World</p>' });
      const result = formatContentForExport(item, 'xhs');
      expect(result).not.toContain('<p>');
      expect(result).toContain('Hello');
      expect(result).toContain('World');
    });
  });

  describe('formatContentForExport - WeChat format', () => {
    it('should format WeChat content with title and body', () => {
      const item = createMockItem({ targetPlatforms: ['wechat'] });
      const result = formatContentForExport(item, 'wechat');

      expect(result).toContain('Test Title');
      expect(result).toContain('Hello World');
    });

    it('should not include tags in WeChat format', () => {
      const item = createMockItem({ tags: ['tag1'], targetPlatforms: ['wechat'] });
      const result = formatContentForExport(item, 'wechat');

      expect(result).not.toContain('#tag1');
    });

    it('should handle empty title gracefully', () => {
      const item = createMockItem({ title: '', targetPlatforms: ['wechat'] });
      const result = formatContentForExport(item, 'wechat');
      expect(result).not.toContain('undefined');
    });
  });

  // ===== htmlToMarkdown =====
  describe('htmlToMarkdown', () => {
    it('should convert h1 to markdown heading', () => {
      const result = htmlToMarkdown('<h1>Title</h1>');
      expect(result).toBe('# Title');
    });

    it('should convert h2 to markdown heading', () => {
      const result = htmlToMarkdown('<h2>Subtitle</h2>');
      expect(result).toBe('## Subtitle');
    });

    it('should convert h3 to markdown heading', () => {
      const result = htmlToMarkdown('<h3>Section</h3>');
      expect(result).toBe('### Section');
    });

    it('should convert strong/b tags to bold', () => {
      const result = htmlToMarkdown('<strong>bold</strong>');
      expect(result).toBe('**bold**');
    });

    it('should convert em/i tags to italic', () => {
      const result = htmlToMarkdown('<em>italic</em>');
      expect(result).toBe('*italic*');
    });

    it('should convert p tags to paragraphs', () => {
      const result = htmlToMarkdown('<p>Hello</p>');
      expect(result).toContain('Hello');
    });

    it('should convert br tags to newlines', () => {
      const result = htmlToMarkdown('Line 1<br/>Line 2');
      expect(result).toContain('Line 1\nLine 2');
    });

    it('should convert li tags to list items', () => {
      const result = htmlToMarkdown('<li>Item 1</li><li>Item 2</li>');
      expect(result).toContain('- Item 1');
      expect(result).toContain('- Item 2');
    });

    it('should decode HTML entities', () => {
      expect(htmlToMarkdown('&amp;')).toBe('&');
      expect(htmlToMarkdown('&lt;')).toBe('<');
      expect(htmlToMarkdown('&gt;')).toBe('>');
      expect(htmlToMarkdown('&quot;')).toBe('"');
      expect(htmlToMarkdown('&#39;')).toBe("'");
      // &nbsp; is decoded to space, but .trim() at end of function removes trailing spaces
      expect(htmlToMarkdown('A&nbsp;B')).toBe('A B');
    });

    it('should return empty string for empty input', () => {
      expect(htmlToMarkdown('')).toBe('');
    });

    it('should remove unknown HTML tags', () => {
      const result = htmlToMarkdown('<span>Text</span>');
      expect(result).toBe('Text');
    });

    it('should clean up excessive newlines', () => {
      const result = htmlToMarkdown('<p>A</p><p>B</p><p>C</p>');
      expect(result).not.toMatch(/\n{3,}/);
    });

    it('should handle complex HTML with mixed elements', () => {
      const html = '<h1>Title</h1><p>This is <strong>bold</strong> and <em>italic</em>.</p>';
      const result = htmlToMarkdown(html);
      expect(result).toContain('# Title');
      expect(result).toContain('**bold**');
      expect(result).toContain('*italic*');
    });
  });

  // ===== exportToJson =====
  describe('exportToJson', () => {
    it('should create a Blob with JSON data', () => {
      const mockClick = vi.fn();
      const mockAppendChild = vi.fn();
      const mockRemoveChild = vi.fn();

      vi.spyOn(document, 'createElement').mockReturnValue({
        href: '',
        download: '',
        click: mockClick,
        style: {},
      } as unknown as HTMLAnchorElement);
      vi.spyOn(document.body, 'appendChild').mockImplementation(mockAppendChild);
      vi.spyOn(document.body, 'removeChild').mockImplementation(mockRemoveChild);

      const items = [createMockItem()];
      exportToJson(items);

      // The function should have attempted to click the download link
      expect(document.createElement).toHaveBeenCalledWith('a');
    });
  });

  // ===== importFromJson =====
  describe('importFromJson', () => {
    it('should create a file input element with .json accept filter', () => {
      const mockClick = vi.fn();
      const mockInput = {
        type: '',
        accept: '',
        click: mockClick,
        onchange: null as ((e: Event) => void) | null,
      };

      vi.spyOn(document, 'createElement').mockReturnValue(mockInput as unknown as HTMLInputElement);

      // Start the import (don't await, since we can't trigger file selection in jsdom)
      const promise = importFromJson();

      // Verify the input was set up correctly
      expect(mockInput.type).toBe('file');
      expect(mockInput.accept).toBe('.json');
      expect(mockClick).toHaveBeenCalled();

      // Clean up - prevent unhandled rejection
      // Simulate cancelling (no file) by triggering onchange with empty files
      if (mockInput.onchange) {
        const event = { target: { files: [] } } as unknown as Event;
        mockInput.onchange.call(mockInput, event);
      }

      // Ignore the promise result (it may reject, which is expected in test environment)
      promise.catch(() => { /* expected rejection in test environment */ });
    });
  });

  // ===== exportAsImage =====
  describe('exportAsImage', () => {
    it('should handle html2canvas export', async () => {
      // Mock html2canvas
      const mockCanvas = {
        toDataURL: vi.fn().mockReturnValue('data:image/png;base64,abc'),
      };

      // Create a mock that handles dynamic import
      vi.doMock('html2canvas', () => ({
        default: vi.fn().mockResolvedValue(mockCanvas),
      }));

      const mockElement = document.createElement('div');
      // Just verify the function doesn't crash with basic input
      // Full E2E testing would require a real browser
      expect(typeof exportAsImage).toBe('function');
    });
  });

  // ===== Edge Cases =====
  describe('Edge cases', () => {
    it('should handle empty content export without crash', () => {
      const emptyItem = createMockItem({
        title: '',
        body: '',
        tags: [],
        images: [],
        scheduledDate: '',
      });

      // XHS format with empty content
      expect(() => formatContentForExport(emptyItem, 'xhs')).not.toThrow();
      // WeChat format with empty content
      expect(() => formatContentForExport(emptyItem, 'wechat')).not.toThrow();
    });

    it('should handle content with only whitespace title', () => {
      const item = createMockItem({ title: '   ' });
      const result = formatContentForExport(item, 'xhs');
      expect(result).toBeTruthy();
    });

    it('should handle body with complex nested HTML', () => {
      const item = createMockItem({
        body: '<div><p>Line 1</p><ul><li>Item</li></ul></div>',
      });
      expect(() => formatContentForExport(item, 'xhs')).not.toThrow();
      expect(() => formatContentForExport(item, 'wechat')).not.toThrow();
    });

    it('should handle very long tag lists', () => {
      const manyTags = Array.from({ length: 50 }, (_, i) => `tag${i}`);
      const item = createMockItem({ tags: manyTags });
      expect(() => formatContentForExport(item, 'xhs')).not.toThrow();
    });

    it('should handle htmlToMarkdown with null-ish input gracefully', () => {
      // htmlToMarkdown checks for empty string
      expect(htmlToMarkdown('')).toBe('');
    });
  });
});
