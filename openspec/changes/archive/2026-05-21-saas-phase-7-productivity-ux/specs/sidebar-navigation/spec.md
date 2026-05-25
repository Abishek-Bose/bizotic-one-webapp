## ADDED Requirements

### Requirement: Sidebar search
The sidebar SHALL let the user filter navigation items by typing, showing only matching links across sections.

#### Scenario: Filtering the nav
- **WHEN** the user types in the sidebar search box
- **THEN** only navigation items whose label matches are shown

#### Scenario: Clearing search
- **WHEN** the search box is cleared
- **THEN** the full navigation is restored

### Requirement: Favorites and recents
The sidebar SHALL let the user pin favorite items and SHALL surface recently visited items, persisted on the user's device.

#### Scenario: Pinning a favorite
- **WHEN** the user pins a navigation item
- **THEN** it appears in a Favorites group and remains pinned on the next visit

#### Scenario: Recents populated
- **WHEN** the user navigates to a page
- **THEN** that page appears in a Recents list for quick return

### Requirement: Correct active highlighting
The sidebar SHALL highlight the navigation item matching the current location, including when items differ only by query string.

#### Scenario: Query-string item highlighted
- **WHEN** the current URL matches a navigation item that is distinguished by its query string
- **THEN** that specific item is highlighted rather than every item sharing the base path

### Requirement: Permission and privacy filtering preserved
Sidebar search, favorites, and recents SHALL only ever show items the user is allowed to see.

#### Scenario: Hidden items excluded
- **WHEN** an item is hidden by permission or privacy settings
- **THEN** it does not appear in search results, favorites, or recents
