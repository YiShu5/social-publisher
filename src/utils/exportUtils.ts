import { ContentItem, ExportFormat } from '../types/content';

/**
 * 将内容按平台格式整理为文本
 * @param item 内容项
 * @param format 导出格式
 * @returns 格式化后的文本
 */
export function formatContentForExport(item: ContentItem, format: ExportFormat): string {
  if (format === 'xhs') {
    return formatForXhs(item);
  }
  return formatForWechat(item);
}

/**
 * 小红书格式导出
 * @param item 内容项
 * @returns 格式化文本
 */
function formatForXhs(item: ContentItem): string {
  const lines: string[] = [];
  if (item.title) {
    lines.push(item.title);
    lines.push('');
  }
  const plainBody = stripHtml(item.xhsBody || item.body || '');
  lines.push(plainBody);
  lines.push('');
  if (item.tags.length > 0) {
    const tagStr = item.tags
      .map((t) => (t.startsWith('#') ? t : `#${t}`))
      .join(' ');
    lines.push(tagStr);
  }
  return lines.join('\n');
}

/**
 * 公众号格式导出
 * @param item 内容项
 * @returns 格式化文本
 */
function formatForWechat(item: ContentItem): string {
  const lines: string[] = [];
  if (item.title) {
    lines.push(item.title);
    lines.push('');
  }
  const plainBody = stripHtml(item.wechatBody || item.body || '');
  lines.push(plainBody);
  return lines.join('\n');
}

/**
 * 移除 HTML 标签，获取纯文本
 * @param html HTML 字符串
 * @returns 纯文本
 */
function stripHtml(html: string): string {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
}

/**
 * 将 HTML 内容转为 Markdown 格式
 * @param html HTML 字符串
 * @returns Markdown 文本
 */
export function htmlToMarkdown(html: string): string {
  if (!html) return '';
  let md = html;
  // 标题
  md = md.replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n');
  md = md.replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n');
  md = md.replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n');
  // 粗体
  md = md.replace(/<(strong|b)[^>]*>(.*?)<\/(strong|b)>/gi, '**$2**');
  // 斜体
  md = md.replace(/<(em|i)[^>]*>(.*?)<\/(em|i)>/gi, '*$2*');
  // 段落
  md = md.replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n');
  // 换行
  md = md.replace(/<br\s*\/?>/gi, '\n');
  // 列表项
  md = md.replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n');
  // 移除其他标签
  md = md.replace(/<[^>]+>/g, '');
  // 解码 HTML 实体
  md = md.replace(/&amp;/g, '&');
  md = md.replace(/&lt;/g, '<');
  md = md.replace(/&gt;/g, '>');
  md = md.replace(/&quot;/g, '"');
  md = md.replace(/&#39;/g, "'");
  md = md.replace(/&nbsp;/g, ' ');
  // 清理多余空行
  md = md.replace(/\n{3,}/g, '\n\n');
  return md.trim();
}

/**
 * 导出所有内容为 JSON 文件
 * @param contents 内容列表
 */
export function exportToJson(contents: ContentItem[]): void {
  const jsonStr = JSON.stringify(contents, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `social-publisher-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * 从 JSON 文件导入内容
 * @returns Promise<ContentItem[]>
 */
export function importFromJson(): Promise<ContentItem[]> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) {
        reject(new Error('未选择文件'));
        return;
      }
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        if (Array.isArray(data)) {
          resolve(data as ContentItem[]);
        } else {
          reject(new Error('无效的 JSON 格式'));
        }
      } catch (err) {
        reject(err);
      }
    };
    input.click();
  });
}

/**
 * 使用 html2canvas 将指定元素导出为图片
 * @param element 要截图的 DOM 元素
 * @param filename 文件名
 */
export async function exportAsImage(
  element: HTMLElement,
  filename: string,
): Promise<void> {
  const html2canvas = (await import('html2canvas')).default;
  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
  });
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
