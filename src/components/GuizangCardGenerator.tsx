import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  Button, Box, Typography, ToggleButton, ToggleButtonGroup, Chip,
  Snackbar, Alert, CircularProgress, Tooltip,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ShuffleIcon from '@mui/icons-material/Shuffle';
import html2canvas from 'html2canvas';
import { ContentItem } from '../types/content';
import { useContentStore } from '../hooks/useContentStore';
import { generateGuizangCard } from '../utils/aiUtils';

type StyleMode = 'editorial' | 'swiss';
type PageType = 'xhs' | 'square' | 'wide';
type LayoutRecipe = 'M01' | 'M05' | 'M06' | 'M14' | 'M15' | 'S01' | 'S02' | 'S06' | 'S10' | 'S11';

const EDITORIAL_THEMES = [
  { value: 'ink-classic',      label: '经典墨色', color: '#f3f0e8' },
  { value: 'indigo-porcelain', label: '靛青瓷',   color: '#f2f4f5' },
  { value: 'forest-ink',       label: '森林墨',   color: '#f5f1e8' },
  { value: 'kraft-paper',      label: '牛皮纸',   color: '#eedfc7' },
  { value: 'dune',             label: '沙丘',     color: '#f0e6d2' },
  { value: 'midnight-ink',     label: '午夜墨',   color: '#0e0d0c' },
];

const SWISS_ACCENTS = [
  { value: 'ikb',           label: 'IKB 蓝',  color: '#002FA7' },
  { value: 'lemon-yellow',  label: '柠檬黄',  color: '#FFD500' },
  { value: 'lemon-green',   label: '柠檬绿',  color: '#C5E803' },
  { value: 'safety-orange', label: '安全橙',  color: '#FF6B35' },
];

const PAGE_TYPES: { value: PageType; label: string; desc: string }[] = [
  { value: 'xhs',    label: '3:4',  desc: '小红书' },
  { value: 'square', label: '1:1',  desc: '方封面' },
  { value: 'wide',   label: '21:9', desc: '公众号' },
];

const EDITORIAL_LAYOUTS: { value: LayoutRecipe; label: string; aiHint: 'cover' | 'checklist' | 'pipeline' | 'quote' | 'chart' }[] = [
  { value: 'M01', label: '封面 M01',   aiHint: 'cover' },
  { value: 'M05', label: '清单 M05',   aiHint: 'checklist' },
  { value: 'M06', label: '大引言 M06', aiHint: 'quote' },
  { value: 'M14', label: '流水线 M14', aiHint: 'pipeline' },
  { value: 'M15', label: '对比 M15',   aiHint: 'checklist' },
];

const SWISS_LAYOUTS: { value: LayoutRecipe; label: string; aiHint: 'cover' | 'checklist' | 'pipeline' | 'quote' | 'chart' }[] = [
  { value: 'S01', label: '封面 S01',     aiHint: 'cover' },
  { value: 'S02', label: '数字英雄 S02', aiHint: 'chart' },
  { value: 'S06', label: 'KPI S06',      aiHint: 'chart' },
  { value: 'S10', label: '条形图 S10',   aiHint: 'chart' },
  { value: 'S11', label: '清单 S11',     aiHint: 'checklist' },
];

const POSTER_SIZES: Record<PageType, { width: number; height: number }> = {
  xhs:    { width: 1080, height: 1440 },
  square: { width: 1080, height: 1080 },
  wide:   { width: 2100, height: 900 },
};

/* ── helpers ── */

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function extractSentences(html: string, count = 2): string {
  const plain = stripHtml(html);
  const sentences = plain.split(/[。！？\n]+/).filter((s) => s.trim().length > 0);
  return sentences.slice(0, count).join('。') + (sentences.length > count ? '。' : '');
}

function extractPoints(html: string): string[] {
  const plain = stripHtml(html);
  return plain
    .split(/\n+/)
    .map((l) => l.replace(/^[\s\-•*\d.、]+/, '').trim())
    .filter((l) => l.length > 0);
}

function extractLongestSentence(html: string): string {
  const plain = stripHtml(html);
  const sentences = plain.split(/[。！？\n]+/).filter((s) => s.trim().length > 0);
  return sentences.reduce((a, b) => (a.length >= b.length ? a : b), sentences[0] || '');
}

function body(item: ContentItem): string {
  return item.xhsBody || item.wechatBody || item.body || '';
}

/* ─────────────────────────────────────────────────────────
   Editorial layout generators
   NOTE: sections have NO data-theme — the root wrapper carries it
   ───────────────────────────────────────────────────────── */

function genM01(item: ContentItem, pageType: PageType): string {
  const tag = item.tags[0] || '生活';
  const lead = extractSentences(body(item), 2);
  const year = item.scheduledDate ? new Date(item.scheduledDate).getFullYear() : 2026;
  const tagStr = item.tags.slice(0, 3).join(' · ') || tag;
  const imgHtml = item.images[0]
    ? `<figure class="frame-img r-16x10"><img src="${item.images[0].base64}" alt="" style="width:100%;height:100%;object-fit:cover"/></figure>`
    : '';
  const pad = pageType === 'wide' ? '88px 120px' : '96px 88px';
  return `
<section class="poster ${pageType}">
  <div class="grain"></div>
  <div class="paper-wash"></div>
  <div class="content stack gap-3" style="padding:${pad}">
    <p class="kicker">VOL.01 · ${tag.toUpperCase()}</p>
    <h1 class="h-display">${item.title || '无标题'}</h1>
    ${imgHtml}
    <p class="lead">${lead || '用一段克制的引语，解释这一组卡片值得读完的理由。'}</p>
  </div>
  <div class="issue-strip">
    <span>${year}</span><span>—</span><span>${tagStr}</span>
  </div>
</section>`;
}

function genM05(item: ContentItem, pageType: PageType): string {
  const tag = item.tags[0] || '清单';
  const points = extractPoints(body(item));
  const pad = pageType === 'wide' ? '88px 120px' : '96px 88px';
  const rows = (points.length ? points : ['暂无内容']).slice(0, 7).map((p, i) => {
    const [title, ...rest] = p.split(/[：:]/);
    const note = rest.join('：');
    return `<div class="ledger-row">
  <span class="ledger-nb">${String(i + 1).padStart(2, '0')}</span>
  <span class="ledger-title">${title.trim()}</span>
  <span class="ledger-note">${note.trim()}</span>
</div>`;
  }).join('\n');
  return `
<section class="poster ${pageType}">
  <div class="grain"></div>
  <div class="paper-wash"></div>
  <div class="content stack gap-3" style="padding:${pad}">
    <p class="kicker">CHECKLIST · ${tag.toUpperCase()}</p>
    <h2 class="h-xl">${item.title || '清单标题'}</h2>
    <div class="ledger">${rows}</div>
  </div>
</section>`;
}

function genM06(item: ContentItem, pageType: PageType): string {
  // M06 = Pull Quote / Thesis (large quote card)
  const quote = extractLongestSentence(body(item)) || '真正的克制，是在喧嚣中保持沉默的能力。';
  const source = item.title || item.tags[0] || '作者';
  const pad = pageType === 'wide' ? '88px 120px' : '96px 88px';
  return `
<section class="poster ${pageType}">
  <div class="grain"></div>
  <div class="paper-wash"></div>
  <div class="content stack" style="padding:${pad};justify-content:center;gap:48px">
    <p class="kicker">QUOTE · THESIS</p>
    <p class="pullquote">"${quote}"</p>
    <div style="display:flex;align-items:center;gap:20px">
      <div style="height:2px;width:72px;background:var(--accent)"></div>
      <p class="meta">${source}</p>
    </div>
  </div>
  <div class="issue-strip">
    <span>${item.tags.slice(0, 2).join(' · ') || '观点'}</span>
    <span>—</span>
    <span>${new Date().getFullYear()}</span>
  </div>
</section>`;
}

function genM14(item: ContentItem, pageType: PageType): string {
  const points = extractPoints(body(item));
  const pad = pageType === 'wide' ? '88px 120px' : '96px 88px';
  const steps = (points.length ? points : ['开始']).slice(0, 5).map((p, i) => {
    const [title, ...rest] = p.split(/[：:]/);
    const desc = rest.join('：');
    return `<div class="step">
  <div class="step-nb">${String(i + 1).padStart(2, '0')}</div>
  <div>
    <h3 class="step-title">${title.trim()}</h3>
    ${desc ? `<p class="step-desc">${desc.trim()}</p>` : ''}
  </div>
</div>`;
  }).join('\n');
  return `
<section class="poster ${pageType}">
  <div class="grain"></div>
  <div class="paper-wash"></div>
  <div class="content stack gap-3" style="padding:${pad}">
    <p class="kicker">WORKFLOW · ${points.length} 步</p>
    <h2 class="h-xl">${item.title || '流程标题'}</h2>
    <div class="pipeline-v">${steps}</div>
  </div>
</section>`;
}

function genM15(item: ContentItem, pageType: PageType): string {
  const tag = item.tags[0] || '对比';
  const points = extractPoints(body(item));
  const pad = pageType === 'wide' ? '88px 120px' : '96px 88px';
  const half = Math.ceil(points.length / 2);
  const before = points.slice(0, half).map((p) => `<p class="body">${p}</p>`).join('') || '<p class="body">待填写</p>';
  const after  = points.slice(half).map((p) => `<p class="body">${p}</p>`).join('') || '<p class="body">待填写</p>';
  return `
<section class="poster ${pageType}">
  <div class="grain"></div>
  <div class="paper-wash"></div>
  <div class="content stack gap-3" style="padding:${pad}">
    <p class="kicker">BEFORE · AFTER · ${tag.toUpperCase()}</p>
    <h2 class="h-xl">${item.title || '对比标题'}</h2>
    <div class="beforeafter">
      <div class="ba-block before">
        <p class="meta" style="margin-bottom:16px">BEFORE</p>
        ${before}
      </div>
      <div class="ba-block">
        <p class="meta" style="margin-bottom:16px">AFTER</p>
        ${after}
      </div>
    </div>
  </div>
</section>`;
}

/* ─────────────────────────────────────────────────────────
   Swiss layout generators
   NOTE: sections have NO data-accent — the root wrapper carries it
   ───────────────────────────────────────────────────────── */

function genS01(item: ContentItem, pageType: PageType): string {
  const lead = extractSentences(body(item), 1);
  const year = item.scheduledDate ? new Date(item.scheduledDate).getFullYear() : 2026;
  // Break title at word boundaries for Swiss h-statement
  const titleChars = (item.title || '标题').split('');
  const titleHtml = titleChars.reduce((acc, ch, i) => {
    if (i > 0 && i % 7 === 0) return acc + '<br>' + ch;
    return acc + ch;
  }, '');
  return `
<section class="poster ${pageType}">
  <div class="dot-mat"></div>
  <div class="content stack gap-9">
    <div class="chrome-min">
      <span>Vol. 01 · Swiss</span>
      <span>${year}</span>
    </div>
    <div class="stack gap-7">
      <p class="t-cat">封面 · Cover</p>
      <h1 class="h-statement">${titleHtml}</h1>
    </div>
    <div class="grow"></div>
    <hr class="hr-accent">
    <p class="lead">${lead || '用一句精炼的话解释这组卡片的核心论点。'}</p>
    <div class="row gap-6">
      <p class="t-meta">Issue 01</p>
      <p class="t-meta">/ ${item.tags[0] || '作者'}</p>
    </div>
  </div>
</section>`;
}

function genS02(item: ContentItem, pageType: PageType): string {
  const tag = item.tags[0] || '数据';
  const points = extractPoints(body(item));
  const [hero, ...rest] = points.length ? points : ['—：数据'];
  const [heroNum, ...heroLblParts] = hero.split(/[：:]/);
  const heroLbl = heroLblParts.join('：') || tag;
  const stats = rest.slice(0, 3).map((p) => {
    const [num, ...lblParts] = p.split(/[：:]/);
    return `<div class="stat-item">
  <p class="stat-num">${num.trim()}</p>
  <p class="stat-lbl">${lblParts.join('：').trim()}</p>
</div>`;
  }).join('');
  return `
<section class="poster ${pageType}">
  <div class="dot-mat"></div>
  <div class="content stack gap-8">
    <p class="t-cat">${tag.toUpperCase()}</p>
    <h2 class="h-xl">${item.title || '数字英雄'}</h2>
    <div class="grow"></div>
    <div class="hero-number-block">
      <p class="hero-num">${heroNum.trim()}</p>
      <p class="hero-lbl">${heroLbl.trim()}</p>
    </div>
    <hr class="hr-hairline">
    <div class="stat-row">${stats || '<div class="stat-item"><p class="stat-num">—</p><p class="stat-lbl">暂无数据</p></div>'}</div>
  </div>
</section>`;
}

function genS06(item: ContentItem, pageType: PageType): string {
  const tag = item.tags[0] || '指标';
  const points = extractPoints(body(item));
  const bars = [160, 220, 140, 200];
  const towers = (points.length ? points : ['—：数据']).slice(0, 4).map((p, i) => {
    const [num, ...lblParts] = p.split(/[：:]/);
    return `<div class="tower-col">
  <span class="num">${num.trim()}</span>
  <span class="lbl">${lblParts.join('：').trim() || p}</span>
  <div class="bar-tower" style="--h:${bars[i] || 160}px"></div>
</div>`;
  }).join('');
  return `
<section class="poster ${pageType}">
  <div class="content stack gap-8">
    <p class="t-cat">KPI · ${tag.toUpperCase()}</p>
    <h2 class="h-xl">${item.title || '关键指标'}</h2>
    <div class="kpi-tower-row">${towers}</div>
  </div>
</section>`;
}

function genS10(item: ContentItem, pageType: PageType): string {
  const tag = item.tags[0] || '数据';
  const points = extractPoints(body(item));
  const fallbackWidths = [78, 62, 85, 55, 70, 48];
  const bars = (points.length ? points : ['数据：78%']).slice(0, 6).map((p, i) => {
    const [lbl, ...valParts] = p.split(/[：:]/);
    const rawVal = valParts.join('：').trim();
    const match = rawVal.match(/(\d+)/);
    const pct = match ? Math.min(parseInt(match[1]), 100) : fallbackWidths[i];
    const display = rawVal || `${pct}%`;
    return `<div class="bar-row">
  <span class="row-lbl">${lbl.trim()}</span>
  <div class="row-track"><div class="row-fill" style="--w:${pct}%"></div></div>
  <span class="row-val">${display}</span>
</div>`;
  }).join('');
  return `
<section class="poster ${pageType}">
  <div class="content stack gap-8">
    <p class="t-cat">CHART · ${tag.toUpperCase()}</p>
    <h2 class="h-xl">${item.title || '数据图表'}</h2>
    <div class="h-bar-chart">${bars}</div>
  </div>
</section>`;
}

function genS11(item: ContentItem, pageType: PageType): string {
  const tag = item.tags[0] || '清单';
  const points = extractPoints(body(item));
  const rows = (points.length ? points : ['暂无内容']).slice(0, 6).map((p, i) => {
    const [lbl, ...subParts] = p.split(/[：:]/);
    const sub = subParts.join('：').trim();
    return `<div class="ledger-row">
  <span class="ledger-num">${String(i + 1).padStart(2, '0')}</span>
  <div class="ledger-lbl">${lbl.trim()}${sub ? `<span class="sub">${sub}</span>` : ''}</div>
</div>`;
  }).join('');
  return `
<section class="poster ${pageType}">
  <div class="content stack gap-8">
    <p class="t-cat">LEDGER · ${tag.toUpperCase()}</p>
    <h2 class="h-xl">${item.title || '清单标题'}</h2>
    <div class="stacked-ledger">${rows}</div>
  </div>
</section>`;
}

function generateCardHtml(
  item: ContentItem,
  styleMode: StyleMode,
  layoutRecipe: LayoutRecipe,
  pageType: PageType,
): string {
  if (styleMode === 'editorial') {
    switch (layoutRecipe) {
      case 'M01': return genM01(item, pageType);
      case 'M05': return genM05(item, pageType);
      case 'M06': return genM06(item, pageType);
      case 'M14': return genM14(item, pageType);
      case 'M15': return genM15(item, pageType);
      default:    return genM01(item, pageType);
    }
  } else {
    switch (layoutRecipe) {
      case 'S01': return genS01(item, pageType);
      case 'S02': return genS02(item, pageType);
      case 'S06': return genS06(item, pageType);
      case 'S10': return genS10(item, pageType);
      case 'S11': return genS11(item, pageType);
      default:    return genS01(item, pageType);
    }
  }
}

/* ── component ── */

interface GuizangCardGeneratorProps { item: ContentItem }

const GuizangCardGenerator: React.FC<GuizangCardGeneratorProps> = ({ item }) => {
  const { aiSettings, updateContent } = useContentStore();
  const [styleMode, setStyleMode] = useState<StyleMode>('editorial');
  const [theme, setTheme]         = useState('ink-classic');
  const [pageType, setPageType]   = useState<PageType>('xhs');
  const [layout, setLayout]       = useState<LayoutRecipe>('M01');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPrompt, setAiPrompt]   = useState('');
  const [snackbar, setSnackbar]   = useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false, message: '', severity: 'info',
  });

  const previewRef = useRef<HTMLDivElement>(null);
  const cardRef    = useRef<HTMLDivElement>(null);

  const handleStyleChange = useCallback((_: React.MouseEvent, val: StyleMode | null) => {
    if (!val) return;
    setStyleMode(val);
    if (val === 'editorial') { setTheme('ink-classic'); setLayout('M01'); }
    else                     { setTheme('ikb');          setLayout('S01'); }
  }, []);

  const handleShuffle = useCallback(() => {
    const ls = styleMode === 'editorial' ? EDITORIAL_LAYOUTS : SWISS_LAYOUTS;
    const ts = styleMode === 'editorial' ? EDITORIAL_THEMES  : SWISS_ACCENTS;
    setLayout(ls[Math.floor(Math.random() * ls.length)].value);
    setTheme(ts[Math.floor(Math.random() * ts.length)].value);
  }, [styleMode]);

  const [scale, setScale] = useState(0.35);
  useEffect(() => {
    const update = () => {
      if (!previewRef.current) return;
      const ps = POSTER_SIZES[pageType];
      setScale(Math.min(
        (previewRef.current.clientWidth  - 48) / ps.width,
        (previewRef.current.clientHeight - 48) / ps.height,
        0.6,
      ));
    };
    update();
    const obs = new ResizeObserver(update);
    if (previewRef.current) obs.observe(previewRef.current);
    return () => obs.disconnect();
  }, [pageType]);

  const themes  = styleMode === 'editorial' ? EDITORIAL_THEMES  : SWISS_ACCENTS;
  const layouts = styleMode === 'editorial' ? EDITORIAL_LAYOUTS : SWISS_LAYOUTS;
  const currentLayout = layouts.find((l) => l.value === layout);
  const posterSize    = POSTER_SIZES[pageType];

  // ▶ CRITICAL FIX: theme attribute goes on the ROOT wrapper, not on the section
  const themeAttr = styleMode === 'editorial'
    ? { 'data-theme': theme }
    : { 'data-accent': theme };

  const cardHtml = generateCardHtml(item, styleMode, layout, pageType);

  /* AI fill */
  const handleAiFill = async () => {
    const topic = aiPrompt.trim() || item.title.trim();
    if (!topic) return;
    if (!aiSettings.apiKey) {
      setSnackbar({ open: true, message: '请先在设置中配置 API Key', severity: 'error' }); return;
    }
    setAiLoading(true);
    try {
      const result = await generateGuizangCard(aiSettings, topic, currentLayout?.aiHint ?? 'checklist');
      const lines = result.trim().split('\n').filter((l) => l.trim());
      const [titleLine, ...bodyLines] = lines;
      updateContent(item.id, {
        title: titleLine?.trim() || item.title,
        xhsBody: bodyLines.map((l) => `<p>${l}</p>`).join(''),
      });
      setAiPrompt('');
      setSnackbar({ open: true, message: '内容已更新，卡片实时刷新！', severity: 'success' });
    } catch (err) {
      setSnackbar({ open: true, message: err instanceof Error ? err.message : '生成失败', severity: 'error' });
    } finally {
      setAiLoading(false);
    }
  };

  /* Export PNG */
  const handleExportPng = useCallback(async () => {
    if (!cardRef.current) return;
    try {
      setSnackbar({ open: true, message: '正在渲染…', severity: 'info' });
      const canvas = await html2canvas(cardRef.current, {
        scale: 1, width: posterSize.width, height: posterSize.height,
        useCORS: true, allowTaint: true, backgroundColor: null,
      });
      const a = document.createElement('a');
      a.download = `guizang-${pageType}-${Date.now()}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
      setSnackbar({ open: true, message: '图片已导出！', severity: 'success' });
    } catch (err) {
      setSnackbar({ open: true, message: `导出失败: ${err instanceof Error ? err.message : ''}`, severity: 'error' });
    }
  }, [pageType, posterSize]);

  /* Copy image */
  const handleCopyImage = useCallback(async () => {
    if (!cardRef.current) return;
    try {
      setSnackbar({ open: true, message: '正在复制…', severity: 'info' });
      const canvas = await html2canvas(cardRef.current, {
        scale: 1, width: posterSize.width, height: posterSize.height,
        useCORS: true, allowTaint: true, backgroundColor: null,
      });
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          setSnackbar({ open: true, message: '图片已复制到剪贴板！', severity: 'success' });
        } catch {
          setSnackbar({ open: true, message: '浏览器不支持复制图片，请用导出 PNG', severity: 'error' });
        }
      }, 'image/png');
    } catch (err) {
      setSnackbar({ open: true, message: `复制失败: ${err instanceof Error ? err.message : ''}`, severity: 'error' });
    }
  }, [posterSize]);

  /* Copy HTML */
  const handleCopyHtml = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(cardHtml);
      setSnackbar({ open: true, message: 'HTML 已复制！', severity: 'success' });
    } catch {
      setSnackbar({ open: true, message: '复制失败', severity: 'error' });
    }
  }, [cardHtml]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* ── 控制面板 ── */}
      <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', flexShrink: 0 }}>

        {/* 风格 + 随机 */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <Typography variant="caption" sx={{ color: 'text.secondary', minWidth: 40, fontSize: 11 }}>风格</Typography>
          <ToggleButtonGroup value={styleMode} exclusive onChange={handleStyleChange} size="small"
            sx={{ '& .MuiToggleButton-root': { px: 1.5, py: 0.25, fontSize: 11, color: 'text.secondary', borderColor: 'divider',
              '&.Mui-selected': { bgcolor: 'rgba(200,164,86,0.12)', color: '#c8a456', borderColor: '#c8a456' } } }}>
            <ToggleButton value="editorial">Editorial 杂志风</ToggleButton>
            <ToggleButton value="swiss">Swiss 瑞士风</ToggleButton>
          </ToggleButtonGroup>
          <Box sx={{ flexGrow: 1 }} />
          <Tooltip title="随机布局 + 配色">
            <Button size="small" startIcon={<ShuffleIcon sx={{ fontSize: 14 }} />} onClick={handleShuffle}
              sx={{ fontSize: 11, color: 'text.secondary', minWidth: 0, px: 1, textTransform: 'none' }}>
              随机
            </Button>
          </Tooltip>
        </Box>

        {/* 配色 */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <Typography variant="caption" sx={{ color: 'text.secondary', minWidth: 40, fontSize: 11 }}>配色</Typography>
          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
            {themes.map((t) => (
              <Chip key={t.value} label={t.label} size="small" onClick={() => setTheme(t.value)}
                variant={theme === t.value ? 'filled' : 'outlined'}
                sx={{ fontSize: 10, height: 22, cursor: 'pointer',
                  borderColor: theme === t.value ? '#c8a456' : 'divider',
                  bgcolor: theme === t.value ? 'rgba(200,164,86,0.12)' : 'transparent',
                  color: theme === t.value ? '#c8a456' : 'text.secondary',
                  '&:hover': { borderColor: '#c8a456' } }}
                icon={<Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: t.color, border: '1px solid rgba(128,128,128,0.3)', flexShrink: 0 }} />}
              />
            ))}
          </Box>
        </Box>

        {/* 画板 + 布局 */}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', minWidth: 40, fontSize: 11 }}>画板</Typography>
            <ToggleButtonGroup value={pageType} exclusive onChange={(_, v) => { if (v) setPageType(v); }} size="small"
              sx={{ '& .MuiToggleButton-root': { px: 1, py: 0.25, fontSize: 11, color: 'text.secondary', borderColor: 'divider',
                '&.Mui-selected': { bgcolor: 'rgba(200,164,86,0.12)', color: '#c8a456', borderColor: '#c8a456' } } }}>
              {PAGE_TYPES.map((pt) => (
                <ToggleButton key={pt.value} value={pt.value} title={pt.desc}>{pt.label}</ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', minWidth: 28, fontSize: 11 }}>布局</Typography>
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
              {layouts.map((l) => (
                <Chip key={l.value} label={l.label} size="small" onClick={() => setLayout(l.value)}
                  variant={layout === l.value ? 'filled' : 'outlined'}
                  sx={{ fontSize: 10, height: 22, cursor: 'pointer',
                    borderColor: layout === l.value ? '#c8a456' : 'divider',
                    bgcolor: layout === l.value ? 'rgba(200,164,86,0.12)' : 'transparent',
                    color: layout === l.value ? '#c8a456' : 'text.secondary',
                    '&:hover': { borderColor: '#c8a456' } }}
                />
              ))}
            </Box>
          </Box>
        </Box>

        {/* AI 智能填充 */}
        <Box sx={{ display: 'flex', gap: 1, mt: 1.5, alignItems: 'center' }}>
          <AutoAwesomeIcon sx={{ fontSize: 13, color: '#c8a456', flexShrink: 0 }} />
          <input
            className="dark-input"
            style={{ flex: 1, fontSize: 12, padding: '5px 10px' }}
            placeholder={`输入话题，按「${currentLayout?.label}」风格生成…`}
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAiFill()}
          />
          <Button size="small" variant="outlined" onClick={handleAiFill}
            disabled={aiLoading || (!aiPrompt.trim() && !item.title.trim())}
            sx={{ fontSize: 11, borderColor: '#c8a456', color: '#c8a456', whiteSpace: 'nowrap', minWidth: 72,
              '&:hover': { borderColor: '#d4b56a', bgcolor: 'rgba(200,164,86,0.08)' }, textTransform: 'none' }}>
            {aiLoading ? <CircularProgress size={12} sx={{ color: '#c8a456' }} /> : 'AI 填充'}
          </Button>
        </Box>
      </Box>

      {/* ── 预览区 ── */}
      <Box ref={previewRef} sx={{ flexGrow: 1, overflow: 'auto', display: 'flex',
        justifyContent: 'center', alignItems: 'flex-start', bgcolor: '#111', p: 3 }}>
        <Box sx={{
          width: posterSize.width * scale,
          height: posterSize.height * scale,
          position: 'relative', overflow: 'hidden',
          boxShadow: '0 16px 48px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.06)',
        }}>
          {/*
            CRITICAL: data-theme / data-accent lives HERE on guizang-card-root,
            matching how the official template puts it on <html>.
            Sections inside carry NO theme attribute — CSS inherits vars from this root.
          */}
          <Box
            ref={cardRef}
            className="guizang-card-root"
            {...themeAttr}
            sx={{
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              width: posterSize.width,
              height: posterSize.height,
            }}
            dangerouslySetInnerHTML={{ __html: cardHtml }}
          />
        </Box>
      </Box>

      {/* ── 底部操作栏 ── */}
      <Box sx={{ display: 'flex', gap: 1, px: 2, py: 1, borderTop: '1px solid', borderColor: 'divider',
        bgcolor: 'background.paper', flexShrink: 0, alignItems: 'center' }}>
        <Button size="small" variant="contained" onClick={handleExportPng}
          sx={{ fontSize: 11, bgcolor: '#c8a456', color: '#000', fontWeight: 600,
            '&:hover': { bgcolor: '#d4b56a' }, textTransform: 'none' }}>
          导出 PNG
        </Button>
        <Button size="small" variant="outlined" onClick={handleCopyImage}
          sx={{ fontSize: 11, borderColor: 'divider', color: 'text.secondary',
            '&:hover': { borderColor: 'text.secondary' }, textTransform: 'none' }}>
          复制图片
        </Button>
        <Button size="small" variant="outlined" onClick={handleCopyHtml}
          sx={{ fontSize: 11, borderColor: 'divider', color: 'text.secondary',
            '&:hover': { borderColor: 'text.secondary' }, textTransform: 'none' }}>
          复制 HTML
        </Button>
        <Box sx={{ flexGrow: 1 }} />
        <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: 10 }}>
          {posterSize.width}×{posterSize.height} · {Math.round(scale * 100)}%
        </Typography>
      </Box>

      <Snackbar open={snackbar.open} autoHideDuration={2500}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={snackbar.severity} variant="filled"
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default GuizangCardGenerator;
