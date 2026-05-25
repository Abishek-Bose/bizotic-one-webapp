# filing-assignment Spec

## Purpose

Give every GST filing an explicit, visible owner so practice work can be distributed, tracked, and rebalanced across staff. Filings without an explicit owner fall back to the client's BDM (including accounting clients, which can themselves carry a BDM); filings with neither are shown as "Unassigned" rather than blank. Assignment changes are authorized, single or bulk, and strictly scoped to the caller's organization.

## Requirements

### Requirement: GST filings carry an explicit owner
The system SHALL let every GST filing be attributed to a specific staff user, and SHALL show that owner on the filings list.

#### Scenario: Filing displays its assignee
- **WHEN** a filing has an assigned staff owner
- **THEN** that owner is shown on the filing in the GST filings list

#### Scenario: Falling back to the client's BDM
- **WHEN** a client-linked filing has no explicit owner
- **THEN** the list shows the client's BDM as the effective owner until an explicit owner is set

#### Scenario: Unassigned is first-class
- **WHEN** a filing has no owner and its client has no BDM (or the filing is linked to an accounting client without a BDM)
- **THEN** it is shown as "Unassigned" rather than blank

### Requirement: Staff can assign and reassign a filing
The system SHALL let an authorized staff member set or change the owner of a filing, individually or in bulk.

#### Scenario: Assign one filing
- **WHEN** an authorized user picks an assignee for a filing
- **THEN** the filing's owner is updated and the change is visible to others

#### Scenario: Bulk reassign
- **WHEN** an authorized user selects multiple filings and reassigns them to a single staff member
- **THEN** all the selected filings (within the caller's organization) are reassigned

#### Scenario: Org-scoped
- **WHEN** an assignment request includes an assignee from another organization, or a filing id from another organization
- **THEN** the request does not change any data in another organization

### Requirement: Accounting clients can have an owner
The system SHALL let an accounting client carry a BDM owner, so filings linked only to accounting clients can be attributed.

#### Scenario: Accounting client BDM set
- **WHEN** an admin assigns a BDM to an accounting client
- **THEN** that BDM is the default owner used for the client's filings without an explicit assignee
