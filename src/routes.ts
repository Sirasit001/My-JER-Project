import type { Request, Response, NextFunction } from 'express';
import express from 'express';
import { createUser, verifyUser } from './auth.js';
import { db } from './db.js';
import type { PlaceRow, PlaceHistoryRow } from './db.js';

declare module 'express-session' {
  interface SessionData {
    userId?: number;
    username?: string;
    signupUserId?: number;
  }
}

export const router = express.Router();

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.redirect('/login');
  }
  next();
}

router.get('/', (req, res) => {
  if (req.session.userId) return res.redirect('/dashboard');
  res.redirect('/login');
});

router.get('/signup', (req, res) => {
  res.render('signup', { title: 'สมัครสมาชิก', createdId: req.session.signupUserId ?? null, error: null });
  if ('signupUserId' in req.session) {
    // Remove the property to satisfy exactOptionalPropertyTypes
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    delete (req.session as any).signupUserId;
  }
});

router.post('/signup', async (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string };
  if (!username || !password) {
    return res.status(400).render('signup', { title: 'สมัครสมาชิก', createdId: null, error: 'กรอกข้อมูลให้ครบ' });
  }
  try {
    const newId = await createUser(username, password);
    req.session.signupUserId = newId;
    return res.redirect('/signup');
  } catch (e: any) {
    const message = e && e.code === 'SQLITE_CONSTRAINT_UNIQUE' ? 'ชื่อผู้ใช้นี้ถูกใช้แล้ว' : 'เกิดข้อผิดพลาด';
    return res.status(400).render('signup', { title: 'สมัครสมาชิก', createdId: null, error: message });
  }
});

router.get('/login', (req, res) => {
  res.render('login', { title: 'เข้าสู่ระบบ', error: null });
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string };
  if (!username || !password) {
    return res.status(400).render('login', { title: 'เข้าสู่ระบบ', error: 'กรอกข้อมูลให้ครบ' });
  }
  const user = await verifyUser(username, password);
  if (!user) {
    return res.status(401).render('login', { title: 'เข้าสู่ระบบ', error: 'รหัสผ่านหรือชื่อผู้ใช้ไม่ถูกต้อง' });
  }
  req.session.userId = user.id;
  req.session.username = user.username;
  res.redirect('/dashboard');
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

router.get('/dashboard', requireAuth, (req, res) => {
  const places = db.prepare('SELECT * FROM places ORDER BY name ASC').all() as PlaceRow[];
  const selectedId = Number((req.query.placeId as string) || (places[0]?.id ?? 0));
  let histories: PlaceHistoryRow[] = [];
  if (selectedId) {
    histories = db
      .prepare('SELECT * FROM place_history WHERE place_id = ? ORDER BY event_date ASC')
      .all(selectedId) as PlaceHistoryRow[];
  }
  res.render('dashboard', {
    title: 'ประวัติสถานที่',
    username: req.session.username,
    places,
    selectedId,
    histories,
  });
});

export default router;

