import express from 'express';
import morgan from 'morgan';
import { cors } from './middleware/cors';
import { Message, User } from './models';

const app = express();
const AGENT_USER_ID = 2;

app.set('port', process.env.PORT || 3000);
app.use(cors);
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

async function ensureSeedUsers(): Promise<void> {
  await User.upsert({ id: 1, email: 'customer.a@example.com' });
  await User.upsert({ id: 2, email: 'agent@example.com' });
  await User.upsert({ id: 3, email: 'customer.b@example.com' });
}

async function ensureSeedMessages(): Promise<void> {
  const customerBMessages = await Message.count({ where: { customer_id: 3 } });
  if (customerBMessages > 0) {
    return;
  }

  await Message.bulkCreate([
    { user_id: 1, customer_id: 1, content: 'Hi, I need help with my order.' },
    { user_id: AGENT_USER_ID, customer_id: 1, content: 'Happy to help — what is the order number?' },
    { user_id: 3, customer_id: 3, content: 'Is your API down right now?' },
    { user_id: 3, customer_id: 3, content: 'Also seeing slow responses on my account.' },
  ]);
}

app.post('/foo', (_req, res) => {
  res.json({ success: true });
});

app.post('/bar', (_req, res) => {
  res.json({ success: true });
});

function serializeMessage(m: Message) {
  return {
    id: m.id,
    user_id: m.user_id,
    customer_id: m.customer_id,
    content: m.content,
    created_at: m.createdAt,
    user: (m as any).User ? { id: (m as any).User.id, email: (m as any).User.email } : undefined,
  };
}

async function listMessages(_req: express.Request, res: express.Response) {
  await ensureSeedUsers();
  await ensureSeedMessages();

  const messages = await Message.findAll({
    order: [['createdAt', 'ASC']],
    include: [{ model: User, attributes: ['id', 'email'], required: false }],
  });

  res.json({
    messages: messages.map(serializeMessage),
  });
}

async function createMessage(req: express.Request, res: express.Response) {
  await ensureSeedUsers();

  const { user_id, customer_id, content } = req.body ?? {};
  const parsedUserId = Number(user_id);
  const parsedContent = typeof content === 'string' ? content.trim() : '';
  let parsedCustomerId =
    customer_id === undefined || customer_id === null ? null : Number(customer_id);

  if (!Number.isFinite(parsedUserId) || parsedUserId <= 0) {
    return res.status(400).json({ error: '`user_id` must be a positive number' });
  }
  if (!parsedContent) {
    return res.status(400).json({ error: '`content` is required' });
  }

  if (parsedCustomerId === null || !Number.isFinite(parsedCustomerId)) {
    parsedCustomerId = parsedUserId === AGENT_USER_ID ? null : parsedUserId;
  }

  if (parsedUserId === AGENT_USER_ID && (!parsedCustomerId || !Number.isFinite(parsedCustomerId))) {
    return res.status(400).json({ error: '`customer_id` is required when the agent sends a message' });
  }

  const message = await Message.create({
    user_id: parsedUserId,
    customer_id: parsedCustomerId,
    content: parsedContent,
  });

  return res.status(201).json({
    message: serializeMessage(message),
  });
}

app.get('/messages', listMessages);
app.get('/Messages', listMessages);
app.post('/messages', createMessage);

export default app;
