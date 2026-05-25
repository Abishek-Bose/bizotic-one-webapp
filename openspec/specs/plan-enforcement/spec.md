# plan-enforcement Spec

## Purpose

Enforce the active subscription plan's limits: block seat and workboard creation beyond plan limits with upgrade prompts, meter GST notice-fetch credits (with overage accrual), and surface plan/seat/credit usage in the application shell.

## Requirements

### Requirement: Seat and workboard limits enforced
The system SHALL enforce the active plan's user and workboard limits, blocking actions that would exceed them and prompting an upgrade.

#### Scenario: Adding a user within limit
- **WHEN** an organization below its plan's user limit adds a user
- **THEN** the user is created successfully

#### Scenario: Adding a user over limit
- **WHEN** an organization at its plan's user limit attempts to add another user
- **THEN** the system blocks the action and surfaces an upgrade prompt

#### Scenario: Creating a workboard over limit
- **WHEN** an organization at its workboard limit attempts to create another workboard
- **THEN** the system blocks the action and surfaces an upgrade prompt

### Requirement: GST notice-fetch credit metering
The system SHALL meter every Masters India `trackReturns` and `searchGstin` call against the organization's GST notice-fetch credit balance, logging each call and decrementing the balance. When the balance is exhausted the call SHALL still proceed (allow + bill overage later) and an overage counter SHALL accrue.

#### Scenario: Credit consumed on GST call
- **WHEN** a GST `trackReturns` or `searchGstin` call is made with credits remaining
- **THEN** the system logs the call and decrements the organization's credit balance by one

#### Scenario: Overage accrues at zero balance
- **WHEN** a GST call is made with zero remaining credits
- **THEN** the system still performs the call, logs it with `billedCredit = false`, and increments the organization's overage counter
- **AND** the dashboard reflects that the organization is in overage

#### Scenario: Credits reset on billing period
- **WHEN** a new billing period begins for the organization
- **THEN** the GST credit balance is reset to the plan's allotment and the overage counter is reset to zero

### Requirement: Usage visibility
The system SHALL display the organization's current plan, seat usage, and remaining GST credits in the application shell.

#### Scenario: Usage shown in dashboard
- **WHEN** a user views the dashboard shell
- **THEN** the current plan, seats used versus allowed, and remaining GST credits are displayed
