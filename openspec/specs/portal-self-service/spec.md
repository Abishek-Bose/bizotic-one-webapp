# portal-self-service Spec

## Purpose

Give portal clients self-service visibility and interaction with the firm: an urgency-grouped deadline calendar of their own GST filings and tasks, firm-to-client document requests that the client fulfils by upload, and an in-portal activity feed with unread counts plus email nudges for high-signal events — all scoped to that client and organization, with email failures never breaking the underlying action.

## Requirements

### Requirement: Deadline calendar for the client
The portal SHALL show the client their upcoming GST filing and task deadlines, grouped by urgency (overdue, due soon, upcoming), derived from the firm's live data and scoped to that client.

#### Scenario: Upcoming deadlines shown by urgency
- **WHEN** a client opens the portal deadline view
- **THEN** their pending/overdue GST filings and open tasks with due dates are listed, grouped into overdue, due soon, and upcoming

#### Scenario: Only the client's own deadlines
- **WHEN** the deadline view loads
- **THEN** only filings and tasks belonging to that client (and organization) are shown

#### Scenario: Nothing due
- **WHEN** the client has no pending deadlines
- **THEN** the view shows an empty state rather than an error

### Requirement: Firm-to-client document requests
The system SHALL let the firm request a specific document from a client, and SHALL let that client fulfil the request by uploading a document; fulfilment links the uploaded document to the request and marks it fulfilled.

#### Scenario: Staff create a request
- **WHEN** a staff member creates a document request for a client
- **THEN** the request is recorded for that client and appears as open

#### Scenario: Client fulfils a request
- **WHEN** the client uploads a document against an open request
- **THEN** the document is stored, linked to the request, and the request is marked fulfilled

#### Scenario: Requests are scoped
- **WHEN** a client views their requests
- **THEN** only requests for that client (and organization) are visible

#### Scenario: Staff see fulfillment
- **WHEN** a staff member views a client's document requests
- **THEN** each request shows whether it is open, fulfilled (with the linked document), or cancelled

### Requirement: Portal activity feed and notifications
The portal SHALL show the client a feed of recent activity (a document shared by the firm, a new document request, a filing status change) with an unread count, and SHALL email the client for high-signal events; missing email configuration SHALL NOT break the underlying action.

#### Scenario: New activity appears in the feed
- **WHEN** the firm shares a document, raises a request, or a filing status changes for the client
- **THEN** a notification is recorded and appears in the client's portal feed with an unread indicator

#### Scenario: Marking read
- **WHEN** the client opens the feed
- **THEN** notifications can be marked read and the unread count updates

#### Scenario: Email nudge for high-signal events
- **WHEN** the firm shares a document with, or raises a document request for, a client
- **THEN** the client is emailed about it, and an email failure does not block the document/request action

#### Scenario: Notifications are scoped
- **WHEN** the feed loads
- **THEN** only that client's (and organization's) notifications are returned
