# trial-billing-gating Spec

## Purpose

Gate application access for organizations whose trial has expired without an active paid subscription, redirecting them to an in-app upgrade surface while keeping billing, account, and logout routes reachable, and provide an in-app billing page to view plan/usage and start checkout.

## Requirements

### Requirement: Trial expiry gating
The system SHALL restrict application access for an organization whose trial has ended and which has no active paid subscription, redirecting it to an in-app upgrade surface while always allowing the billing, account, and logout routes.

#### Scenario: Trial expired, not subscribed
- **WHEN** a user from an organization whose `trialEndsAt` is in the past and whose subscription is not active opens an application route
- **THEN** they are redirected to the billing/upgrade page rather than the requested page

#### Scenario: Billing and logout always reachable
- **WHEN** an org is in the expired-trial state
- **THEN** the billing page, the billing API, account settings, and logout remain accessible so the user can subscribe or leave

#### Scenario: Active subscription unaffected
- **WHEN** an organization has an active paid subscription or is a grandfathered/internal plan
- **THEN** no trial gating is applied and all routes work normally

### Requirement: In-app upgrade and checkout
The system SHALL provide an in-app page where an authorized user can view the current plan and usage and start a checkout to subscribe or change plan, using the existing billing checkout flow.

#### Scenario: Start checkout from the billing page
- **WHEN** an authorized user selects a plan on the billing page
- **THEN** the system initiates the existing checkout flow for that plan and cycle

#### Scenario: Plan-limit error links to upgrade
- **WHEN** an action is blocked by a plan limit
- **THEN** the error response indicates an upgrade is required and the UI presents an upgrade call-to-action that routes to the billing page

#### Scenario: Org-scoped plan and usage
- **WHEN** the billing page loads
- **THEN** it shows the caller's own organization plan, status, and usage only
