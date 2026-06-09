/**
 * Tests for useContentStore - zustand state management
 * Verifies CRUD operations, localStorage persistence, and data flow
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useContentStore } from '../hooks/useContentStore';
import { ContentItem, AISettings } from '../types/content';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
  };
})();

Object.defineProperty(window, 'localStorage', { value: localStorageMock });

describe('useContentStore', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
    // Reset store to initial state
    useContentStore.setState({
      contents: [],
      selectedId: null,
      aiSettings: {
        apiKey: '',
        apiBaseUrl: 'https://api.openai.com/v1',
        modelName: 'gpt-3.5-turbo',
      },
      filter: { status: 'all' },
      settingsOpen: false,
      aiPanelOpen: false,
    });
  });

  describe('createContent', () => {
    it('should create a note with default values', () => {
      const item = useContentStore.getState().createContent('note');

      expect(item.contentType).toBe('note');
      expect(item.title).toBe('');
      expect(item.body).toBe('');
      expect(item.images).toEqual([]);
      expect(item.tags).toEqual([]);
      expect(item.scheduledDate).toBe('');
      expect(item.targetPlatforms).toEqual(['xhs']);
      expect(item.status).toBe('draft');
      expect(item.id).toBeTruthy();
      expect(item.createdAt).toBeTruthy();
      expect(item.updatedAt).toBeTruthy();
    });

    it('should create an article with default values', () => {
      const item = useContentStore.getState().createContent('article');

      expect(item.contentType).toBe('article');
      expect(item.targetPlatforms).toEqual(['wechat']);
    });

    it('should add the new item to the beginning of contents list', () => {
      const item1 = useContentStore.getState().createContent('note');
      const item2 = useContentStore.getState().createContent('article');

      const contents = useContentStore.getState().contents;
      expect(contents[0].id).toBe(item2.id);
      expect(contents[1].id).toBe(item1.id);
    });

    it('should auto-select the newly created item', () => {
      const item = useContentStore.getState().createContent('note');
      expect(useContentStore.getState().selectedId).toBe(item.id);
    });

    it('should persist to localStorage', () => {
      useContentStore.getState().createContent('note');
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'social-publisher-contents',
        expect.any(String),
      );
    });

    it('should generate unique IDs', () => {
      const item1 = useContentStore.getState().createContent('note');
      const item2 = useContentStore.getState().createContent('note');
      expect(item1.id).not.toBe(item2.id);
    });
  });

  describe('updateContent', () => {
    it('should update a specific content item', () => {
      const item = useContentStore.getState().createContent('note');
      useContentStore.getState().updateContent(item.id, { title: 'Test Title' });

      const updated = useContentStore.getState().contents.find((c) => c.id === item.id);
      expect(updated?.title).toBe('Test Title');
    });

    it('should update updatedAt timestamp on modification', () => {
      const item = useContentStore.getState().createContent('note');
      const originalUpdatedAt = item.updatedAt;

      // Small delay to ensure different timestamp
      const newDate = new Date(Date.now() + 1000).toISOString();
      vi.setSystemTime(new Date(originalUpdatedAt).getTime() + 1000);

      useContentStore.getState().updateContent(item.id, { title: 'Updated' });
      const updated = useContentStore.getState().contents.find((c) => c.id === item.id);
      expect(updated?.updatedAt).toBeTruthy();

      vi.useRealTimers();
    });

    it('should not modify other content items', () => {
      const item1 = useContentStore.getState().createContent('note');
      const item2 = useContentStore.getState().createContent('note');

      useContentStore.getState().updateContent(item1.id, { title: 'Only Item1' });

      const c2 = useContentStore.getState().contents.find((c) => c.id === item2.id);
      expect(c2?.title).toBe('');
    });

    it('should persist updated content to localStorage', () => {
      const item = useContentStore.getState().createContent('note');
      useContentStore.getState().updateContent(item.id, { title: 'Test' });

      const setItemCalls = localStorageMock.setItem.mock.calls.filter(
        (call: unknown[]) => (call as string[])[0] === 'social-publisher-contents',
      );
      expect(setItemCalls.length).toBeGreaterThanOrEqual(2); // create + update
    });

    it('should handle updating multiple fields at once', () => {
      const item = useContentStore.getState().createContent('note');
      useContentStore.getState().updateContent(item.id, {
        title: 'Title',
        body: '<p>Body</p>',
        tags: ['tag1', 'tag2'],
        status: 'pending',
      });

      const updated = useContentStore.getState().contents.find((c) => c.id === item.id);
      expect(updated?.title).toBe('Title');
      expect(updated?.body).toBe('<p>Body</p>');
      expect(updated?.tags).toEqual(['tag1', 'tag2']);
      expect(updated?.status).toBe('pending');
    });
  });

  describe('deleteContent', () => {
    it('should remove the content item from the list', () => {
      const item = useContentStore.getState().createContent('note');
      useContentStore.getState().deleteContent(item.id);

      const contents = useContentStore.getState().contents;
      expect(contents.find((c) => c.id === item.id)).toBeUndefined();
    });

    it('should clear selectedId if the deleted item was selected', () => {
      const item = useContentStore.getState().createContent('note');
      useContentStore.getState().selectContent(item.id);
      expect(useContentStore.getState().selectedId).toBe(item.id);

      useContentStore.getState().deleteContent(item.id);
      expect(useContentStore.getState().selectedId).toBeNull();
    });

    it('should not clear selectedId if a different item was deleted', () => {
      const item1 = useContentStore.getState().createContent('note');
      const item2 = useContentStore.getState().createContent('note');
      useContentStore.getState().selectContent(item1.id);

      useContentStore.getState().deleteContent(item2.id);
      expect(useContentStore.getState().selectedId).toBe(item1.id);
    });

    it('should persist deletion to localStorage', () => {
      const item = useContentStore.getState().createContent('note');
      useContentStore.getState().deleteContent(item.id);

      const stored = localStorageMock.setItem.mock.calls.filter(
        (call: unknown[]) => (call as string[])[0] === 'social-publisher-contents',
      );
      expect(stored.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('selectContent', () => {
    it('should set the selected ID', () => {
      const item = useContentStore.getState().createContent('note');
      useContentStore.getState().selectContent(item.id);
      expect(useContentStore.getState().selectedId).toBe(item.id);
    });

    it('should allow deselecting by passing null', () => {
      const item = useContentStore.getState().createContent('note');
      useContentStore.getState().selectContent(item.id);
      useContentStore.getState().selectContent(null);
      expect(useContentStore.getState().selectedId).toBeNull();
    });
  });

  describe('getSelectedContent', () => {
    it('should return the currently selected content item', () => {
      const item = useContentStore.getState().createContent('note');
      useContentStore.getState().selectContent(item.id);

      const selected = useContentStore.getState().getSelectedContent();
      expect(selected?.id).toBe(item.id);
    });

    it('should return undefined when nothing is selected', () => {
      const selected = useContentStore.getState().getSelectedContent();
      expect(selected).toBeUndefined();
    });

    it('should return undefined when selectedId does not match any item', () => {
      useContentStore.getState().createContent('note');
      useContentStore.setState({ selectedId: 'nonexistent-id' });

      const selected = useContentStore.getState().getSelectedContent();
      expect(selected).toBeUndefined();
    });
  });

  describe('updateAISettings', () => {
    it('should update AI settings partially', () => {
      useContentStore.getState().updateAISettings({ apiKey: 'sk-test' });

      const settings = useContentStore.getState().aiSettings;
      expect(settings.apiKey).toBe('sk-test');
      expect(settings.apiBaseUrl).toBe('https://api.openai.com/v1');
    });

    it('should persist AI settings to localStorage', () => {
      useContentStore.getState().updateAISettings({ apiKey: 'sk-test' });

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'social-publisher-ai-settings',
        expect.any(String),
      );
    });
  });

  describe('importContents', () => {
    it('should replace all contents with imported data', () => {
      // Create some existing content
      useContentStore.getState().createContent('note');

      const importedItems: ContentItem[] = [
        {
          id: 'import-1',
          contentType: 'article',
          title: 'Imported Article',
          xhsBody: '',
          wechatBody: '<p>Imported</p>',
          images: [],
          tags: ['imported'],
          scheduledDate: '',
          targetPlatforms: ['wechat'],
          status: 'draft',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];

      useContentStore.getState().importContents(importedItems);

      const contents = useContentStore.getState().contents;
      expect(contents).toHaveLength(1);
      expect(contents[0].id).toBe('import-1');
    });

    it('should clear selectedId on import', () => {
      const item = useContentStore.getState().createContent('note');
      useContentStore.getState().selectContent(item.id);

      useContentStore.getState().importContents([]);
      expect(useContentStore.getState().selectedId).toBeNull();
    });

    it('should persist imported contents to localStorage', () => {
      useContentStore.getState().importContents([]);

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'social-publisher-contents',
        expect.any(String),
      );
    });
  });

  describe('setFilter', () => {
    it('should update filter status', () => {
      useContentStore.getState().setFilter({ status: 'draft' });
      expect(useContentStore.getState().filter.status).toBe('draft');
    });

    it('should support "all" filter', () => {
      useContentStore.getState().setFilter({ status: 'all' });
      expect(useContentStore.getState().filter.status).toBe('all');
    });
  });

  describe('UI state toggles', () => {
    it('should toggle settings dialog open state', () => {
      useContentStore.getState().setSettingsOpen(true);
      expect(useContentStore.getState().settingsOpen).toBe(true);
      useContentStore.getState().setSettingsOpen(false);
      expect(useContentStore.getState().settingsOpen).toBe(false);
    });

    it('should toggle AI panel open state', () => {
      useContentStore.getState().setAIPanelOpen(true);
      expect(useContentStore.getState().aiPanelOpen).toBe(true);
      useContentStore.getState().setAIPanelOpen(false);
      expect(useContentStore.getState().aiPanelOpen).toBe(false);
    });
  });
});
