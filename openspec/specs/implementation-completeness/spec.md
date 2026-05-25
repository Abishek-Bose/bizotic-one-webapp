# implementation-completeness Spec

## Purpose

Close the remaining gaps between earlier capability promises and the shipped product. Bulk operations are exposed on every list page that the bulk-operations capability covers (not only the flagship), high-traffic list pages adopt the shared list-query hook so filter changes reset paging cleanly, accounting clients gain a UI surface for assigning a BDM owner (matching the filing-assignment capability), and every preferable alert event routes through the unified notification dispatcher so per-recipient channel preferences are honoured end-to-end.

## Requirements

### Requirement: Bulk operations are available on every list page that supports them
The list pages that match the bulk-operations capability SHALL offer multi-select with bulk status change, reassignment, and delete (each gated by the same permission as the equivalent single-row action), not only the flagship page.

#### Scenario: GST filings list supports bulk
- **WHEN** an authorized user opens the GST filings list
- **THEN** they can select multiple rows and apply a bulk status change or delete

#### Scenario: Clients list supports bulk
- **WHEN** an authorized user opens the clients list
- **THEN** they can switch into a multi-select mode and apply a bulk BDM reassignment or delete

### Requirement: List pages use the shared data hook
List pages SHALL use the shared list-query hook so filter changes reset paging without a separate effect.

#### Scenario: Leads + Deals list use the hook
- **WHEN** a user changes filters on the leads or deals list
- **THEN** the list returns to page 1 and reflects the new filters without a duplicate fetch

### Requirement: Accounting clients can have an owner assigned from the UI
The system SHALL let an admin assign or change an accounting client's BDM owner from a settings/management surface (not only via the API).

#### Scenario: Admin sets a BDM on an accounting client
- **WHEN** an admin selects a BDM for an accounting client
- **THEN** that accounting client's BDM is updated and used as the default owner for its filings

### Requirement: Every preferable alert routes through the unified dispatcher
The system SHALL route every preferable alert event (not only the flagship subset) through the unified dispatcher so per-recipient channel preferences are honoured.

#### Scenario: Deadline cron honours preferences
- **WHEN** the task-deadline reminder cron runs
- **THEN** the alert for each recipient is delivered only on the channels their preferences enable for that event

#### Scenario: Invoice and payment events honour preferences
- **WHEN** an invoice is created, sent, or a payment is recorded
- **THEN** the resulting alert to each staff recipient is delivered only on the channels their preferences enable for that event

#### Scenario: Leave / WFH / daily-report events honour preferences
- **WHEN** a leave, WFH, or daily-report event fires
- **THEN** the resulting alert to each recipient is delivered only on the channels their preferences enable for that event

#### Scenario: Document share / request and filing-transition events honour client preferences
- **WHEN** the firm shares a document with a client, raises a document request, or a filing transitions to FILED / OVERDUE
- **THEN** the email portion of the resulting alert is delivered only when the client's preferences enable email for that event (the in-portal feed entry is always recorded)
