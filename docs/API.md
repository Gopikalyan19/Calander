# API Routes

## Health
GET `/health`

## Profile
GET `/api/profile`

Headers for local testing:

```txt
x-user-email: intern@innerwhispers.in
```

## HR: Get People
GET `/api/calendar/people`

Headers:

```txt
x-user-email: hr@innerwhispers.in
```

## HR: Create Event
POST `/api/calendar/events`

```json
{
  "title": "Weekly Review Meeting",
  "description": "Review progress and blockers.",
  "event_type": "meeting",
  "category": "review",
  "start_time": "2026-05-22T14:00:00.000Z",
  "end_time": "2026-05-22T15:00:00.000Z",
  "meeting_link": "https://meet.google.com/example",
  "priority": "medium",
  "location": "Google Meet",
  "assignee_ids": ["profile-uuid-here"]
}
```

## Intern: My Events
GET `/api/calendar/my-events`

Headers:

```txt
x-user-email: intern@innerwhispers.in
```
