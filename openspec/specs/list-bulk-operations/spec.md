# list-bulk-operations Spec

## Purpose

Let staff act on many records at once instead of one row at a time: multi-select on list rows surfaces a bulk action bar, and bulk status change, reassignment, and deletion apply across the selection while enforcing the same permissions as the equivalent single-row action and scoping strictly to the caller's organization.

## Requirements

### Requirement: Multi-select on list rows
Supported list pages SHALL let the user select multiple rows (and select/clear all on the page), and SHALL surface a bulk action bar while a selection exists.

#### Scenario: Selecting rows
- **WHEN** the user selects one or more rows
- **THEN** a bulk action bar appears showing the number selected and the available bulk actions

#### Scenario: Clearing the selection
- **WHEN** the user clears the selection
- **THEN** the bulk action bar is dismissed and no rows remain selected

### Requirement: Bulk status change, reassignment, and delete
The system SHALL apply a chosen bulk action (change status, reassign, or delete) to the selected records, enforcing the same permission as the equivalent single-row action.

#### Scenario: Bulk status change
- **WHEN** a permitted user applies a status change to selected records
- **THEN** all selected records in their organization are updated and the list reflects the change

#### Scenario: Bulk reassign
- **WHEN** a permitted user reassigns selected records to another owner/assignee
- **THEN** all selected records in their organization are reassigned

#### Scenario: Bulk delete is confirmed
- **WHEN** a user triggers a bulk delete
- **THEN** a confirmation showing the count is required before the records are deleted, and deletion reuses the same cleanup as a single delete

#### Scenario: Permission enforced
- **WHEN** a user without the relevant permission attempts a bulk action
- **THEN** the action is rejected

### Requirement: Bulk actions are organization-scoped
A bulk action SHALL affect only records belonging to the caller's organization, regardless of the ids supplied.

#### Scenario: Foreign ids ignored
- **WHEN** a bulk request includes ids that belong to another organization
- **THEN** those records are not affected and only the caller's own records are changed
