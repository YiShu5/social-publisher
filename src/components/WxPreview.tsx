import React, { useRef } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Divider,
  Button,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import PublishIcon from '@mui/icons-material/Publish';
import { ContentItem } from '../types/content';
import { exportAsImage, formatContentForExport } from '../utils/exportUtils';

interface WxPreviewProps {
  item: ContentItem;
}

/** 公众号风格预览组件 — 深色主题 */
const WxPreview: React.FC<WxPreviewProps> = ({ item }) => {
  const previewRef = useRef<HTMLDivElement>(null);

  /** 导出为图片 */
  const handleExportImage = async () => {
    if (previewRef.current) {
      await exportAsImage(previewRef.current, `公众号-${item.title || '无标题'}.png`);
    }
  };

  /** 复制文本 */
  const handleCopyText = async () => {
    try {
      const text = formatContentForExport(item, 'wechat');
      await navigator.clipboard.writeText(text);
    } catch {
      const text = formatContentForExport(item, 'wechat');
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }
  };

  /** 发布到公众号 */
  const handlePublishToWechat = () => {
    window.dispatchEvent(new CustomEvent('publish-to-wechat', { detail: { itemId: item.id } }));
  };

  /** 格式化日期 */
  const formatDate = (isoDate: string): string => {
    if (!isoDate) return '';
    const date = new Date(isoDate);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  };

  return (
    <Box>
      {/* 操作按钮栏 */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5, mb: 1.5 }}>
        <IconButton onClick={handleCopyText} title="复制文本" size="small" sx={{ color: '#888' }}>
          <ContentCopyIcon fontSize="small" />
        </IconButton>
        <IconButton onClick={handleExportImage} title="导出为图片" size="small" sx={{ color: '#888' }}>
          <DownloadIcon fontSize="small" />
        </IconButton>
        <Button
          variant="contained"
          size="small"
          startIcon={<PublishIcon sx={{ fontSize: 14 }} />}
          onClick={handlePublishToWechat}
          sx={{
            bgcolor: '#07c160',
            '&:hover': { bgcolor: '#06ad56' },
            textTransform: 'none',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          发布到公众号
        </Button>
      </Box>

      {/* 公众号风格卡片 — 保持白底 */}
      <Box
        ref={previewRef}
        sx={{
          width: 420,
          bgcolor: '#fff',
          borderRadius: 1,
          overflow: 'hidden',
          border: '1px solid #2a2a2a',
        }}
      >
        {/* 封面图 */}
        {item.images.length > 0 && (
          <Box
            component="img"
            src={item.images[0].base64}
            alt={item.images[0].name}
            sx={{ width: '100%', height: 220, objectFit: 'cover' }}
          />
        )}

        <Box sx={{ px: 3, py: 2.5 }}>
          {/* 标题 */}
          <Typography
            variant="h5"
            sx={{ fontWeight: 700, fontSize: 22, lineHeight: 1.4, color: '#1a1a1a', mb: 1.5 }}
          >
            {item.title || '无标题'}
          </Typography>

          {/* 日期和作者 */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                bgcolor: '#07c160',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontSize: 14,
                fontWeight: 700,
              }}
            >
              作
            </Box>
            <Box>
              <Typography variant="body2" sx={{ fontSize: 14, color: '#576b95', fontWeight: 500 }}>
                内容创作者
              </Typography>
              <Typography variant="caption" sx={{ color: '#999', fontSize: 12 }}>
                {item.scheduledDate ? formatDate(item.scheduledDate) : formatDate(item.createdAt)}
              </Typography>
            </Box>
          </Box>

          <Divider sx={{ mb: 2 }} />

          {/* 正文 */}
          <Box
            className="wx-article-content"
            sx={{
              color: '#333',
              fontSize: 15,
              lineHeight: 1.8,
              '& p': { mb: 1.2 },
              '& br': { display: 'block', content: '""', marginTop: '0.5em' },
              minHeight: 200,
            }}
            dangerouslySetInnerHTML={{
              __html: item.wechatBody || '<p style="color:#999">暂无正文内容</p>',
            }}
          />

          {/* 底部标签 */}
          {item.tags.length > 0 && (
            <Box sx={{ mt: 3, pt: 2, borderTop: '1px solid #eee' }}>
              {item.tags.map((tag, index) => (
                <Typography
                  key={index}
                  component="span"
                  sx={{
                    display: 'inline-block',
                    bgcolor: '#f5f5f5',
                    color: '#576b95',
                    borderRadius: 1,
                    px: 1.5,
                    py: 0.3,
                    fontSize: 12,
                    mr: 1,
                    mb: 0.5,
                  }}
                >
                  #{tag.replace(/^#/, '')}
                </Typography>
              ))}
            </Box>
          )}

          {/* 阅读数模拟 */}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3, pt: 1.5 }}>
            <Typography variant="caption" sx={{ color: '#999' }}>
              阅读 0 · 在看 0
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default WxPreview;
