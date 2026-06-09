import React, { useState } from 'react';
import {
  Box, Typography, Chip, Button, CircularProgress, Alert, TextField,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import AddIcon from '@mui/icons-material/Add';
import { ContentItem } from '../types/content';
import { useContentStore } from '../hooks/useContentStore';
import { generateTagSuggestions } from '../utils/aiUtils';

interface TagSuggestionsProps {
  item: ContentItem;
}

const PRESET_CATEGORIES: { label: string; tags: string[] }[] = [
  {
    label: '生活方式',
    tags: ['生活记录', '日常分享', '生活方式', '治愈系', '慢生活', '仪式感'],
  },
  {
    label: '职场成长',
    tags: ['职场干货', '副业', '效率工具', 'AI工具', '个人成长', '打工人'],
  },
  {
    label: '旅行探店',
    tags: ['旅行攻略', '探店', '宝藏地点', '城市打卡', '周末去哪儿', '隐藏好物'],
  },
  {
    label: '知识科普',
    tags: ['知识分享', '干货', '科普', '学习笔记', '读书笔记', '涨知识'],
  },
];

const TagSuggestions: React.FC<TagSuggestionsProps> = ({ item }) => {
  const { aiSettings, updateContent } = useContentStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [customTag, setCustomTag] = useState('');

  const currentTags = item.tags;

  const handleGenerateSuggestions = async () => {
    if (!aiSettings.apiKey) {
      setError('请先在设置中配置 API Key');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const body = (item.xhsBody || item.wechatBody || '');
      const tags = await generateTagSuggestions(aiSettings, item.title, body);
      setSuggestions(tags);
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const addTag = (tag: string) => {
    const clean = tag.replace(/^#/, '').trim();
    if (!clean || currentTags.includes(clean)) return;
    updateContent(item.id, { tags: [...currentTags, clean] });
  };

  const removeTag = (tag: string) => {
    updateContent(item.id, { tags: currentTags.filter((t) => t !== tag) });
  };

  const handleAddCustom = () => {
    const tag = customTag.replace(/^#/, '').trim();
    if (!tag) return;
    addTag(tag);
    setCustomTag('');
  };

  const isAdded = (tag: string) => currentTags.includes(tag.replace(/^#/, ''));

  return (
    <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2.5 }}>

      {/* 当前标签 */}
      <Box>
        <Typography variant="subtitle2" sx={{ fontSize: 12, color: 'text.secondary', mb: 1, fontWeight: 600 }}>
          已添加标签 ({currentTags.length})
        </Typography>
        {currentTags.length === 0 ? (
          <Typography variant="caption" sx={{ color: 'text.disabled' }}>暂无标签，从下方添加</Typography>
        ) : (
          <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
            {currentTags.map((tag) => (
              <Chip
                key={tag}
                label={`#${tag}`}
                size="small"
                onDelete={() => removeTag(tag)}
                sx={{
                  fontSize: 12,
                  bgcolor: 'rgba(255,36,66,0.1)',
                  color: '#ff2442',
                  borderColor: 'transparent',
                  '& .MuiChip-deleteIcon': { color: 'rgba(255,36,66,0.5)', '&:hover': { color: '#ff2442' } },
                }}
              />
            ))}
          </Box>
        )}
      </Box>

      {/* 手动添加 */}
      <Box sx={{ display: 'flex', gap: 1 }}>
        <TextField
          size="small"
          value={customTag}
          onChange={(e) => setCustomTag(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddCustom()}
          placeholder="输入标签手动添加…"
          sx={{ flex: 1, '& .MuiInputBase-input': { fontSize: 13 } }}
        />
        <Button
          size="small"
          variant="outlined"
          onClick={handleAddCustom}
          disabled={!customTag.trim()}
          sx={{ minWidth: 0, px: 1.5, borderColor: 'divider', color: 'text.secondary' }}
        >
          <AddIcon sx={{ fontSize: 16 }} />
        </Button>
      </Box>

      {/* AI 生成建议 */}
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="subtitle2" sx={{ fontSize: 12, color: 'text.secondary', fontWeight: 600 }}>
            AI 话题推荐
          </Typography>
          <Button
            size="small"
            startIcon={loading ? <CircularProgress size={12} /> : <AutoAwesomeIcon sx={{ fontSize: 13 }} />}
            onClick={handleGenerateSuggestions}
            disabled={loading}
            sx={{
              fontSize: 11, textTransform: 'none', color: '#bb86fc',
              '&:hover': { bgcolor: 'rgba(187,134,252,0.08)' },
            }}
          >
            {loading ? '生成中…' : '根据内容生成'}
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 1, py: 0, fontSize: 12 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {suggestions.length > 0 && (
          <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
            {suggestions.map((tag) => (
              <Chip
                key={tag}
                label={`#${tag}`}
                size="small"
                onClick={() => addTag(tag)}
                variant={isAdded(tag) ? 'filled' : 'outlined'}
                sx={{
                  fontSize: 11,
                  cursor: 'pointer',
                  borderColor: isAdded(tag) ? '#bb86fc' : 'divider',
                  bgcolor: isAdded(tag) ? 'rgba(187,134,252,0.15)' : 'transparent',
                  color: isAdded(tag) ? '#bb86fc' : 'text.secondary',
                  '&:hover': { borderColor: '#bb86fc', bgcolor: 'rgba(187,134,252,0.08)' },
                }}
              />
            ))}
          </Box>
        )}

        {suggestions.length === 0 && !loading && (
          <Typography variant="caption" sx={{ color: 'text.disabled' }}>
            点击上方按钮，AI 会根据标题和正文推荐最相关的话题标签
          </Typography>
        )}
      </Box>

      {/* 预设分类快捷标签 */}
      <Box>
        <Typography variant="subtitle2" sx={{ fontSize: 12, color: 'text.secondary', mb: 1, fontWeight: 600 }}>
          快捷分类
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {PRESET_CATEGORIES.map((cat) => (
            <Box key={cat.label}>
              <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: 10, mb: 0.5, display: 'block' }}>
                {cat.label}
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                {cat.tags.map((tag) => (
                  <Chip
                    key={tag}
                    label={`#${tag}`}
                    size="small"
                    onClick={() => addTag(tag)}
                    variant={isAdded(tag) ? 'filled' : 'outlined'}
                    sx={{
                      fontSize: 11,
                      cursor: 'pointer',
                      borderColor: isAdded(tag) ? '#c8a456' : 'divider',
                      bgcolor: isAdded(tag) ? 'rgba(200,164,86,0.15)' : 'transparent',
                      color: isAdded(tag) ? '#c8a456' : 'text.secondary',
                      '&:hover': { borderColor: '#c8a456', bgcolor: 'rgba(200,164,86,0.08)' },
                    }}
                  />
                ))}
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
};

export default TagSuggestions;
