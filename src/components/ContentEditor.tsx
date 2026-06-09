import React, { useState, useRef, useCallback } from 'react';
import { Box, Typography, IconButton, CircularProgress } from '@mui/material';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import CloseIcon from '@mui/icons-material/Close';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { ContentItem, ContentType, Platform } from '../types/content';
import { useContentStore } from '../hooks/useContentStore';
import { generateTitle, generateContent } from '../utils/aiUtils';

interface ContentEditorProps {
  item: ContentItem;
}

/** 内容编辑器 — 仿照参考图左侧输入区样式 */
const ContentEditor: React.FC<ContentEditorProps> = ({ item }) => {
  const { updateContent, aiSettings } = useContentStore();
  const [activeBodyTab, setActiveBodyTab] = useState<'xhs' | 'wechat'>('xhs');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [titlePrompt, setTitlePrompt] = useState('');
  const [titleLoading, setTitleLoading] = useState(false);
  const [bodyPrompt, setBodyPrompt] = useState('');
  const [bodyLoading, setBodyLoading] = useState(false);

  const handleChange = (field: keyof ContentItem, value: unknown) => {
    updateContent(item.id, { [field]: value });
  };

  const handleAITitle = async () => {
    const topic = titlePrompt.trim() || item.title.trim();
    if (!topic) return;
    setTitleLoading(true);
    try {
      const title = await generateTitle(aiSettings, topic);
      updateContent(item.id, { title });
      setTitlePrompt('');
    } catch {
      // silent fail — user sees nothing changed
    } finally {
      setTitleLoading(false);
    }
  };

  const handleAIBody = async () => {
    const topic = bodyPrompt.trim();
    if (!topic) return;
    setBodyLoading(true);
    try {
      const type = activeBodyTab === 'xhs' ? 'note' : 'article';
      const result = await generateContent(aiSettings, topic, type);
      const html = result
        .split('\n')
        .filter((l) => l.trim())
        .map((l) => `<p>${l}</p>`)
        .join('');
      const field = activeBodyTab === 'xhs' ? 'xhsBody' : 'wechatBody';
      updateContent(item.id, { [field]: html });
      setBodyPrompt('');
    } catch {
      // silent fail
    } finally {
      setBodyLoading(false);
    }
  };

  const handleBodyTabChange = (newTab: 'xhs' | 'wechat') => {
    setActiveBodyTab(newTab);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        const newImage = {
          base64,
          name: file.name,
          id: Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
        };
        updateContent(item.id, { images: [...item.images, newImage] });
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleRemoveImage = (imageId: string) => {
    updateContent(item.id, { images: item.images.filter((img) => img.id !== imageId) });
  };

  const handleTagsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const tags = e.target.value
      .split(/[,，\s]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
    updateContent(item.id, { tags });
  };

  const handleBodyInput = useCallback((e: React.FormEvent<HTMLDivElement>) => {
    const html = e.currentTarget.innerHTML;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const field = activeBodyTab === 'xhs' ? 'xhsBody' : 'wechatBody';
      updateContent(item.id, { [field]: html });
    }, 300);
  }, [activeBodyTab, item.id, updateContent]);

  const handleBodyBlur = useCallback((e: React.FocusEvent<HTMLDivElement>) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    const field = activeBodyTab === 'xhs' ? 'xhsBody' : 'wechatBody';
    updateContent(item.id, { [field]: e.currentTarget.innerHTML });
  }, [activeBodyTab, item.id, updateContent]);

  const handlePlatformToggle = (platform: Platform) => {
    const current = item.targetPlatforms;
    if (current.includes(platform)) {
      if (current.length > 1) {
        updateContent(item.id, { targetPlatforms: current.filter((p) => p !== platform) });
      }
    } else {
      updateContent(item.id, { targetPlatforms: [...current, platform] });
    }
  };

  const handleContentTypeChange = (type: ContentType) => {
    updateContent(item.id, { contentType: type });
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {/* 内容类型切换 */}
      <Box className="dark-card">
        <SectionTitle>内容类型</SectionTitle>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <button
            className={`tag-btn ${item.contentType === 'note' ? 'active' : ''}`}
            onClick={() => handleContentTypeChange('note')}
            style={{ flex: 1 }}
          >
            图文笔记
          </button>
          <button
            className={`tag-btn ${item.contentType === 'article' ? 'active' : ''}`}
            onClick={() => handleContentTypeChange('article')}
            style={{ flex: 1 }}
          >
            长文章
          </button>
        </Box>
      </Box>

      {/* 标题 */}
      <Box className="dark-card">
        <SectionTitle>标题</SectionTitle>
        <input
          className="dark-input"
          value={item.title}
          onChange={(e) => handleChange('title', e.target.value)}
          placeholder="输入一个吸引人的标题..."
        />
        <Box sx={{ display: 'flex', gap: 1, mt: 1, alignItems: 'center' }}>
          <input
            className="dark-input"
            style={{ flex: 1, fontSize: 12, padding: '5px 10px' }}
            placeholder="输入话题，让 AI 帮你想标题…"
            value={titlePrompt}
            onChange={(e) => setTitlePrompt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAITitle()}
          />
          <button
            className="tag-btn"
            onClick={handleAITitle}
            disabled={titleLoading || (!titlePrompt.trim() && !item.title.trim())}
            style={{ whiteSpace: 'nowrap', padding: '5px 10px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}
          >
            {titleLoading
              ? <CircularProgress size={12} sx={{ color: '#c8a456' }} />
              : <AutoAwesomeIcon style={{ fontSize: 13 }} />}
            AI 标题
          </button>
        </Box>
      </Box>

      {/* 正文 */}
      <Box className="dark-card">
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
          <SectionTitle style={{ marginBottom: 0 }}>正文内容</SectionTitle>
          <Box sx={{ display: 'flex', gap: 0.5 }}>
            <button
              className={`tag-btn${activeBodyTab === 'xhs' ? ' active' : ''}`}
              onClick={() => handleBodyTabChange('xhs')}
              style={{ fontSize: 11, padding: '2px 10px' }}
            >
              小红书
            </button>
            <button
              className={`tag-btn${activeBodyTab === 'wechat' ? ' active' : ''}`}
              onClick={() => handleBodyTabChange('wechat')}
              style={{ fontSize: 11, padding: '2px 10px' }}
            >
              公众号
            </button>
          </Box>
        </Box>
        <div
          key={`${item.id}-${activeBodyTab}`}
          className="rich-editor"
          contentEditable
          suppressContentEditableWarning
          data-placeholder={activeBodyTab === 'xhs' ? '小红书正文：活泼短文、适当加 emoji...' : '公众号正文：深度长文、逻辑清晰...'}
          onInput={handleBodyInput}
          onBlur={handleBodyBlur}
          dangerouslySetInnerHTML={{ __html: (activeBodyTab === 'xhs' ? item.xhsBody : item.wechatBody) || '' }}
          style={{ minHeight: 160 }}
        />
        <Box sx={{ display: 'flex', gap: 1, mt: 1, alignItems: 'center' }}>
          <input
            className="dark-input"
            style={{ flex: 1, fontSize: 12, padding: '5px 10px' }}
            placeholder={`描述主题，让 AI 帮你写${activeBodyTab === 'xhs' ? '小红书' : '公众号'}正文…`}
            value={bodyPrompt}
            onChange={(e) => setBodyPrompt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAIBody()}
          />
          <button
            className="tag-btn"
            onClick={handleAIBody}
            disabled={bodyLoading || !bodyPrompt.trim()}
            style={{ whiteSpace: 'nowrap', padding: '5px 10px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}
          >
            {bodyLoading
              ? <CircularProgress size={12} sx={{ color: '#c8a456' }} />
              : <AutoAwesomeIcon style={{ fontSize: 13 }} />}
            AI 写正文
          </button>
        </Box>
      </Box>

      {/* 配图 */}
      <Box className="dark-card">
        <SectionTitle>配图</SectionTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <label style={{ cursor: 'pointer' }}>
            <Box
              sx={{
                width: 64,
                height: 64,
                borderRadius: 1,
                border: '1px dashed #444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#666',
                '&:hover': { borderColor: '#c8a456', color: '#c8a456' },
                transition: 'all 0.2s',
              }}
            >
              <AddPhotoAlternateIcon />
            </Box>
            <input type="file" hidden accept="image/*" multiple onChange={handleImageUpload} />
          </label>
          {item.images.map((img) => (
            <Box
              key={img.id}
              sx={{
                position: 'relative',
                width: 64,
                height: 64,
                borderRadius: 1,
                overflow: 'hidden',
                border: '1px solid #333',
                flexShrink: 0,
              }}
            >
              <img src={img.base64} alt={img.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <IconButton
                size="small"
                onClick={() => handleRemoveImage(img.id)}
                sx={{
                  position: 'absolute',
                  top: 2,
                  right: 2,
                  bgcolor: 'rgba(0,0,0,0.7)',
                  color: '#fff',
                  width: 18,
                  height: 18,
                  '&:hover': { bgcolor: 'rgba(255,36,66,0.8)' },
                }}
              >
                <CloseIcon sx={{ fontSize: 10 }} />
              </IconButton>
            </Box>
          ))}
        </Box>
        <Typography variant="caption" sx={{ color: '#666', fontSize: 11 }}>
          点击 + 上传图片，支持多张
        </Typography>
      </Box>

      {/* 标签 */}
      <Box className="dark-card">
        <SectionTitle>标签 / 话题</SectionTitle>
        <input
          className="dark-input"
          value={item.tags.join(', ')}
          onChange={handleTagsChange}
          placeholder="美食, 旅行, 日常分享（逗号分隔）"
        />
        {item.tags.length > 0 && (
          <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mt: 1 }}>
            {item.tags.map((tag, index) => (
              <Box
                key={index}
                sx={{
                  px: 1.2,
                  py: 0.3,
                  borderRadius: 4,
                  fontSize: 11,
                  bgcolor: 'rgba(255,36,66,0.12)',
                  color: '#ff2442',
                }}
              >
                {tag.startsWith('#') ? tag : `#${tag}`}
              </Box>
            ))}
          </Box>
        )}
      </Box>

      {/* 排期日期 */}
      <Box className="dark-card">
        <SectionTitle>计划发布日期</SectionTitle>
        <input
          className="dark-input"
          type="date"
          value={item.scheduledDate ? item.scheduledDate.slice(0, 10) : ''}
          onChange={(e) =>
            handleChange('scheduledDate', e.target.value ? new Date(e.target.value).toISOString() : '')
          }
          style={{ colorScheme: 'dark' }}
        />
      </Box>

      {/* 目标平台 */}
      <Box className="dark-card">
        <SectionTitle>目标平台</SectionTitle>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <button
            className={`tag-btn ${item.targetPlatforms.includes('xhs') ? 'active' : ''}`}
            onClick={() => handlePlatformToggle('xhs')}
            style={{ flex: 1 }}
          >
            小红书
          </button>
          <button
            className={`tag-btn ${item.targetPlatforms.includes('wechat') ? 'active' : ''}`}
            onClick={() => handlePlatformToggle('wechat')}
            style={{ flex: 1 }}
          >
            公众号
          </button>
        </Box>
      </Box>

      {/* 状态 */}
      <Box className="dark-card">
        <SectionTitle>内容状态</SectionTitle>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {(['draft', 'pending', 'published'] as const).map((s) => (
            <button
              key={s}
              className={`tag-btn ${item.status === s ? 'active' : ''}`}
              onClick={() => handleChange('status', s)}
              style={{ flex: 1 }}
            >
              {s === 'draft' ? '草稿' : s === 'pending' ? '待发' : '已发'}
            </button>
          ))}
        </Box>
      </Box>

      {/* 发布按钮 */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {item.targetPlatforms.includes('wechat') && (
          <button
            className="gold-btn"
            style={{ width: '100%', padding: '12px', fontSize: 14, border: 'none', cursor: 'pointer' }}
            onClick={() =>
              window.dispatchEvent(new CustomEvent('publish-to-wechat', { detail: { itemId: item.id } }))
            }
          >
            发布到公众号草稿箱
          </button>
        )}
        {item.targetPlatforms.includes('xhs') && (
          <button
            className="gold-btn"
            style={{ width: '100%', padding: '12px', fontSize: 14, border: 'none', cursor: 'pointer' }}
            onClick={() =>
              window.dispatchEvent(new CustomEvent('publish-to-xhs', { detail: { itemId: item.id } }))
            }
          >
            发布到小红书
          </button>
        )}
      </Box>
    </Box>
  );
};

/** 区块标题组件 */
const SectionTitle: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <Typography
    variant="subtitle2"
    sx={{
      color: '#fff',
      fontWeight: 600,
      fontSize: 15,
      mb: 1.5,
      display: 'block',
    }}
    style={style}
  >
    {children}
  </Typography>
);

export default ContentEditor;
