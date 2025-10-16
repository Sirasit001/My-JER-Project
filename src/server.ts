import express from 'express';
import session from 'express-session';
import morgan from 'morgan';
import path from 'node:path';
import router from './routes.js';
import expressLayouts from 'express-ejs-layouts';
import './db.js';

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(process.cwd(), 'src', 'views'));
app.use(expressLayouts);
app.set('layout', 'layout');

// Provide a default title so EJS layout can always render without ReferenceError
app.use((req, res, next) => {
  res.locals.title = 'ประวัติสถานที่';
  next();
});

app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(process.cwd(), 'src', 'public')));
app.use(morgan('dev'));
app.use(
  session({
    secret: 'dev-secret-change-me',
    resave: false,
    saveUninitialized: false,
  })
);

app.use(router);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Server running on http://localhost:${PORT}`);
});

