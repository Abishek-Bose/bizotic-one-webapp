## ADDED Requirements

### Requirement: Admin expenses page
The system SHALL display an expenses list at `/admin/expenses` showing all expenses across users, with filters by category, date range, and user.

#### Scenario: View all expenses
- **WHEN** an admin navigates to `/admin/expenses`
- **THEN** the system shows a table with: date, category, description, amount, user name, receipt link, with totals summary card

### Requirement: BDM expenses page
The system SHALL display a BDM-scoped expenses list at `/bdm/expenses` showing only the BDM's own expenses.

#### Scenario: View own expenses
- **WHEN** a BDM navigates to `/bdm/expenses`
- **THEN** the system shows only expenses created by that BDM

### Requirement: Add expense form
The system SHALL provide a form (modal or inline) for creating expenses with receipt upload.

#### Scenario: Create expense with receipt
- **WHEN** a user fills in category, amount, date, description, and uploads a receipt image
- **THEN** the system uploads the receipt to Cloudinary, creates the expense via POST `/api/expenses`, and refreshes the list

#### Scenario: Create expense without receipt
- **WHEN** a user submits an expense form without a receipt
- **THEN** the expense is created with receiptUrl as null

### Requirement: Expense categories
The system SHALL provide predefined expense categories: Travel, Food, Office Supplies, Communication, Software, Marketing, Miscellaneous.

#### Scenario: Select category
- **WHEN** a user opens the category dropdown in the expense form
- **THEN** the predefined categories are shown for selection
