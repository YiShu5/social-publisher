import React, { useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  Chip,
  IconButton,
} from '@mui/material';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import DownloadIcon from '@mui/icons-material/Download';
import PublishIcon from '@mui/icons-material/Publish';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { ContentItem } from '../types/content';
import { exportAsImage, formatContentForExport } from '../utils/exportUtils';

interface XhsPreviewProps {
  item: ContentItem;
}

/** 小红书风格预览组件 — 深色主题 */
const XhsPreview: React.FC<XhsPreviewProps> = ({ item }) => {
  const previewRef = useRef<HTMLDivElement>(null);

  /** 导出为图片 */
  const handleExportImage = async () => {
    if (previewRef.current) {
      await exportAsImage(previewRef.current, `小红书-${item.title || '无标题'}.png`);
    }
  };

  /** 发布到小红书 */
  const handlePublishToXhs = () => {
    window.dispatchEvent(new CustomEvent('publish-to-xhs', { detail: { itemId: item.id } }));
  };

  /** 复制文本 */
  const handleCopyText = async () => {
    try {
      const text = formatContentForExport(item, 'xhs');
      await navigator.clipboard.writeText(text);
    } catch {
      // 降级方案
      const text = formatContentForExport(item, 'xhs');
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }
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
          onClick={handlePublishToXhs}
          sx={{
            bgcolor: '#ff2442',
            '&:hover': { bgcolor: '#e01f3b' },
            textTransform: 'none',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          发布到小红书
        </Button>
      </Box>

      {/* 小红书风格卡片 — 保持白底以便截图 */}
      <Box
        ref={previewRef}
        sx={{
          width: 375,
          bgcolor: '#fff',
          borderRadius: 2,
          overflow: 'hidden',
          border: '1px solid #2a2a2a',
        }}
      >
        {/* 图片区域 */}
        {item.images.length > 0 ? (
          <Box sx={{ position: 'relative', width: '100%', height: 420, overflow: 'hidden', bgcolor: '#f5f5f5' }}>
            <Box
              sx={{
                display: 'flex',
                overflowX: 'auto',
                scrollSnapType: 'x mandatory',
                height: '100%',
                '&::-webkit-scrollbar': { display: 'none' },
              }}
            >
              {item.images.map((img) => (
                <Box
                  key={img.id}
                  component="img"
                  src={img.base64}
                  alt={img.name}
                  sx={{ minWidth: '100%', height: '100%', objectFit: 'cover', scrollSnapAlign: 'start' }}
                />
              ))}
            </Box>
            {item.images.length > 1 && (
              <Box
                sx={{
                  position: 'absolute',
                  bottom: 10,
                  right: 10,
                  bgcolor: 'rgba(0,0,0,0.5)',
                  color: '#fff',
                  borderRadius: '10px',
                  px: 1,
                  py: 0.25,
                  fontSize: 12,
                }}
              >
                1/{item.images.length}
              </Box>
            )}
          </Box>
        ) : (
          <Box
            sx={{
              width: '100%',
              height: 200,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: '#f5f5f5',
              color: '#ccc',
            }}
          >
            <PhotoCameraIcon sx={{ fontSize: 48 }} />
          </Box>
        )}

        {/* 内容区域 */}
        <Box sx={{ p: 2 }}>
          {item.title && (
            <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
                fontSize: 16,
                lineHeight: 1.5,
                mb: 1,
                color: '#333',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {item.title}
            </Typography>
          )}

          {item.xhsBody && (
            <Typography
              variant="body2"
              sx={{
                color: '#333',
                fontSize: 14,
                lineHeight: 1.8,
                mb: 1,
                display: '-webkit-box',
                WebkitLineClamp: 6,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                '& br': { display: 'block', content: '""', marginTop: '0.5em' },
              }}
              dangerouslySetInnerHTML={{ __html: item.xhsBody }}
            />
          )}

          {item.tags.length > 0 && (
            <Box sx={{ mt: 1 }}>
              {item.tags.map((tag, index) => (
                <Chip
                  key={index}
                  label={tag.startsWith('#') ? tag : `#${tag}`}
                  size="small"
                  sx={{
                    bgcolor: '#fff0f0',
                    color: '#ff2442',
                    mr: 0.5,
                    mb: 0.5,
                    fontSize: 12,
                    '& .MuiChip-label': { px: 1 },
                  }}
                />
              ))}
            </Box>
          )}

          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mt: 2,
              pt: 1.5,
              borderTop: '1px solid #f0f0f0',
            }}
          >
            <Typography variant="caption" sx={{ color: '#999' }}>
              {item.scheduledDate ? item.scheduledDate.slice(0, 10) : '未设置排期'}
            </Typography>
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              {item.targetPlatforms.includes('xhs') && (
                <Typography variant="caption" sx={{ color: '#ff2442' }}>小红书</Typography>
              )}
              {item.targetPlatforms.includes('wechat') && (
                <Typography variant="caption" sx={{ color: '#07c160' }}>公众号</Typography>
              )}
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default XhsPreview;
