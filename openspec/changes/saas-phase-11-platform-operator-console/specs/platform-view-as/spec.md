## ADDED Requirements

### Requirement: Time-bounded support impersonation
The system SHALL let a platform-owner start a "view as" session for a specific user in a specific customer organization, automatically expiring the session after a bounded time, and SHALL refuse to impersonate another platform-owner.

#### Scenario: Start a support session
- **WHEN** a platform-owner starts a view-as session for a chosen target user in a target organization
- **THEN** their session is replaced by one that acts as the target user, with an automatic expiry

#### Scenario: Cannot impersonate another platform-owner
- **WHEN** a platform-owner attempts to view-as another platform-owner
- **THEN** the request is refused

#### Scenario: Auto-expiry
- **WHEN** a view-as session reaches its expiry
- **THEN** it is no longer accepted as a valid session and the user must sign in again

### Requirement: Unmissable support-session banner on every page
The system SHALL render a clearly visible banner on every authenticated page during a support session, naming the operator and the target user, with a single-click control to end the session.

#### Scenario: Banner on staff pages
- **WHEN** an authenticated staff page renders during a support session
- **THEN** the banner is shown identifying the operator, the target user, and offering an "End support session" control

#### Scenario: Banner on portal pages
- **WHEN** an authenticated portal page renders during a support session
- **THEN** the same banner is shown

#### Scenario: Banner disappears immediately when the session ends
- **WHEN** the operator ends the support session
- **THEN** the banner is gone on the next render and the operator's own session is restored

### Requirement: Per-write attribution during support sessions
The system SHALL record every mutating action made during a support session in the operator audit log with the operator's id, regardless of the target user the session is acting as.

#### Scenario: Write during support session
- **WHEN** the impersonated user (driven by the operator) performs a mutating action
- **THEN** the action is recorded in the operator audit log naming the operator who started the session

#### Scenario: Audit attribution survives session end
- **WHEN** the support session ends after writes were made
- **THEN** the audit rows remain and still attribute the writes to the operator

### Requirement: Tenant isolation is preserved during impersonation
The system SHALL continue to enforce per-organization scoping during a support session — the impersonated user only sees and acts on data from their own organization.

#### Scenario: Impersonated session is scoped to the target org
- **WHEN** the operator acts during a support session
- **THEN** only data from the target user's organization is read or written, exactly as if that user were signed in themselves
