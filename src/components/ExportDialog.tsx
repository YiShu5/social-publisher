import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  TextField,
  IconButton,
  Snackbar,
  Alert,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { ContentItem, ExportFormat } from '../types/content';
import { formatContentForExport } from '../utils/exportUtils';

interface ExportDialogProps {
  open: boolean;
  onClose: () => void;
  item: ContentItem | null;
  format: ExportFormat;
}

/** 导出文本弹窗组件 — 深色主题 */
const ExportDialog: React.FC<ExportDialogProps> = ({ open, onClose, item, format }) => {
  const [copied, setCopied] = useState(false);
  const [exportedText, setExportedText] = useState('');

  useEffect(() => {
    if (item && open) {
      setExportedText(formatContentForExport(item, format));
    }
  }, [item, format, open]);

  /** 复制到剪贴板 */
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = exportedText;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatLabel = format === 'xhs' ? '小红书' : '公众号';

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ color: '#e0e0e0', fontSize: 16 }}>
          导出{formatLabel}格式文本
          <IconButton
            onClick={handleCopy}
            sx={{ position: 'absolute', right: 48, top: 8, color: '#888' }}
            title="复制到剪贴板"
          >
            <ContentCopyIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {item ? (
            <Box>
              <Typography variant="caption" sx={{ mb: 1, display: 'block', color: '#888' }}>
                {formatLabel}格式 · 点击右上角复制按钮复制文本
              </Typography>
              <TextField
                multiline
                fullWidth
                value={exportedText}
                minRows={8}
                maxRows={20}
                InputProps={{
                  readOnly: true,
                  sx: {
                    fontFamily: 'monospace',
                    fontSize: 13,
                    bgcolor: '#1e1e1e',
                    color: '#e0e0e0',
                  },
                }}
              />
            </Box>
          ) : (
            <Typography sx={{ color: '#888' }}>无内容可导出</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCopy} variant="contained" size="small" sx={{ textTransform: 'none' }}>
            复制文本
          </Button>
          <Button onClick={onClose} size="small" sx={{ textTransform: 'none', color: '#888' }}>
            关闭
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={copied}
        autoHideDuration={2000}
        onClose={() => setCopied(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" sx={{ width: '100%' }}>
          已复制到剪贴板
        </Alert>
      </Snackbar>
    </>
  );
};

export default ExportDialog;
