# organization-tenancy Spec

## Purpose

Define the multi-tenant boundary for the CRM: every customer firm is an Organization, all tenant-scoped data is partitioned by `organizationId`, queries are centrally scoped to the caller's organization, organization identity travels in the auth token, and existing data is migrated into a default organization.

## Requirements

### Requirement: Organization is the tenant boundary
The system SHALL represent each customer firm as an `Organization` record, and every tenant-scoped data row SHALL belong to exactly one Organization via a non-null `organizationId`.

#### Scenario: New organization created on signup
- **WHEN** a new firm signs up
- **THEN** the system creates an Organization record with a unique id and slug
- **AND** the first user is created with `organizationId` set to that Organization

#### Scenario: Tenant-scoped record carries organizationId
- **WHEN** any Client, Task, Invoice, Deal, Lead, Activity, Attendance, or GST record is created
- **THEN** the record's `organizationId` is set to the creating user's organization
- **AND** the column is non-null at the database level

### Requirement: Queries are scoped to the caller's organization
The system SHALL ensure that read, update, and delete operations on tenant-scoped models only affect rows belonging to the caller's organization, enforced centrally rather than per-handler.

#### Scenario: Cross-tenant read returns nothing
- **WHEN** a user in Organization A requests a record that belongs to Organization B
- **THEN** the system returns no result (as if the record does not exist)
- **AND** no Organization B data is included in any list response

#### Scenario: Handler omitting an explicit filter is still scoped
- **WHEN** an API handler queries a tenant-scoped model without an explicit `organizationId` filter
- **THEN** the centralized scoping layer injects the caller's `organizationId`
- **AND** only the caller's organization's rows are returned

#### Scenario: Cross-tenant update is blocked
- **WHEN** a user in Organization A attempts to update or delete a record owned by Organization B
- **THEN** the operation affects zero rows and does not modify Organization B data

### Requirement: Organization identity travels in the auth token
The system SHALL include the user's `organizationId` and organization role in the JWT so edge middleware and handlers can resolve tenancy without an extra database round-trip, while billing-sensitive limit checks SHALL be re-validated against the database.

#### Scenario: Token carries organization context
- **WHEN** a user logs in
- **THEN** the issued JWT contains `organizationId` and `orgRole`
- **AND** `getAuthUser()` returns these fields

#### Scenario: Limit checks use live data, not the token
- **WHEN** the system enforces a plan limit
- **THEN** it reads the organization's subscription and counters from the database rather than trusting the token payload

### Requirement: Organization owner role
The system SHALL provide an `org-owner` role that is the highest-privilege role within an organization, scoped to that organization only and unable to access any other organization's data.

#### Scenario: Owner manages own organization
- **WHEN** an `org-owner` manages users, roles, or billing
- **THEN** the actions apply only within their own organization

#### Scenario: Owner cannot cross tenant boundary
- **WHEN** an `org-owner` attempts to access another organization's data or settings
- **THEN** the request is denied

### Requirement: Existing data is migrated into a default organization
The system SHALL migrate all pre-existing records into a single default Organization without data loss before tenant scoping is enforced.

#### Scenario: Backfill assigns default organization
- **WHEN** the tenancy migration runs against a pre-existing database
- **THEN** a single "Default Organization" is created
- **AND** every existing tenant-scoped row and user is assigned to it
- **AND** no rows are deleted or orphaned

#### Scenario: Non-null constraint applied after backfill
- **WHEN** the backfill completes
- **THEN** `organizationId` becomes non-null on all tenant-scoped tables
