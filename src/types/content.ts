/** 内容类型枚举 */
export type ContentType = 'note' | 'article';

/** 内容状态枚举 */
export type ContentStatus = 'draft' | 'pending' | 'published';

/** 目标平台类型 */
export type Platform = 'xhs' | 'wechat';

/** 图片数据结构 */
export interface ImageData {
  /** 图片 Base64 编码 */
  base64: string;
  /** 图片文件名 */
  name: string;
  /** 图片唯一标识 */
  id: string;
}

/** 内容数据结构 */
export interface ContentItem {
  /** 唯一标识 */
  id: string;
  /** 内容类型 */
  contentType: ContentType;
  /** 标题 */
  title: string;
  /** 小红书正文（HTML 格式） */
  xhsBody: string;
  /** 公众号正文（HTML 格式） */
  wechatBody: string;
  /** 兼容旧数据的正文字段（迁移用） */
  body?: string;
  /** 配图列表 */
  images: ImageData[];
  /** 标签/话题列表 */
  tags: string[];
  /** 计划发布日期（ISO 字符串） */
  scheduledDate: string;
  /** 目标平台 */
  targetPlatforms: Platform[];
  /** 内容状态 */
  status: ContentStatus;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
}

/** AI 设置配置 */
export interface AISettings {
  /** API Key */
  apiKey: string;
  /** API Base URL */
  apiBaseUrl: string;
  /** 模型名称 */
  modelName: string;
}

/** 微信公众号设置 */
export interface WechatSettings {
  /** 公众号 AppID */
  appId: string;
  /** 公众号 AppSecret */
  appSecret: string;
}

/** 导出格式类型 */
export type ExportFormat = 'xhs' | 'wechat';

/** 内容列表筛选条件 */
export interface ContentFilter {
  /** 按状态筛选 */
  status: ContentStatus | 'all';
}
