# staff-portal-management Spec

## Purpose

Give authorized staff control over the client portal from the staff client view: enabling, inviting, and revoking a client's portal access, and viewing and uploading documents for a client — all scoped to the caller's organization and gated by client-edit/create permissions.

## Requirements

### Requirement: Staff can enable, invite and revoke client portal access
The system SHALL let an authorized staff member enable client portal access for a client (sending an invite), and revoke it, from the staff client view.

#### Scenario: Enable and invite
- **WHEN** a staff member enables portal access for a client with a valid email
- **THEN** a portal user is created/activated for that client and an invite email is sent

#### Scenario: Revoke access
- **WHEN** a staff member revokes a client's portal access
- **THEN** that client's portal user is deactivated and can no longer sign in

#### Scenario: Authorization required
- **WHEN** a user without client-edit permission attempts to enable or revoke portal access
- **THEN** the request is denied

### Requirement: Staff can view and upload client documents
The system SHALL let staff view documents associated with a client and upload documents for them, scoped to the caller's organization.

#### Scenario: Staff views client documents
- **WHEN** a staff member opens a client's documents panel
- **THEN** they see documents for that client within their organization, including ones the client uploaded via the portal

#### Scenario: Staff uploads a document
- **WHEN** a staff member uploads a document for a client
- **THEN** it is stored against that client and becomes visible to the client in their portal

#### Scenario: Documents are organization-scoped
- **WHEN** staff list or upload client documents
- **THEN** only documents within the caller's organization are accessible
