# pwa-installable Spec

## Purpose

Make the application installable as a Progressive Web App on supported devices and provide a service worker that enables offline navigation fallback and caches static assets safely, never caching API responses, so the installed app behaves like a standalone app and stays up to date.

## Requirements

### Requirement: Installable web app
The system SHALL provide a web app manifest and icons so the application can be installed to the home screen on supported devices, presenting as a standalone app.

#### Scenario: Manifest served
- **WHEN** a browser requests the web app manifest
- **THEN** it receives a valid manifest with the app name, icons, standalone display mode and a start URL

#### Scenario: Install prompt available
- **WHEN** a user visits on a PWA-capable browser
- **THEN** the browser offers to install the app, and the installed app launches in standalone mode

### Requirement: Service worker with safe caching
The system SHALL register a service worker that enables offline navigation fallback and caches static assets, while never caching API responses.

#### Scenario: Offline navigation fallback
- **WHEN** the device is offline and the user navigates the installed app
- **THEN** an offline fallback page is shown rather than a browser error

#### Scenario: API responses are never cached
- **WHEN** any `/api/*` request is made
- **THEN** the service worker passes it through to the network and does not serve a cached response

#### Scenario: New version activates
- **WHEN** a new service worker version is deployed
- **THEN** the updated worker activates and takes control without requiring a manual cache clear
