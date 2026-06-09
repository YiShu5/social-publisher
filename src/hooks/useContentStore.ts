import { create } from 'zustand';
import { ContentItem, AISettings, WechatSettings, ContentFilter } from '../types/content';

/** 生成唯一 ID */
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

/** 应用状态接口 */
interface ContentStore {
  /** 内容列表 */
  contents: ContentItem[];
  /** 当前选中内容 ID */
  selectedId: string | null;
  /** AI 设置 */
  aiSettings: AISettings;
  /** 微信公众号设置 */
  wechatSettings: WechatSettings;
  /** 筛选条件 */
  filter: ContentFilter;
  /** 设置弹窗是否打开 */
  settingsOpen: boolean;
  /** AI 助手面板是否打开 */
  aiPanelOpen: boolean;
  /** 主题模式 */
  themeMode: 'dark' | 'light';

  /** 新建内容 */
  createContent: (contentType: ContentItem['contentType']) => ContentItem;
  /** 更新内容 */
  updateContent: (id: string, updates: Partial<ContentItem>) => void;
  /** 删除内容 */
  deleteContent: (id: string) => void;
  /** 选中内容 */
  selectContent: (id: string | null) => void;
  /** 更新 AI 设置 */
  updateAISettings: (settings: Partial<AISettings>) => void;
  /** 更新微信设置 */
  updateWechatSettings: (settings: Partial<WechatSettings>) => void;
  /** 设置筛选条件 */
  setFilter: (filter: ContentFilter) => void;
  /** 设置设置弹窗状态 */
  setSettingsOpen: (open: boolean) => void;
  /** 设置 AI 面板状态 */
  setAIPanelOpen: (open: boolean) => void;
  /** 导入内容数据 */
  importContents: (contents: ContentItem[]) => void;
  /** 获取当前选中的内容 */
  getSelectedContent: () => ContentItem | undefined;
  /** 切换主题 */
  setThemeMode: (mode: 'dark' | 'light') => void;
}

/** 从 localStorage 恢复数据 */
function loadFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // 忽略解析错误
  }
  return defaultValue;
}

/** 保存数据到 localStorage */
function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 忽略存储错误（可能超出配额）
  }
}

/** 迁移旧数据：将 body 字段复制到 xhsBody/wechatBody */
function migrateContents(items: ContentItem[]): ContentItem[] {
  return items.map((item) => {
    const legacyBody = item.body || '';
    return {
      ...item,
      xhsBody: item.xhsBody || legacyBody,
      wechatBody: item.wechatBody || legacyBody,
    };
  });
}

/** 内容状态管理 Store */
export const useContentStore = create<ContentStore>((set, get) => ({
  contents: migrateContents(loadFromStorage<ContentItem[]>('social-publisher-contents', [])),
  selectedId: null,
  aiSettings: loadFromStorage<AISettings>('social-publisher-ai-settings', {
    apiKey: '',
    apiBaseUrl: 'https://api.openai.com/v1',
    modelName: 'gpt-3.5-turbo',
  }),
  wechatSettings: loadFromStorage<WechatSettings>('social-publisher-wechat-settings', {
    appId: '',
    appSecret: '',
  }),
  filter: { status: 'all' },
  settingsOpen: false,
  aiPanelOpen: true,
  themeMode: loadFromStorage<'dark' | 'light'>('social-publisher-theme', 'dark'),

  createContent: (contentType) => {
    const now = new Date().toISOString();
    const newItem: ContentItem = {
      id: generateId(),
      contentType,
      title: '',
      xhsBody: '',
      wechatBody: '',
      images: [],
      tags: [],
      scheduledDate: '',
      targetPlatforms: contentType === 'note' ? ['xhs'] : ['wechat'],
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    };
    set((state) => {
      const newContents = [newItem, ...state.contents];
      saveToStorage('social-publisher-contents', newContents);
      return { contents: newContents, selectedId: newItem.id };
    });
    return newItem;
  },

  updateContent: (id, updates) => {
    set((state) => {
      const newContents = state.contents.map((item) =>
        item.id === id
          ? { ...item, ...updates, updatedAt: new Date().toISOString() }
          : item,
      );
      saveToStorage('social-publisher-contents', newContents);
      return { contents: newContents };
    });
  },

  deleteContent: (id) => {
    set((state) => {
      const newContents = state.contents.filter((item) => item.id !== id);
      saveToStorage('social-publisher-contents', newContents);
      return {
        contents: newContents,
        selectedId: state.selectedId === id ? null : state.selectedId,
      };
    });
  },

  selectContent: (id) => {
    set({ selectedId: id });
  },

  updateAISettings: (settings) => {
    set((state) => {
      const newSettings = { ...state.aiSettings, ...settings };
      saveToStorage('social-publisher-ai-settings', newSettings);
      return { aiSettings: newSettings };
    });
  },

  updateWechatSettings: (settings) => {
    set((state) => {
      const newSettings = { ...state.wechatSettings, ...settings };
      saveToStorage('social-publisher-wechat-settings', newSettings);
      return { wechatSettings: newSettings };
    });
  },

  setFilter: (filter) => {
    set({ filter });
  },

  setSettingsOpen: (open) => {
    set({ settingsOpen: open });
  },

  setAIPanelOpen: (open) => {
    set({ aiPanelOpen: open });
  },

  importContents: (contents) => {
    set({ contents, selectedId: null });
    saveToStorage('social-publisher-contents', contents);
  },

  getSelectedContent: () => {
    const state = get();
    return state.contents.find((item) => item.id === state.selectedId);
  },

  setThemeMode: (mode) => {
    saveToStorage('social-publisher-theme', mode);
    set({ themeMode: mode });
  },
}));
