import { Router, Request, Response } from 'express';

const router = Router();

/** 内存缓存 access_token，避免频繁请求 */
const tokenCache: Record<string, { token: string; expiresAt: number }> = {};

async function getAccessToken(appId: string, appSecret: string): Promise<string> {
  const cacheKey = `${appId}:${appSecret.slice(-4)}`;
  const cached = tokenCache[cacheKey];
  if (cached && Date.now() < cached.expiresAt) {
    return cached.token;
  }

  const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${appId}&secret=${appSecret}`;
  const res = await fetch(url);
  const data = (await res.json()) as { access_token?: string; expires_in?: number; errcode?: number; errmsg?: string };

  if (!data.access_token) {
    throw new Error(`获取 access_token 失败: ${data.errmsg || JSON.stringify(data)}`);
  }

  tokenCache[cacheKey] = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in! - 60) * 1000,
  };

  return data.access_token;
}

/** POST /api/wechat/draft — 发布草稿 */
router.post('/draft', async (req: Request, res: Response) => {
  const { title, content, appId, appSecret } = req.body as {
    title?: string;
    content?: string;
    appId?: string;
    appSecret?: string;
  };

  if (!appId || !appSecret) {
    res.status(400).json({ message: '缺少 AppID 或 AppSecret' });
    return;
  }
  if (!title || !content) {
    res.status(400).json({ message: '缺少标题或内容' });
    return;
  }

  try {
    const accessToken = await getAccessToken(appId, appSecret);

    const draftUrl = `https://api.weixin.qq.com/cgi-bin/draft/add?access_token=${accessToken}`;
    const draftRes = await fetch(draftUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        articles: [
          {
            title,
            content,
            need_open_comment: 0,
            only_fans_can_comment: 0,
          },
        ],
      }),
    });

    const draftData = (await draftRes.json()) as { media_id?: string; errcode?: number; errmsg?: string };

    if (draftData.errcode && draftData.errcode !== 0) {
      throw new Error(`微信 API 错误 ${draftData.errcode}: ${draftData.errmsg}`);
    }

    res.json({ mediaId: draftData.media_id });
  } catch (err) {
    const message = err instanceof Error ? err.message : '未知错误';
    res.status(500).json({ message });
  }
});

export default router;
