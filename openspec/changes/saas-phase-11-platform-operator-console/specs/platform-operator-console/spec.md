## ADDED Requirements

### Requirement: Cross-tenant operator role
The system SHALL provide a distinct platform-owner role whose holders can list and operate on every customer organization, separate from any per-organization admin role and not grantable through the per-organization user-permissions UI.

#### Scenario: Platform-owner sign-in lands on the operator console
- **WHEN** a user with the platform-owner role signs in
- **THEN** they land on the operator console rather than a per-organization dashboard

#### Scenario: Per-organization admin cannot reach the operator console
- **WHEN** an organization admin (or any non-platform-owner user) requests the operator console or its endpoints
- **THEN** the request is refused

### Requirement: List of every customer organization
The operator console SHALL show every customer organization with its plan, subscription status, trial-end date, and active user count, supporting search and pagination, and SHALL show aggregate counters (total, active, trialing, past-due).

#### Scenario: Console lists all firms
- **WHEN** a platform-owner opens the operator console
- **THEN** every customer organization is listed with its plan, status, trial-ends, and user count

#### Scenario: Counters reflect current totals
- **WHEN** the console loads
- **THEN** aggregate counters for total firms, currently trialing firms, and past-due firms are shown

### Requirement: Operator actions on a customer organization
The system SHALL let a platform-owner suspend or resume a customer's subscription, change its plan, and extend its trial, with a required reason captured for each action.

#### Scenario: Suspend a customer
- **WHEN** a platform-owner suspends a customer with a reason
- **THEN** the customer's subscription status changes to paused and the action is recorded in the operator audit log

#### Scenario: Resume a customer
- **WHEN** a platform-owner resumes a previously suspended customer
- **THEN** the subscription status is restored and the action is recorded

#### Scenario: Change a customer's plan
- **WHEN** a platform-owner changes a customer's plan
- **THEN** the subscription's plan is updated to the chosen catalog plan and the action is recorded

#### Scenario: Extend a customer's trial
- **WHEN** a platform-owner extends a customer's trial by a number of days
- **THEN** the trial-end date moves forward by that many days and the action is recorded

### Requirement: Operator audit log
The system SHALL record every cross-tenant operator action with the operator id, action, target organization (and target user when applicable), payload, and timestamp, and SHALL expose this log to platform-owners.

#### Scenario: Audit row written
- **WHEN** any operator action completes
- **THEN** an audit row is created identifying the operator, the target, the action, and the parameters

#### Scenario: Audit log visible
- **WHEN** a platform-owner opens the audit log
- **THEN** all operator actions are listed, most recent first, with search and pagination

### Requirement: Per-organization isolation outside the operator lane is preserved
The existence of the operator lane SHALL NOT relax the per-organization isolation of any other endpoint, page, or query in the application.

#### Scenario: Existing tenant scoping unchanged
- **WHEN** any endpoint outside the operator namespace is called
- **THEN** it continues to scope its data to the caller's organization exactly as before
