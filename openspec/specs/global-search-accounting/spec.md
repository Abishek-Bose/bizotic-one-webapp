# global-search-accounting Spec

## Purpose

Extend the application's global search so it covers accounting and billing entities — invoices by number and clients/accounting clients by GSTIN — alongside existing entity types, with every result organization-scoped and tagged by type.

## Requirements

### Requirement: Search covers accounting entities
The system's global search SHALL find invoices by number, and clients/accounting clients by GSTIN, in addition to existing entity types, scoped to the caller's organization.

#### Scenario: Find an invoice by number
- **WHEN** a user searches for an invoice number
- **THEN** the matching invoice from their organization appears in the results

#### Scenario: Find a party by GSTIN
- **WHEN** a user searches for a GSTIN
- **THEN** the matching client or accounting client from their organization appears in the results

#### Scenario: Results stay organization-scoped
- **WHEN** any global search runs
- **THEN** only entities belonging to the caller's organization are returned

#### Scenario: Result types are distinguishable
- **WHEN** results of different types are shown
- **THEN** each result indicates its type (e.g. invoice, GSTIN/party) so the user can pick the right one
