# tally-import Spec

## Purpose

Let authorized staff bring existing accounting data into the CRM by uploading a Tally XML export and importing its ledger masters as organization-scoped clients, mapping opening balances, skipping duplicates, tolerating malformed rows, and restricting the operation to users permitted to create clients.

## Requirements

### Requirement: Import clients from a Tally XML export
The system SHALL let an authorized staff member upload a Tally XML export and import its ledger masters as clients in the caller's organization, scoped to that organization.

#### Scenario: Successful import
- **WHEN** a staff member uploads a valid Tally XML export
- **THEN** the system creates client records for the ledger masters in the caller's organization
- **AND** returns a summary of created, skipped and errored rows

#### Scenario: Opening balances mapped
- **WHEN** a ledger carries an opening balance
- **THEN** the imported client's opening balance reflects it

#### Scenario: Duplicates skipped
- **WHEN** an imported ledger matches an existing client (by GSTIN or name) in the organization
- **THEN** that row is skipped rather than duplicated

#### Scenario: Bad rows do not fail the whole import
- **WHEN** one ledger node is malformed
- **THEN** that row is reported as an error and the remaining rows still import

#### Scenario: Import is organization-scoped
- **WHEN** a staff member imports
- **THEN** all created clients belong only to the caller's organization

### Requirement: Authorized access only
The system SHALL restrict Tally import to authenticated staff permitted to create clients.

#### Scenario: Unauthorized blocked
- **WHEN** a user without client-create permission attempts a Tally import
- **THEN** the request is denied
