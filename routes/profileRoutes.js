import express from 'express';
import { resolveUser } from '../middleware/auth.js';

const router = express.Router();

router.get('/', resolveUser, (req, res) => {
  const profile = req.profile;
  res.json({
    success: true,
    intern_id: profile.id,
    id: profile.id,
    username: profile.full_name,
    full_name: profile.full_name,
    email: profile.email,
    role: profile.role,
    department: profile.department,
    profile_image: profile.profile_image || ''
  });
});

export default router;
