import { supabase } from '../config/supabase.js';

export async function resolveUser(req, res, next) {
  try {
    const email =
      req.headers['x-user-email'] ||
      req.query.email ||
      req.body?.email;

    if (!email) {
      return res.status(401).json({
        success: false,
        message: 'User not found. Send Authorization token or x-user-email header matching a row in profiles table.'
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, department')
      .ilike('email', cleanEmail)
      .maybeSingle();

    if (error) {
      return res.status(500).json({
        success: false,
        message: 'Supabase profile lookup failed.',
        error: error.message
      });
    }

    if (!profile) {
      return res.status(401).json({
        success: false,
        message: `No profile found for email: ${cleanEmail}`
      });
    }

    req.user = profile;
    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Auth failed.',
      error: error.message
    });
  }
}

export function requireHR(req, res, next) {
  if (!req.user || !['hr', 'admin'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Only HR/Admin can access this route.'
    });
  }

  next();
}