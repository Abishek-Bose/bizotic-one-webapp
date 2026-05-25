# marketing-site Spec

## Purpose

Serve public, unauthenticated marketing pages — a landing page, a pricing page with monthly/annual toggle and feature comparison, and supporting `/features`, `/about`, and `/security` pages — rendered outside the authenticated app shell.

## Requirements

### Requirement: Public landing page
The system SHALL serve a public landing page at the root path that does not require authentication and presents the product with a real dashboard screenshot, a walkthrough video, and primary calls to action.

#### Scenario: Unauthenticated visitor sees landing page
- **WHEN** an unauthenticated visitor navigates to `/`
- **THEN** the landing page is rendered without redirecting to `/login`
- **AND** it shows the product hero, a dashboard screenshot, a walkthrough video, and "Start free trial" / "Book a demo" calls to action

#### Scenario: Authenticated user routed to app
- **WHEN** an authenticated user navigates to `/`
- **THEN** the system routes them to their dashboard

### Requirement: Pricing page
The system SHALL serve a public pricing page with a monthly/annual toggle and a feature comparison table across plans.

#### Scenario: Toggle changes displayed prices
- **WHEN** a visitor toggles between monthly and annual billing
- **THEN** the displayed prices update to the selected cycle for every plan

#### Scenario: Feature comparison visible
- **WHEN** the pricing page loads
- **THEN** a feature comparison table lists what each plan includes
- **AND** the recommended plan is visually emphasized

### Requirement: Supporting marketing pages
The system SHALL serve public `/features`, `/about`, and `/security` pages without authentication.

#### Scenario: Marketing pages reachable
- **WHEN** an unauthenticated visitor navigates to `/features`, `/about`, or `/security`
- **THEN** each page renders without requiring login

#### Scenario: Marketing pages render outside the app shell
- **WHEN** a marketing page is rendered
- **THEN** it uses the marketing layout rather than the authenticated DashboardShell
