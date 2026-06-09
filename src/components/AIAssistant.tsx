import React, { useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  CircularProgress,
  Alert,
  Chip,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { ContentItem } from '../types/content';
import { useContentStore } from '../hooks/useContentStore';
import { generateContent, generateBothPlatforms, generateGuizangCard } from '../utils/aiUtils';

interface AIAssistantProps {
  item: ContentItem;
}

/** AI 辅助写作面板组件 — 深色主题 */
const AIAssistant: React.FC<AIAssistantProps> = ({ item }) => {
  const { aiSettings, updateContent } = useContentStore();
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const toHtml = (text: string) =>
    text
      .split('\n')
      .filter((line) => line.trim())
      .map((line) => `<p>${line}</p>`)
      .join('');

  /** 一键生成双平台内容 */
  const handleGenerateBoth = async () => {
    if (!prompt.trim()) return;
    if (!aiSettings.apiKey) {
      setError('请先在设置中配置 API Key 和 API Base URL');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { xhsContent, wechatContent } = await generateBothPlatforms(aiSettings, prompt.trim());
      updateContent(item.id, {
        xhsBody: toHtml(xhsContent),
        wechatBody: toHtml(wechatContent),
      });
      setPrompt('');
    } catch (err) {
      const message = err instanceof Error ? err.message : '生成失败，请重试';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  /** 仅生成小红书正文（替换） */
  const handleGenerateXhs = async () => {
    if (!prompt.trim()) return;
    if (!aiSettings.apiKey) {
      setError('请先在设置中配置 API Key 和 API Base URL');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await generateContent(aiSettings, prompt.trim(), 'note');
      updateContent(item.id, { xhsBody: toHtml(result) });
      setPrompt('');
    } catch (err) {
      const message = err instanceof Error ? err.message : '生成失败，请重试';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  /** 生成归藏卡片结构化内容（写入 xhsBody，供卡片解析） */
  const handleGenerateGuizang = async () => {
    if (!prompt.trim()) return;
    if (!aiSettings.apiKey) {
      setError('请先在设置中配置 API Key 和 API Base URL');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await generateGuizangCard(aiSettings, prompt.trim(), 'checklist');
      const lines = result.trim().split('\n').filter((l) => l.trim());
      const [titleLine, ...bodyLines] = lines;
      // 更新标题和 xhsBody（归藏卡片从 xhsBody 解析）
      const html = bodyLines.map((l) => `<p>${l}</p>`).join('');
      updateContent(item.id, {
        title: titleLine?.trim() || item.title,
        xhsBody: html,
      });
      setPrompt('');
    } catch (err) {
      const message = err instanceof Error ? err.message : '生成失败，请重试';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  /** 仅生成公众号正文（替换） */
  const handleGenerateWechat = async () => {
    if (!prompt.trim()) return;
    if (!aiSettings.apiKey) {
      setError('请先在设置中配置 API Key 和 API Base URL');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await generateContent(aiSettings, prompt.trim(), 'article');
      updateContent(item.id, { wechatBody: toHtml(result) });
      setPrompt('');
    } catch (err) {
      const message = err instanceof Error ? err.message : '生成失败，请重试';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const isConfigured = !!(aiSettings.apiKey && aiSettings.apiBaseUrl);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {!isConfigured && (
        <Alert severity="info" sx={{ py: 0, '& .MuiAlert-message': { fontSize: 12 } }}>
          请先在设置中配置 API Key 和 API Base URL
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ py: 0 }} onClose={() => setError('')}>
          <Typography variant="caption">{error}</Typography>
        </Alert>
      )}

      <TextField
        label="输入主题/关键词"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="例如：介绍一家隐藏在胡同里的咖啡馆"
        multiline
        minRows={3}
        maxRows={6}
        fullWidth
        InputProps={{ sx: { bgcolor: '#1e1e1e', color: '#e0e0e0' } }}
      />

      {/* 一键生成双平台 — 主要操作 */}
      <Button
        variant="contained"
        size="small"
        onClick={handleGenerateBoth}
        disabled={loading || !prompt.trim()}
        startIcon={loading ? <CircularProgress size={14} /> : <AutoAwesomeIcon />}
        fullWidth
        sx={{
          textTransform: 'none',
          bgcolor: '#bb86fc',
          fontWeight: 700,
          fontSize: 13,
          py: 0.8,
          '&:hover': { bgcolor: '#9b6fcc' },
        }}
      >
        {loading ? '生成中...' : '一键生成双平台'}
      </Button>

      {/* 单平台生成 */}
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button
          variant="outlined"
          size="small"
          onClick={handleGenerateXhs}
          disabled={loading || !prompt.trim()}
          sx={{
            flex: 1,
            textTransform: 'none',
            color: '#ff2442',
            borderColor: '#ff2442',
            fontSize: 12,
            '&:hover': { borderColor: '#ff2442', bgcolor: 'rgba(255,36,66,0.08)' },
          }}
        >
          仅小红书
        </Button>
        <Button
          variant="outlined"
          size="small"
          onClick={handleGenerateWechat}
          disabled={loading || !prompt.trim()}
          sx={{
            flex: 1,
            textTransform: 'none',
            color: '#07c160',
            borderColor: '#07c160',
            fontSize: 12,
            '&:hover': { borderColor: '#07c160', bgcolor: 'rgba(7,193,96,0.08)' },
          }}
        >
          仅公众号
        </Button>
      </Box>

      {/* 归藏卡片生成 */}
      <Button
        variant="outlined"
        size="small"
        onClick={handleGenerateGuizang}
        disabled={loading || !prompt.trim()}
        fullWidth
        sx={{
          textTransform: 'none',
          color: '#c8a456',
          borderColor: '#c8a456',
          fontSize: 12,
          py: 0.6,
          '&:hover': { borderColor: '#d4b56a', bgcolor: 'rgba(200,164,86,0.08)' },
        }}
      >
        生成归藏卡片内容（结构化清单）
      </Button>

      <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
        <Chip
          label={aiSettings.modelName || '未配置'}
          size="small"
          variant="outlined"
          sx={{ fontSize: 10, height: 20 }}
        />
        <Chip
          label={aiSettings.apiBaseUrl ? 'API 已配置' : 'API 未配置'}
          size="small"
          color={aiSettings.apiBaseUrl ? 'success' : 'default'}
          variant="outlined"
          sx={{ fontSize: 10, height: 20 }}
        />
      </Box>

      <Typography variant="caption" sx={{ color: '#666' }}>
        描述越具体，AI 生成的内容越贴合需求
      </Typography>
    </Box>
  );
};

export default AIAssistant;
