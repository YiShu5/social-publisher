import React from 'react';
import {
  Button,
  Box,
  Typography,
  Chip,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  IconButton,
  Collapse,
  Tabs,
  Tab,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import NoteIcon from '@mui/icons-material/Note';
import ArticleIcon from '@mui/icons-material/Article';
import SettingsIcon from '@mui/icons-material/Settings';
import ImportExportIcon from '@mui/icons-material/ImportExport';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import AddIcon from '@mui/icons-material/Add';
import ListAltIcon from '@mui/icons-material/ListAlt';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import { ContentItem, ContentStatus } from '../types/content';
import { useContentStore } from '../hooks/useContentStore';
import { exportToJson, importFromJson } from '../utils/exportUtils';
import ContentEditor from './ContentEditor';
import XhsPreview from './XhsPreview';
import WxPreview from './WxPreview';
import ExportDialog from './ExportDialog';
import AIAssistant from './AIAssistant';
import SettingsDialog from './SettingsDialog';
import GuizangCardGenerator from './GuizangCardGenerator';
import TagSuggestions from './TagSuggestions';

/** 状态标签颜色 */
const statusColorMap: Record<ContentStatus, 'default' | 'warning' | 'success'> = {
  draft: 'default',
  pending: 'warning',
  published: 'success',
};

/** 状态标签文字 */
const statusLabelMap: Record<ContentStatus, string> = {
  draft: '草稿',
  pending: '待发',
  published: '已发',
};

/** 主布局组件 — 左右分栏深色主题 */
const Layout: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const {
    contents,
    selectedId,
    filter,
    createContent,
    selectContent,
    deleteContent,
    setFilter,
    settingsOpen,
    setSettingsOpen,
    aiPanelOpen,
    setAIPanelOpen,
    importContents,
    themeMode,
    setThemeMode,
  } = useContentStore();

  const [listCollapsed, setListCollapsed] = React.useState(false);
  const [rightTab, setRightTab] = React.useState<'xhs' | 'wechat' | 'ai' | 'guizang' | 'tags'>('xhs');
  const [exportDialogOpen, setExportDialogOpen] = React.useState(false);
  const [exportFormat, setExportFormat] = React.useState<'xhs' | 'wechat'>('xhs');

  const selectedContent = contents.find((item) => item.id === selectedId);

  /** 过滤后的内容列表 */
  const filteredContents = React.useMemo(() => {
    if (filter.status === 'all') return contents;
    return contents.filter((item) => item.status === filter.status);
  }, [contents, filter.status]);

  /** 新建图文笔记 */
  const handleCreateNote = () => createContent('note');

  /** 新建长文章 */
  const handleCreateArticle = () => createContent('article');

  /** 导入数据 */
  const handleImport = async () => {
    try {
      const data = await importFromJson();
      importContents(data);
    } catch (err) {
      console.error('导入失败:', err);
    }
  };

  /** 导出数据 */
  const handleExport = () => exportToJson(contents);

  /** 导出文本 */
  const handleExportText = (format: 'xhs' | 'wechat') => {
    setExportFormat(format);
    setExportDialogOpen(true);
  };

  /** 删除内容 */
  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteContent(id);
  };

  /** 右侧 Tab 切换 */
  const handleRightTabChange = (_e: React.SyntheticEvent, newValue: 'xhs' | 'wechat' | 'ai' | 'guizang' | 'tags') => {
    setRightTab(newValue);
  };

  /** 渲染内容列表项 */
  const renderListItem = (item: ContentItem) => (
    <ListItem
      key={item.id}
      disablePadding
      secondaryAction={
        <IconButton
          edge="end"
          size="small"
          onClick={(e) => handleDelete(item.id, e)}
          sx={{ color: '#666' }}
        >
          <DeleteOutlineIcon sx={{ fontSize: 14 }} />
        </IconButton>
      }
      sx={{ mb: 0.5 }}
    >
      <ListItemButton
        selected={item.id === selectedId}
        onClick={() => selectContent(item.id)}
        sx={{
          borderRadius: 1,
          py: 0.5,
          '&.Mui-selected': {
            bgcolor: 'rgba(187,134,252,0.12)',
            '&:hover': { bgcolor: 'rgba(187,134,252,0.18)' },
          },
        }}
      >
        <ListItemIcon sx={{ minWidth: 28 }}>
          {item.contentType === 'note' ? (
            <NoteIcon sx={{ fontSize: 16, color: '#ff2442' }} />
          ) : (
            <ArticleIcon sx={{ fontSize: 16, color: '#07c160' }} />
          )}
        </ListItemIcon>
        <ListItemText
          primary={
            <Typography variant="body2" noWrap sx={{ fontSize: 13, color: '#e0e0e0' }}>
              {item.title || '无标题'}
            </Typography>
          }
          secondary={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.25 }}>
              <Chip
                label={statusLabelMap[item.status]}
                color={statusColorMap[item.status]}
                size="small"
                variant="outlined"
                sx={{ height: 16, fontSize: 9 }}
              />
              {item.scheduledDate && (
                <Typography variant="caption" sx={{ color: '#666', fontSize: 10, display: 'flex', alignItems: 'center', gap: 0.25 }}>
                  <CalendarTodayIcon sx={{ fontSize: 9 }} />
                  {item.scheduledDate.slice(0, 10)}
                </Typography>
              )}
            </Box>
          }
        />
      </ListItemButton>
    </ListItem>
  );

  return (
    <Box sx={{ display: 'flex', height: '100vh', bgcolor: 'background.default' }}>
      {/* ========== 左侧输入区 (35-40%) ========== */}
      <Box
        sx={{
          width: isMobile ? '100%' : '38%',
          minWidth: isMobile ? '100%' : 340,
          maxWidth: isMobile ? '100%' : 480,
          display: 'flex',
          flexDirection: 'column',
          borderRight: 1, borderColor: 'divider',
          overflow: 'hidden',
          bgcolor: 'background.default',
        }}
      >
        {/* 顶部工具栏 */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            px: 1.5,
            py: 0.75,
            borderBottom: 1, borderColor: 'divider',
            bgcolor: 'background.paper',
            flexShrink: 0,
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', mr: 1, fontSize: 14 }}>
            社交媒体编排
          </Typography>
          <Button
            size="small"
            startIcon={<AddIcon />}
            onClick={handleCreateNote}
            sx={{ color: '#ff2442', fontSize: 12, minWidth: 0, px: 1 }}
          >
            笔记
          </Button>
          <Button
            size="small"
            startIcon={<AddIcon />}
            onClick={handleCreateArticle}
            sx={{ color: '#07c160', fontSize: 12, minWidth: 0, px: 1 }}
          >
            文章
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          <IconButton
            size="small"
            onClick={() => setListCollapsed(!listCollapsed)}
            title={listCollapsed ? '展开列表' : '收起列表'}
            sx={{ color: '#888' }}
          >
            <ListAltIcon sx={{ fontSize: 16 }} />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => setAIPanelOpen(!aiPanelOpen)}
            title="AI 助手"
            sx={{ color: aiPanelOpen ? '#bb86fc' : '#888' }}
          >
            <SmartToyIcon sx={{ fontSize: 16 }} />
          </IconButton>
          <IconButton size="small" onClick={handleImport} title="导入 JSON" sx={{ color: '#888' }}>
            <FileDownloadIcon sx={{ fontSize: 16 }} />
          </IconButton>
          <IconButton size="small" onClick={handleExport} title="导出 JSON" sx={{ color: '#888' }}>
            <ImportExportIcon sx={{ fontSize: 16 }} />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')}
            title={themeMode === 'dark' ? '切换到浅色模式' : '切换到深色模式'}
            sx={{ color: '#888' }}
          >
            {themeMode === 'dark'
              ? <LightModeIcon sx={{ fontSize: 16 }} />
              : <DarkModeIcon sx={{ fontSize: 16 }} />}
          </IconButton>
          <IconButton size="small" onClick={() => setSettingsOpen(true)} title="设置" sx={{ color: '#888' }}>
            <SettingsIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>

        {/* 内容列表（可折叠） */}
        <Collapse in={!listCollapsed}>
          <Box sx={{ px: 1.5, pt: 1, pb: 0.5, borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
              {(['all', 'draft', 'pending', 'published'] as const).map((s) => (
                <Chip
                  key={s}
                  label={s === 'all' ? '全部' : statusLabelMap[s]}
                  size="small"
                  variant={filter.status === s ? 'filled' : 'outlined'}
                  color={s === 'all' ? 'primary' : statusColorMap[s]}
                  onClick={() => setFilter({ status: s })}
                  sx={{ fontSize: 10, height: 22 }}
                />
              ))}
            </Box>
          </Box>
          <List dense sx={{ overflow: 'auto', maxHeight: 180, px: 0.5, py: 0.5, bgcolor: 'background.default' }}>
            {filteredContents.length === 0 ? (
              <Box sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="caption" sx={{ color: '#666' }}>
                  暂无内容，点击上方按钮新建
                </Typography>
              </Box>
            ) : (
              filteredContents.map(renderListItem)
            )}
          </List>
        </Collapse>

        {/* 编辑表单 */}
        <Box sx={{ flexGrow: 1, overflow: 'auto', px: 2, py: 2, bgcolor: 'background.default' }}>
          {selectedContent ? (
            <>
              {/* AI 辅助写作 - 置顶可折叠面板 */}
              <Box
                sx={{
                  mb: 2,
                  border: 1, borderColor: 'divider',
                  borderRadius: 1,
                  overflow: 'hidden',
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 1.5,
                    py: 0.75,
                    cursor: 'pointer',
                    bgcolor: aiPanelOpen ? 'rgba(187,134,252,0.08)' : 'transparent',
                    '&:hover': { bgcolor: 'rgba(187,134,252,0.08)' },
                  }}
                  onClick={() => setAIPanelOpen(!aiPanelOpen)}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <SmartToyIcon sx={{ fontSize: 14, color: '#bb86fc' }} />
                    <Typography variant="body2" fontWeight={600} sx={{ fontSize: 12, color: '#bb86fc' }}>
                      AI 辅助写作
                    </Typography>
                  </Box>
                  {aiPanelOpen ? <ExpandLessIcon sx={{ fontSize: 16, color: '#888' }} /> : <ExpandMoreIcon sx={{ fontSize: 16, color: '#888' }} />}
                </Box>
                <Collapse in={aiPanelOpen}>
                  <Box sx={{ px: 1.5, pb: 1.5 }}>
                    <AIAssistant item={selectedContent} />
                  </Box>
                </Collapse>
              </Box>

              <ContentEditor item={selectedContent} />
            </>
          ) : (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                color: '#555',
              }}
            >
              <Typography sx={{ fontSize: 32, mb: 1 }}></Typography>
              <Typography variant="body2">选择或新建一个内容开始编辑</Typography>
            </Box>
          )}
        </Box>
      </Box>

      {/* ========== 右侧输出区 (60-65%) ========== */}
      {!isMobile && (
        <Box
          sx={{
            flexGrow: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            bgcolor: 'background.default',
          }}
        >
          {selectedContent ? (
            <>
              {/* 右侧顶部 Tab */}
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  borderBottom: 1, borderColor: 'divider',
                  bgcolor: 'background.paper',
                  flexShrink: 0,
                }}
              >
                <Tabs
                  value={rightTab}
                  onChange={handleRightTabChange}
                  sx={{
                    minHeight: 36,
                    '& .MuiTab-root': {
                      minHeight: 36,
                      py: 0,
                      fontSize: 13,
                      textTransform: 'none',
                      minWidth: 80,
                    },
                    '& .MuiTabs-indicator': {
                      height: 2,
                    },
                  }}
                >
                  <Tab
                    label="小红书预览"
                    value="xhs"
                    sx={{ color: rightTab === 'xhs' ? '#ff2442' : '#888' }}
                  />
                  <Tab
                    label="公众号预览"
                    value="wechat"
                    sx={{ color: rightTab === 'wechat' ? '#07c160' : '#888' }}
                  />
                  <Tab
                    label="AI 生成"
                    value="ai"
                    sx={{ color: rightTab === 'ai' ? '#bb86fc' : '#888' }}
                  />
                  <Tab
                    label="归藏卡片"
                    value="guizang"
                    sx={{ color: rightTab === 'guizang' ? '#c8a456' : '#888' }}
                  />
                  <Tab
                    label="话题标签"
                    value="tags"
                    sx={{ color: rightTab === 'tags' ? '#ff2442' : '#888' }}
                  />
                </Tabs>
                {/* 操作按钮 */}
                <Box sx={{ ml: 'auto', mr: 1.5, display: 'flex', gap: 0.5 }}>
                  {(rightTab === 'xhs' || rightTab === 'wechat') && (
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => handleExportText(rightTab as 'xhs' | 'wechat')}
                      sx={{ fontSize: 11, borderColor: '#444', color: '#bbb', '&:hover': { borderColor: '#666' } }}
                    >
                      导出文本
                    </Button>
                  )}
                </Box>
              </Box>

              {/* 预览内容区 */}
              <Box sx={{
                flexGrow: 1,
                overflow: rightTab === 'guizang' ? 'hidden' : 'auto',
                p: (rightTab === 'guizang' || rightTab === 'tags') ? 0 : 2,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'flex-start',
              }}>
                {rightTab === 'xhs' && <XhsPreview item={selectedContent} />}
                {rightTab === 'wechat' && <WxPreview item={selectedContent} />}
                {rightTab === 'ai' && <AIAssistant item={selectedContent} />}
                {rightTab === 'guizang' && <GuizangCardGenerator item={selectedContent} />}
                {rightTab === 'tags' && <TagSuggestions item={selectedContent} />}
              </Box>
            </>
          ) : (
            <Box
              sx={{
                flexGrow: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#555',
              }}
            >
              <Typography sx={{ fontSize: 40, mb: 1 }}></Typography>
              <Typography variant="body1">选择内容查看预览</Typography>
            </Box>
          )}
        </Box>
      )}

      {/* 设置弹窗 */}
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* 导出文本弹窗 */}
      <ExportDialog
        open={exportDialogOpen}
        onClose={() => setExportDialogOpen(false)}
        item={selectedContent || null}
        format={exportFormat}
      />
    </Box>
  );
};

export default Layout;
