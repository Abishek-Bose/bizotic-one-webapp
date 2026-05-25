# ai-assist Spec

## Purpose

Provide advisory, human-approved AI assistance for compliance work: summarize GST notices and draft replies, narrate deterministically detected filing/ledger anomalies, and generate CMA-style draft reports — all scoped to the caller's organization, metered and plan-gated, and degrading gracefully when AI is not configured. AI never auto-files, auto-sends, or writes directly to compliance records.

## Requirements

### Requirement: AI is advisory and human-approved
The system SHALL treat all AI output as advisory drafts that a user reviews and explicitly accepts; AI SHALL never auto-file, auto-send, or write directly to compliance records.

#### Scenario: Draft requires acceptance
- **WHEN** the AI produces a notice reply or report draft
- **THEN** it is shown as editable text and is not saved to any compliance record until the user explicitly accepts it

#### Scenario: AI output is labelled
- **WHEN** AI-generated content is displayed
- **THEN** it is clearly marked as AI-generated and to be verified before use

### Requirement: GST notice summarization and reply drafting
The system SHALL, on request, summarize a GST notice and draft a reply using the organization's notice data, scoped to the caller's organization.

#### Scenario: Summarize a notice
- **WHEN** a user requests an AI summary for one of their notices
- **THEN** the system returns a plain-language summary and suggested next steps for that notice

#### Scenario: Only the caller's org data is used
- **WHEN** an AI request runs
- **THEN** only data from the caller's organization is included in the prompt

### Requirement: Filing/ledger anomaly flags
The system SHALL detect filing anomalies using deterministic rules and use AI only to explain and prioritize them.

#### Scenario: Mismatch flagged
- **WHEN** a filed GSTR-1 period has no corresponding GSTR-3B (or a monthly period is missing)
- **THEN** the system flags it and presents an AI-written explanation of the issue

#### Scenario: No false detection by AI alone
- **WHEN** no rule-based anomaly exists
- **THEN** the system reports none rather than inventing anomalies

### Requirement: CMA-style draft report
The system SHALL generate a draft CMA-style report from user-supplied financial inputs as an editable document.

#### Scenario: Generate a draft
- **WHEN** a user submits the required financial inputs
- **THEN** the system returns a structured draft report the user can edit and export

### Requirement: Metering, gating and graceful fallback
The system SHALL record per-organization AI usage, restrict AI features by plan, and degrade gracefully when AI is not configured.

#### Scenario: Usage recorded
- **WHEN** an AI call completes
- **THEN** an AI usage record is written for the organization with token counts

#### Scenario: Plan gate
- **WHEN** an organization without the AI feature attempts an AI action
- **THEN** the system declines with an upgrade prompt

#### Scenario: Not configured
- **WHEN** no AI key is configured and a user opens an AI feature
- **THEN** the feature shows an unavailable state and the rest of the app is unaffected
