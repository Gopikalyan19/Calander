import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

router.post('/profile', async (req, res) => {
  try {
    const { id, full_name, email, role = 'intern', department = '', status = 'active', profile_image = '' } = req.body;
    if (!full_name || !email) {
      return res.status(400).json({ success: false, message: 'full_name and email are required.' });
    }

    const payload = { full_name, email, role, department, status, profile_image };
    if (id) payload.id = id;

    const { data, error } = await supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'email' })
      .select()
      .single();

    if (error) throw error;
    res.json({ success: true, message: 'Profile saved successfully.', profile: data });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to save profile.', error: error.message });
  }
});

export default router;
