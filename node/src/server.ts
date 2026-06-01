import express from 'express';
import morgan from 'morgan';
import { cors } from './middleware/cors';
import { Message, User } from './models';

const app = express();

app.set('port', process.env.PORT || 3000);
app.use(cors);
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

async function ensureSeedUsers(): Promise<void> {
  await User.upsert({ id: 1, email: 'customer.a@example.com' });
  await User.upsert({ id: 2, email: 'agent@example.com' });
}

app.post('/foo', (_req, res) => {
  res.json({ success: true });
});

app.post('/bar', (_req, res) => {
  res.json({ success: true });
});

async function listMessages(_req: express.Request, res: express.Response) {
  await ensureSeedUsers();

  const messages = await Message.findAll({
    order: [['createdAt', 'ASC']],
    include: [{ model: User, attributes: ['id', 'email'], required: false }],
  });

  res.json({
    messages: messages.map((m) => ({
      id: m.id,
      user_id: m.user_id,
      content: m.content,
      created_at: m.createdAt,
      user: (m as any).User ? { id: (m as any).User.id, email: (m as any).User.email } : undefined,
    })),
  });
}

async function createMessage(req: express.Request, res: express.Response) {
  await ensureSeedUsers();

  const { user_id, content } = req.body ?? {};
  const parsedUserId = Number(user_id);
  const parsedContent = typeof content === 'string' ? content.trim() : '';

  if (!Number.isFinite(parsedUserId) || parsedUserId <= 0) {
    return res.status(400).json({ error: '`user_id` must be a positive number' });
  }
  if (!parsedContent) {
    return res.status(400).json({ error: '`content` is required' });
  }

  const message = await Message.create({ user_id: parsedUserId, content: parsedContent });
  return res.status(201).json({
    message: {
      id: message.id,
      user_id: message.user_id,
      content: message.content,
      created_at: message.createdAt,
    },
  });
}

app.get('/messages', listMessages);
app.get('/Messages', listMessages);
app.post('/messages', createMessage);

export default app;
