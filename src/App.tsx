import React, { useEffect } from 'react';
import {
  ThemeProvider,
  createTheme,
  CssBaseline,
  Snackbar,
  Alert,
} from '@mui/material';
import Layout from './components/Layout';
import { useContentStore } from './hooks/useContentStore';
import './styles/guizang-cards.css';

const FONT_FAMILY = [
  '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"',
  '"PingFang SC"', '"Hiragino Sans GB"', '"Microsoft YaHei"',
  '"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif',
].join(',');

function buildTheme(mode: 'dark' | 'light') {
  const isDark = mode === 'dark';
  return createTheme({
    palette: {
      mode,
      primary: { main: isDark ? '#bb86fc' : '#6200ee' },
      secondary: { main: '#03dac6' },
      error: { main: '#ff2442' },
      success: { main: '#07c160' },
      background: {
        default: isDark ? '#121212' : '#f5f5f5',
        paper: isDark ? '#1e1e1e' : '#ffffff',
      },
      text: {
        primary: isDark ? '#e0e0e0' : '#1a1a1a',
        secondary: isDark ? '#999' : '#666',
      },
    },
    typography: { fontFamily: FONT_FAMILY },
    components: {
      MuiButton: { styleOverrides: { root: { textTransform: 'none' } } },
      MuiTextField: { defaultProps: { variant: 'outlined', size: 'small' } },
      MuiDialog: {
        styleOverrides: {
          paper: {
            backgroundColor: isDark ? '#1e1e1e' : '#ffffff',
            border: `1px solid ${isDark ? '#333' : '#e0e0e0'}`,
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: { backgroundColor: isDark ? '#1a1a1a' : '#fafafa' },
        },
      },
    },
  });
}

/** 主应用组件 */
const App: React.FC = () => {
  const themeMode = useContentStore((s) => s.themeMode);
  const theme = React.useMemo(() => buildTheme(themeMode), [themeMode]);

  // 同步 data-theme 到 body，驱动 CSS 变量切换
  React.useEffect(() => {
    document.body.setAttribute('data-theme', themeMode);
  }, [themeMode]);

  const [snackbar, setSnackbar] = React.useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info' | 'warning';
  }>({
    open: false,
    message: '',
    severity: 'info',
  });

  /** 监听公众号发布事件 */
  useEffect(() => {
    const handlePublishToWechat = async (event: Event) => {
      const customEvent = event as CustomEvent;
      const { itemId } = customEvent.detail || {};
      const { contents, wechatSettings } = useContentStore.getState();
      const item = contents.find((c) => c.id === itemId);

      if (!item) {
        setSnackbar({ open: true, message: '未找到对应内容', severity: 'error' });
        return;
      }

      if (!item.targetPlatforms.includes('wechat')) {
        setSnackbar({ open: true, message: '该内容的目标平台不包含公众号', severity: 'warning' });
        return;
      }

      if (!wechatSettings.appId || !wechatSettings.appSecret) {
        setSnackbar({ open: true, message: '请先在设置中填写微信公众号 AppID 和 AppSecret', severity: 'warning' });
        return;
      }

      setSnackbar({ open: true, message: '正在发布到公众号草稿箱...', severity: 'info' });

      try {
        const response = await fetch('/api/wechat/draft', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: item.title || '无标题',
            content: item.wechatBody || item.body || '',
            appId: wechatSettings.appId,
            appSecret: wechatSettings.appSecret,
          }),
        });

        if (!response.ok) {
          const err = await response.json().catch(() => ({ message: '发布失败' }));
          throw new Error(err.message || `服务器错误 ${response.status}`);
        }

        setSnackbar({ open: true, message: '已成功发布到公众号草稿箱！', severity: 'success' });
      } catch (err) {
        const message = err instanceof Error ? err.message : '发布失败';
        setSnackbar({ open: true, message, severity: 'error' });
      }
    };

    window.addEventListener('publish-to-wechat', handlePublishToWechat);
    return () => window.removeEventListener('publish-to-wechat', handlePublishToWechat);
  }, []);

  /** 监听小红书发布事件（提示手动发布） */
  useEffect(() => {
    const handlePublishToXhs = () => {
      setSnackbar({ open: true, message: '请使用"复制文本"或"截图导出"手动发布到小红书', severity: 'info' });
    };
    window.addEventListener('publish-to-xhs', handlePublishToXhs);
    return () => window.removeEventListener('publish-to-xhs', handlePublishToXhs);
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Layout />
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
};


export default App;
