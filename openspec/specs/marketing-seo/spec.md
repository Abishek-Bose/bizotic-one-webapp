# marketing-seo Spec

## Purpose

Drive organic acquisition by serving public, indexable marketing content — geo-targeted city landing pages, a GST-deadlines resource page, and a factual competitor-comparison page — and by exposing a sitemap, robots policy, and per-page metadata so search engines can discover and rank the public pages while keeping authenticated app routes out of the index.

## Requirements

### Requirement: Geo-targeted city landing pages
The system SHALL serve public, statically-generated city landing pages with unique, localized content and metadata for a curated set of cities.

#### Scenario: City page renders
- **WHEN** an unauthenticated visitor opens a supported city page
- **THEN** the page renders city-specific copy and a unique title/description without requiring login

#### Scenario: Unknown city
- **WHEN** a visitor requests a city not in the supported set
- **THEN** the system returns a not-found response

### Requirement: Resource and comparison pages
The system SHALL serve a public GST-deadlines resource page and a factual competitor-comparison page.

#### Scenario: GST deadlines page
- **WHEN** a visitor opens the GST-deadlines page
- **THEN** it lists current filing deadlines and is publicly accessible

#### Scenario: Comparison page is factual
- **WHEN** a visitor opens the comparison page
- **THEN** it presents only verifiable, non-disparaging product facts

### Requirement: Search-engine discoverability
The system SHALL expose a sitemap and robots policy and emit per-page metadata so marketing pages are indexable.

#### Scenario: Sitemap lists marketing URLs
- **WHEN** a crawler requests the sitemap
- **THEN** it includes the landing, pricing, features, security, solutions, city, GST-deadlines and comparison URLs

#### Scenario: Robots allows indexing of public pages
- **WHEN** a crawler requests the robots policy
- **THEN** public marketing routes are allowed and authenticated app routes are disallowed

#### Scenario: Pages carry metadata
- **WHEN** a marketing page is rendered
- **THEN** it includes a title, description and OpenGraph metadata
