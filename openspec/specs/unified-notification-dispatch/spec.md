# unified-notification-dispatch Spec

## Purpose

Route every preferable alert through a single dispatcher driven by one catalog of alert events, so the settings UIs and the runtime sender stay in lockstep. The dispatcher resolves each recipient's effective channel preferences, fans out across the enabled channels, and never lets a per-channel failure block other channels or the caller's request. Transactional sends (auth, signup verification, login OTP, portal invite, demo-lead sales alert, trial drips) bypass preferences and are delivered on their predefined channel.

## Requirements

### Requirement: Single dispatcher for preferable alerts
The system SHALL route every preferable alert through one dispatcher that resolves the recipient's effective channel preferences and fans out to the configured channels.

#### Scenario: Dispatcher honours preferences
- **WHEN** the dispatcher is called for a recipient whose preferences disable a channel for that event
- **THEN** no message is sent on that channel for that event

#### Scenario: Dispatcher fans out across enabled channels
- **WHEN** the dispatcher is called for a recipient whose preferences enable multiple channels for that event
- **THEN** the message is sent on every enabled channel for that event

### Requirement: One catalog defines every alert event
The system SHALL maintain a single catalog of alert events (label, module, audience, default channels, and per-channel send mappings) that drives both the dispatcher and the settings UIs.

#### Scenario: Settings UI lists the catalog
- **WHEN** a settings page renders the event matrix
- **THEN** it lists exactly the events from the catalog, grouped by module, with each event's label

#### Scenario: Unknown event is refused
- **WHEN** a caller dispatches an event that is not in the catalog
- **THEN** no message is sent and the unknown event is logged

### Requirement: Dispatcher is non-blocking
A failure on one channel SHALL NOT block other channels or the caller's request.

#### Scenario: One channel fails
- **WHEN** one channel raises an error during fan-out
- **THEN** the other channels still attempt to deliver and the caller's request continues

### Requirement: Transactional sends bypass preferences
Auth, signup verification, login OTP (portal), portal invite, demo-lead sales alert, and trial-drip emails SHALL be sent directly and SHALL NOT be subject to per-recipient preferences.

#### Scenario: Transactional event ignores preferences
- **WHEN** a transactional event fires
- **THEN** it is delivered on its predefined channel regardless of any preference setting
