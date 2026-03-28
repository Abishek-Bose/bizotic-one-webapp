## ADDED Requirements

### Requirement: Update item
The system SHALL allow updating an item via PUT `/api/items/[id]` (admin only).

#### Scenario: Update item details
- **WHEN** an admin sends PUT with updated name, price, and stock quantity
- **THEN** the system updates the item and returns the updated record

#### Scenario: Non-admin cannot update
- **WHEN** a BDM or member attempts PUT on an item
- **THEN** the system returns 403

### Requirement: Delete item
The system SHALL allow deleting an item via DELETE `/api/items/[id]` (admin only), only if the item has no invoice references.

#### Scenario: Delete unused item
- **WHEN** an admin deletes an item that has no InvoiceItem references
- **THEN** the item is deleted and 200 is returned

#### Scenario: Cannot delete item used in invoices
- **WHEN** an admin attempts to delete an item referenced by InvoiceItem records
- **THEN** the system returns 400 with "Cannot delete item used in invoices"

### Requirement: Create item category
The system SHALL allow creating item categories via POST `/api/items/categories` (admin only).

#### Scenario: Create new category
- **WHEN** an admin sends POST with name "Electronics"
- **THEN** the system creates the category and returns it

#### Scenario: Duplicate category name
- **WHEN** an admin sends POST with a name that already exists
- **THEN** the system returns 400 with "Category already exists"

### Requirement: Create item unit
The system SHALL allow creating item units via POST `/api/items/units` (admin only).

#### Scenario: Create new unit
- **WHEN** an admin sends POST with name "Kilogram" and shortName "Kg"
- **THEN** the system creates the unit and returns it

#### Scenario: Duplicate unit name
- **WHEN** an admin sends POST with a name that already exists
- **THEN** the system returns 400 with "Unit already exists"
