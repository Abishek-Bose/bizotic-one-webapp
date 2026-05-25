# list-experience Spec

## Purpose

Deliver a consistent, fast list-page experience across the app: shared loading and empty states, accurate pagination counts with a user-controlled page size, automatic page reset when filters change, and exports that honor the active filters across every page rather than only the current view.

## Requirements

### Requirement: Consistent list loading and empty states
Migrated list pages SHALL show a skeleton placeholder while loading and a standard empty state when there are no results, using the shared components rather than per-page markup.

#### Scenario: Loading a list
- **WHEN** a list page is fetching its first page of data
- **THEN** a skeleton table is shown in place of rows

#### Scenario: No results
- **WHEN** a list query returns no rows
- **THEN** a standard empty state (icon, message, optional action) is shown instead of a blank table

### Requirement: Accurate pagination counts
Migrated list pages SHALL display the total result count and the current range, and SHALL let the user change the page size.

#### Scenario: Showing the range and total
- **WHEN** a paginated list has loaded
- **THEN** it shows the current range and the total number of matching records (e.g. "Showing 1–15 of 240")

#### Scenario: Changing page size
- **WHEN** the user selects a different page size
- **THEN** the list reloads with that page size and resets to the first page

### Requirement: Filter changes reset paging
When a list's filters or search change, the list SHALL return to the first page and reflect the new filters without a duplicate fetch.

#### Scenario: Applying a filter on a later page
- **WHEN** the user is on page 3 and changes a filter or the search term
- **THEN** the list returns to page 1 and shows results for the new filter

### Requirement: Filter-respecting export
Export from a list SHALL be able to include all records matching the active filters, not only the rows on the current page.

#### Scenario: Exporting a filtered list across pages
- **WHEN** the user exports a list that has more results than fit on one page
- **THEN** the export contains all records matching the current filters, scoped to the caller's organization
