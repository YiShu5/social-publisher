import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  Alert,
  Divider,
} from '@mui/material';
import { useContentStore } from '../hooks/useContentStore';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

/** 设置弹窗组件 — 深色主题 */
const SettingsDialog: React.FC<SettingsDialogProps> = ({ open, onClose }) => {
  const { aiSettings, updateAISettings, wechatSettings, updateWechatSettings } = useContentStore();
  const [localAI, setLocalAI] = useState({ ...aiSettings });
  const [localWechat, setLocalWechat] = useState({ ...wechatSettings });
  const [saved, setSaved] = useState(false);

  /** 打开时同步设置 */
  React.useEffect(() => {
    if (open) {
      setLocalAI({ ...aiSettings });
      setLocalWechat({ ...wechatSettings });
      setSaved(false);
    }
  }, [open, aiSettings, wechatSettings]);

  /** 保存设置 */
  const handleSave = () => {
    updateAISettings(localAI);
    updateWechatSettings(localWechat);
    setSaved(true);
    setTimeout(() => {
      onClose();
    }, 800);
  };

  const fieldProps = {
    InputProps: { sx: { bgcolor: '#1e1e1e', color: '#e0e0e0' } },
    FormHelperTextProps: { sx: { color: '#666' } },
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ color: '#e0e0e0', fontSize: 16 }}>设置</DialogTitle>
      <DialogContent>
        {saved && (
          <Alert severity="success" sx={{ mb: 2 }}>
            设置已保存
          </Alert>
        )}

        {/* AI 配置 */}
        <Typography variant="subtitle2" sx={{ mb: 2, color: '#888' }}>
          AI 写作助手（OpenAI 兼容 API）
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="API Key"
            type="password"
            value={localAI.apiKey}
            onChange={(e) => setLocalAI({ ...localAI, apiKey: e.target.value })}
            placeholder="sk-..."
            fullWidth
            helperText="你的 API 密钥，仅存本地"
            {...fieldProps}
          />
          <TextField
            label="API Base URL"
            value={localAI.apiBaseUrl}
            onChange={(e) => setLocalAI({ ...localAI, apiBaseUrl: e.target.value })}
            placeholder="https://api.openai.com/v1"
            fullWidth
            helperText="OpenAI 兼容地址，可替换为国内代理"
            {...fieldProps}
          />
          <TextField
            label="模型名称"
            value={localAI.modelName}
            onChange={(e) => setLocalAI({ ...localAI, modelName: e.target.value })}
            placeholder="gpt-3.5-turbo"
            fullWidth
            helperText="如 gpt-4o、gpt-3.5-turbo 等"
            {...fieldProps}
          />
        </Box>

        <Divider sx={{ my: 3, borderColor: '#333' }} />

        {/* 微信公众号配置 */}
        <Typography variant="subtitle2" sx={{ mb: 2, color: '#888' }}>
          微信公众号（草稿箱发布）
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="AppID"
            value={localWechat.appId}
            onChange={(e) => setLocalWechat({ ...localWechat, appId: e.target.value })}
            placeholder="wx..."
            fullWidth
            helperText="公众号后台 → 设置 → 公众号设置 → AppID"
            {...fieldProps}
          />
          <TextField
            label="AppSecret"
            type="password"
            value={localWechat.appSecret}
            onChange={(e) => setLocalWechat({ ...localWechat, appSecret: e.target.value })}
            placeholder="..."
            fullWidth
            helperText="AppSecret，仅存本地，通过本地后端服务调用微信 API"
            {...fieldProps}
          />
        </Box>

        <Alert severity="info" sx={{ mt: 2 }}>
          <Typography variant="caption">
            所有配置仅存储在浏览器本地（localStorage）。微信发布需同时启动本地后端服务（<code>node server/index.js</code>）。
          </Typography>
        </Alert>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} size="small" sx={{ textTransform: 'none', color: '#888' }}>
          取消
        </Button>
        <Button onClick={handleSave} variant="contained" size="small" sx={{ textTransform: 'none' }}>
          保存
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SettingsDialog;
