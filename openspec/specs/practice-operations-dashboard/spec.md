# practice-operations-dashboard Spec

## Purpose

Give partners and managers a single, organization-scoped operations view of the practice: a KPI strip for filings and tasks, a per-staff workload table, an upcoming-deadline heatmap, and a clients-at-risk list driven by a weighted overdue score. The dashboard is gated by a team analytics permission, never crosses organization boundaries, and is implemented with bounded aggregate queries so cost does not grow with headcount.

## Requirements

### Requirement: Partner-facing operations dashboard
The system SHALL provide a dashboard that shows, for the caller's organization, per-staff GST filing and task workload, an upcoming-deadline heatmap, and the clients most at risk.

#### Scenario: KPI strip
- **WHEN** the dashboard loads
- **THEN** it shows totals for filings overdue, filings due this week, filings pending, tasks overdue, and tasks due this week

#### Scenario: Per-staff workload
- **WHEN** the dashboard loads
- **THEN** a table lists each staff member with their counts of filings overdue, filings due this week, filings pending, tasks overdue, and tasks due this week — scoped to the caller's organization

#### Scenario: Deadline heatmap
- **WHEN** the dashboard loads
- **THEN** a calendar-style grid shows, for the upcoming window, the per-day count of due tasks and filings with overdue density indicated

#### Scenario: Clients at risk
- **WHEN** the dashboard loads
- **THEN** the top clients are listed by a weighted overdue score computed from their overdue filings, overdue tasks, and overdue invoice amount

### Requirement: Org-scoped and gated by an analytics permission
The dashboard and its endpoints SHALL only return data from the caller's organization, and SHALL be available only to users with the team analytics permission.

#### Scenario: Permission required
- **WHEN** a user without the team analytics permission opens the dashboard or calls its endpoints
- **THEN** the request is refused

#### Scenario: Org isolation
- **WHEN** the dashboard endpoints run
- **THEN** every aggregate is computed only over the caller's organization's rows

### Requirement: Efficient aggregates
The dashboard endpoints SHALL compute their aggregates without a per-user round-trip, so the request cost does not scale with the number of staff.

#### Scenario: Workload computed in bounded queries
- **WHEN** the team-workload endpoint runs against any number of staff
- **THEN** it executes a bounded number of queries (not one per staff member)
