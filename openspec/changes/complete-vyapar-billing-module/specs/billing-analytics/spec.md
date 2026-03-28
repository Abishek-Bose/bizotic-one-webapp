## ADDED Requirements

### Requirement: Monthly revenue API
The system SHALL provide GET `/api/revenue/monthly` returning monthly revenue data with paid/overdue breakdown.

#### Scenario: Get monthly revenue
- **WHEN** an admin requests monthly revenue for the current financial year
- **THEN** the system returns an array of monthly totals: { month, totalInvoiced, totalPaid, totalOverdue }

### Requirement: Revenue by client API
The system SHALL provide GET `/api/revenue/by-client` returning revenue grouped by client.

#### Scenario: Get client revenue
- **WHEN** an admin requests revenue by client
- **THEN** the system returns: { clientId, clientName, totalInvoiced, totalPaid, totalOutstanding } sorted by totalInvoiced descending

### Requirement: Dashboard billing stats cards
The system SHALL display billing summary cards on admin and BDM dashboards showing: Total Invoiced, Total Collected, Outstanding, Overdue amounts.

#### Scenario: Admin dashboard stats
- **WHEN** an admin views the dashboard
- **THEN** the system shows 4 billing cards with amounts calculated from all invoices

#### Scenario: BDM dashboard stats
- **WHEN** a BDM views the dashboard
- **THEN** the system shows 4 billing cards with amounts calculated from only their invoices
