import express from 'express';
import wechatRouter from './wechat.js';

const app = express();
const PORT = 3001;

app.use(express.json({ limit: '10mb' }));

app.use('/api/wechat', wechatRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`后端服务已启动: http://localhost:${PORT}`);
});
