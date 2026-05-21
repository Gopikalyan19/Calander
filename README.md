# InternHub Calendar Full System

This project includes:

- Node.js + Express backend
- Supabase database integration
- HR calendar assignment panel
- Your intern calendar frontend connected to backend
- Render-ready deployment setup

## 1. Supabase Setup

Open Supabase SQL Editor and run:

```sql
sql/schema.sql
```

The SQL creates demo users:

- HR: `hr@innerwhispers.in`
- Intern: `intern@innerwhispers.in`
- Frontend Intern: `frontend@innerwhispers.in`
- Backend Intern: `backend@innerwhispers.in`

## 2. Local Setup

Create `.env` from `.env.example`:

```env
PORT=5000
SUPABASE_URL=https://mpopsxlbuosmaanmdvwi.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_secret_key
FRONTEND_URL=*
NODE_ENV=development
```

Install and run:

```bash
npm install
npm run dev
```

Open:

```txt
http://localhost:5000/
```

## 3. Pages

HR panel:

```txt
http://localhost:5000/hr-calendar.html
```

Intern calendar:

```txt
http://localhost:5000/Interns-calender.html
```

## 4. How HR Assigns Work

1. Open HR panel.
2. Keep HR email as `hr@innerwhispers.in`.
3. Click Load Interns.
4. Fill title, type, date/time, meeting link, description.
5. Select interns.
6. Click Create & Assign.
7. Open intern calendar to see assigned work.

## 5. Testing Different Interns

In browser console on the intern calendar page:

```js
localStorage.setItem('userEmail', 'frontend@innerwhispers.in');
location.reload();
```

Or:

```js
localStorage.setItem('userEmail', 'backend@innerwhispers.in');
location.reload();
```

Default intern email is:

```txt
intern@innerwhispers.in
```

## 6. Render Deployment

Build command:

```bash
npm install
```

Start command:

```bash
npm start
```

Render environment variables:

```env
SUPABASE_URL=https://mpopsxlbuosmaanmdvwi.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_secret_key
FRONTEND_URL=*
NODE_ENV=production
```

After deploy:

```txt
https://your-render-url.onrender.com/hr-calendar.html
https://your-render-url.onrender.com/Interns-calender.html
```

## 7. Important Security Note

This package supports local testing with `x-user-email` so you can test without a login system. For production, connect Supabase Auth or your existing login and send the real Bearer token from the frontend.
"# Calander" 
