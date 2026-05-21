import express from 'express';
import { supabase } from '../config/supabase.js';
import { resolveUser, requireHR } from '../middleware/auth.js';

const router = express.Router();

const hrOnly = [resolveUser, requireHR];

const CATEGORY_COLOR = {
  planning: 'event-blue',
  research: 'event-indigo',
  build: 'event-green',
  review: 'event-amber',
  docs: 'event-purple',
  reminders: 'event-yellow'
};

function normalizeEvent(row) {
  return {
    ...row,
    color: CATEGORY_COLOR[row.category] || 'event-blue'
  };
}

function validateEventPayload(body) {
  const missing = [];

  if (!body.title || !body.title.trim()) missing.push('title');
  if (!body.start_time) missing.push('start_time');

  if (!Array.isArray(body.assignee_ids) || body.assignee_ids.length === 0) {
    missing.push('assignee_ids');
  }

  return missing;
}

router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: 'Calendar routes working'
  });
});

router.get('/categories', (req, res) => {
  res.json({
    success: true,
    categories: [
      { value: 'planning', label: 'Planning & Discussions' },
      { value: 'research', label: 'Research Work' },
      { value: 'build', label: 'Dashboard Build' },
      { value: 'review', label: 'Review & Testing' },
      { value: 'docs', label: 'Documentation' },
      { value: 'reminders', label: 'Deadlines & Reminders' }
    ],
    event_types: [
      { value: 'meeting', label: 'Meeting' },
      { value: 'task', label: 'Task' },
      { value: 'deadline', label: 'Deadline' },
      { value: 'review', label: 'Review' }
    ]
  });
});

/* PUBLIC: GET ALL EVENTS FOR INTERN CALENDAR */
router.get('/all-events', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('calendar_events')
      .select(`
        *,
        profiles:created_by (
          full_name,
          email
        ),
        event_assignees (
          status,
          user_id,
          profiles:user_id (
            id,
            full_name,
            email,
            role,
            department
          )
        )
      `)
      .order('start_time', { ascending: true });

    if (error) throw error;

    const events = (data || []).map(event => ({
      ...event,
      attendees: (event.event_assignees || []).map(a => ({
        id: a.profiles?.id,
        name: a.profiles?.full_name,
        email: a.profiles?.email,
        role: a.profiles?.role,
        department: a.profiles?.department,
        status: a.status
      })),
      color: CATEGORY_COLOR[event.category] || 'event-blue'
    }));

    res.json({
      success: true,
      events
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch all calendar events.',
      error: error.message
    });
  }
});

/* HR: GET PEOPLE / INTERNS */
router.get('/people', hrOnly, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, department')
      .order('role', { ascending: true })
      .order('full_name', { ascending: true });

    if (error) throw error;

    res.json({
      success: true,
      people: data || []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch people.',
      error: error.message
    });
  }
});

/* INTERN: GET EVENTS ASSIGNED TO THIS INTERN + ALL ASSIGNEES */
router.get('/my-events', resolveUser, async (req, res) => {
  try {
    const { from, to } = req.query;

    const { data, error } = await supabase
      .from('event_assignees')
      .select(`
        status,
        remarks,
        calendar_events (
          id,
          title,
          description,
          event_type,
          category,
          start_time,
          end_time,
          meeting_link,
          priority,
          location,
          created_at,
          created_by,
          profiles:created_by (
            full_name,
            email
          ),
          event_assignees (
            status,
            user_id,
            profiles:user_id (
              id,
              full_name,
              email,
              role,
              department
            )
          )
        )
      `)
      .eq('user_id', req.user.id);

    if (error) throw error;

    let events = (data || [])
      .map((row) => {
        if (!row.calendar_events) return null;

        const event = row.calendar_events;

        const attendees = (event.event_assignees || []).map((assignment) => ({
          id: assignment.profiles?.id || assignment.user_id,
          name: assignment.profiles?.full_name || 'Unknown User',
          email: assignment.profiles?.email || '',
          role: assignment.profiles?.role || '',
          department: assignment.profiles?.department || '',
          status: assignment.status || 'pending'
        }));

        return normalizeEvent({
          ...event,
          status: row.status,
          remarks: row.remarks,
          attendees
        });
      })
      .filter(Boolean);

    if (from) {
      events = events.filter((event) => new Date(event.start_time) >= new Date(from));
    }

    if (to) {
      events = events.filter((event) => new Date(event.start_time) <= new Date(to));
    }

    events.sort((a, b) => new Date(a.start_time) - new Date(b.start_time));

    res.json({
      success: true,
      events
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch calendar events.',
      error: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code
    });
  }
});

/* HR: GET ALL EVENTS */
router.get('/events', hrOnly, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('calendar_events')
      .select(`
        *,
        event_assignees (
          status,
          user_id,
          profiles:user_id (
            id,
            full_name,
            email,
            role,
            department
          )
        )
      `)
      .order('start_time', { ascending: false });

    if (error) throw error;

    res.json({
      success: true,
      events: (data || []).map(normalizeEvent)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch HR events.',
      error: error.message
    });
  }
});

/* HR: CREATE EVENT AND ASSIGN */
router.post('/events', hrOnly, async (req, res) => {
  try {
    const missing = validateEventPayload(req.body);

    if (missing.length) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missing.join(', ')}`
      });
    }

    const {
      title,
      description = '',
      event_type = 'task',
      category = 'build',
      start_time,
      end_time = null,
      meeting_link = '',
      priority = 'medium',
      location = '',
      assignee_ids = []
    } = req.body;

    const { data: event, error: eventError } = await supabase
      .from('calendar_events')
      .insert({
        title: title.trim(),
        description,
        event_type,
        category,
        start_time,
        end_time: end_time || null,
        meeting_link,
        priority,
        location,
        created_by: req.user.id
      })
      .select()
      .single();

    if (eventError) throw eventError;

    const assigneeRows = [...new Set(assignee_ids)].map((user_id) => ({
      event_id: event.id,
      user_id
    }));

    const { error: assignError } = await supabase
      .from('event_assignees')
      .insert(assigneeRows);

    if (assignError) throw assignError;

    res.status(201).json({
      success: true,
      message: 'Event created and assigned successfully.',
      event: normalizeEvent(event)
    });
  } catch (error) {
    console.error('CREATE EVENT ERROR:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to create event.',
      error: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code
    });
  }
});

/* HR: UPDATE EVENT */
router.put('/events/:id', hrOnly, async (req, res) => {
  try {
    const allowedFields = [
      'title',
      'description',
      'event_type',
      'category',
      'start_time',
      'end_time',
      'meeting_link',
      'priority',
      'location'
    ];

    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
    );

    updates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('calendar_events')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      success: true,
      message: 'Event updated successfully.',
      event: normalizeEvent(data)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update event.',
      error: error.message
    });
  }
});

/* HR: UPDATE ASSIGNEES */
router.put('/events/:id/assignees', hrOnly, async (req, res) => {
  try {
    const { assignee_ids } = req.body;

    if (!Array.isArray(assignee_ids) || assignee_ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'assignee_ids array is required.'
      });
    }

    await supabase
      .from('event_assignees')
      .delete()
      .eq('event_id', req.params.id);

    const rows = [...new Set(assignee_ids)].map((user_id) => ({
      event_id: req.params.id,
      user_id
    }));

    const { error } = await supabase
      .from('event_assignees')
      .insert(rows);

    if (error) throw error;

    res.json({
      success: true,
      message: 'Assignees updated successfully.'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update assignees.',
      error: error.message
    });
  }
});

/* INTERN: UPDATE OWN EVENT STATUS */
router.patch('/events/:id/status', resolveUser, async (req, res) => {
  try {
    const { status, remarks = '' } = req.body;

    if (!['pending', 'in_progress', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status.'
      });
    }

    const { data, error } = await supabase
      .from('event_assignees')
      .update({
        status,
        remarks,
        updated_at: new Date().toISOString()
      })
      .eq('event_id', req.params.id)
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      success: true,
      message: 'Status updated successfully.',
      assignment: data
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update status.',
      error: error.message
    });
  }
});

/* HR: DELETE EVENT */
router.delete('/events/:id', hrOnly, async (req, res) => {
  try {
    const { error } = await supabase
      .from('calendar_events')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;

    res.json({
      success: true,
      message: 'Event deleted successfully.'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete event.',
      error: error.message
    });
  }
});

export default router;
