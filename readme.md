# program-protocol-flex-master

Care coordination web application built with React and Vite. The repository organizes elder care records, check-in logs, reminders, alerts, summaries, team management, and authentication flows around modular layouts, policy definitions, and local JSON mock data.

## System Architecture

```text
+-------------------------------------------------------------------+
|                        Browser / Client                           |
|                    index.html -> src/main.jsx                     |
+-------------------------------------------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|                  App Shell, Theme & State Layer                   |
|   src/App.jsx | src/contexts/ThemeContext.jsx | src/store/        |
|   src/config/app.config.js | src/theme.css | src/index.css        |
+-------------------------------------------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|                   Router & Access Guard Layer                     |
|   src/router/index.jsx | src/router/route.utils.js                |
|   src/components/ProfileGuard.jsx                                 |
|   src/layouts/RootLayout.jsx | OwnerLayout.jsx | PublicLayout.jsx |
+-------------------------------------------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|                  Feature Pages & Shared Pickers                   |
|   src/pages/ (Home, Alerts, CheckIns, Elders, Reminders,          |
|   Summaries, Team, Settings, auth/*)                              |
|   src/components/care/ | src/components/ui/ | Pickers             |
+-------------------------------------------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|              Hooks, Permissions, Policies & Data Layer            |
|   src/hooks/ (useFetch, useFunction, useOwnerLayoutData,          |
|               useProfile, useIsMobile)                            |
|   src/services/permissions.js | src/services/userPermissions.js   |
|   src/services/policies/*.policy.js | src/services/sdk.js         |
|   src/services/mockData/*.json                                    |
+-------------------------------------------------------------------+
```

### Architectural Layers

| Layer | Files | Responsibility |
| --- | --- | --- |
| Entry & Build | `index.html`, `vite.config.js`, `jsconfig.json`, `components.json`, `package.json` | Boots the bundle and holds Vite, path, and component configuration. |
| Theme & State | `src/contexts/ThemeContext.jsx`, `src/store/index.js`, `src/store/userSlice.js`, `src/theme.css`, `src/index.css` | Manages theme state, active user slice, and design tokens. |
| Routing & Layouts | `src/router/index.jsx`, `src/router/route.utils.js`, `src/layouts/*`, `src/components/ProfileGuard.jsx` | Separates public, authentication, and authenticated owner shells. |
| Feature Modules | `src/pages/Alerts/*`, `CheckIns/*`, `Elders/*`, `Reminders/*`, `Summaries/*`, `Home.jsx`, `Team.jsx`, `Settings.jsx` | Implements list views, detail views, and create/edit dialogs or forms per entity. |
| Access & Policies | `src/services/permissions.js`, `src/services/userPermissions.js`, `src/services/policies/*` | Enforces entity-level rules across alerts, elders, logs, reminders, and summaries. |
| Data & SDK | `src/services/sdk.js`, `src/services/mockData/*.json`, `src/hooks/useFetch.js`, `src/hooks/useFunction.js` | Connects UI hooks to service calls and structured JSON fixtures. |

## Application Workflow

1. **Bootstrap**: `index.html` loads `src/main.jsx`, which mounts `src/App.jsx` along with `ThemeContext`, store setup, and router configuration.
2. **Route & Session Gate**: `src/router/index.jsx` and `src/router/route.utils.js` map paths into `RootLayout.jsx`, `PublicLayout.jsx`, `AuthLayout.jsx`, or `OwnerLayout.jsx`, while `ProfileGuard.jsx` and `useProfile.js` guard authenticated views.
3. **Authentication & Onboarding**: `src/pages/auth/` handles sign-in (`AuthPage.jsx`, `ProviderAuthPage.jsx`), callbacks (`Callback.jsx`), invitation acceptance (`AcceptInvitation.jsx`), email verification (`EmailVerification.jsx`), password flows (`ForgotPassword.jsx`, `PromptPassword.jsx`, `ResetPassword.jsx`, `ChangePassword.jsx`), and error states (`AccessDenied.jsx`, `ErrorPage.jsx`).
4. **Workspace Shell Hydration**: `useOwnerLayoutData.js` supplies shared workspace data to `OwnerLayout.jsx`, `UserMenu.jsx`, and `ThemeToggle.jsx`, showing `AppLoader.jsx` or `PageSkeleton.jsx` while loading.
5. **Entity Policy & Data Access**: Pages call `useFetch.js` and `useFunction.js`, backed by `src/services/sdk.js`, permission helpers (`permissions.js`, `userPermissions.js`), policy modules (`src/services/policies/*`), and mock datasets (`src/services/mockData/*.json`).
6. **CRUD Flows**:
   - Modal-based modules (`Alerts`, `CheckIns`, `Elders`, `Reminders`) pair a collection view (`*.jsx`), a detail view (`*Detail.jsx`), and a modal dialog (`*FormDialog.jsx`).
   - Page-based module (`Summaries`) splits collection (`Summaries.jsx`), detail (`SummaryDetail.jsx`), creation (`SummaryNew.jsx`), editing (`SummaryEdit.jsx`), and shared form logic (`SummaryForm.jsx`).

## Content-Driven UI Architecture

UI views are structured around domain entities, shared care primitives, and record-aware input pickers rather than isolated one-off templates.

### Entity-to-Dataset Mapping

| Domain Module | Views & Forms | Policy File | Mock Dataset |
| --- | --- | --- | --- |
| Alerts | `Alerts.jsx`, `AlertDetail.jsx`, `AlertFormDialog.jsx` | `alerts_c.policy.js` | `alerts_c.json` |
| Check-Ins | `CheckIns.jsx`, `CheckInDetail.jsx`, `CheckInFormDialog.jsx` | `logs_c.policy.js` | `logs_c.json` |
| Elders | `Elders.jsx`, `ElderDetail.jsx`, `ElderFormDialog.jsx` | `elders_c.policy.js` | `elders_c.json` |
| Reminders | `Reminders.jsx`, `ReminderDetail.jsx`, `ReminderFormDialog.jsx` | `reminders_c.policy.js` | `reminders_c.json` |
| Summaries | `Summaries.jsx`, `SummaryDetail.jsx`, `SummaryNew.jsx`, `SummaryEdit.jsx`, `SummaryForm.jsx` | `summaries_c.policy.js` | `summaries_c.json` |
| Team & Users | `Team.jsx`, `UserMenu.jsx`, `PeoplePicker.jsx` | `permissions.js`, `userPermissions.js` | `users.json` |

### Reusable UI Composition Tiers

- **Base Primitives (`src/components/ui/`)**: Standard layout, navigation, overlay, data display, chart, calendar, table, and feedback components configured alongside `components.json`.
- **Domain Care Primitives (`src/components/care/`, `src/lib/care.js`)**: `CareParts.jsx` and `OptionSelect.jsx` encapsulate domain-specific display parts and option selectors driven by entity values.
- **Data-Bound Pickers (`src/components/`)**: `LookupPicker.jsx`, `PeoplePicker.jsx`, `FilePicker.jsx`, `TagInput.jsx`, and `ApperIcon.jsx` bind form inputs directly to related records, users, files, tags, and icon keys.
- **Resilience & Adaptive States**: `error-boundary.jsx`, `empty.jsx`, `skeleton.jsx`, `PageSkeleton.jsx`, `AppLoader.jsx`, and `useIsMobile.js` adjust rendering based on loading status, empty datasets, runtime errors, and viewport width.

## Directory Structure

```text
program-protocol-flex-master/
├── .env
├── .gitignore
├── components.json
├── index.html
├── jsconfig.json
├── package.json
├── vite.config.js
├── public/
│   └── favicon.ico
└── src/
    ├── App.jsx
    ├── index.css
    ├── main.jsx
    ├── theme.css
    ├── components/
    │   ├── AppLoader.jsx
    │   ├── ApperIcon.jsx
    │   ├── FilePicker.jsx
    │   ├── LookupPicker.jsx
    │   ├── PageSkeleton.jsx
    │   ├── PeoplePicker.jsx
    │   ├── ProfileGuard.jsx
    │   ├── TagInput.jsx
    │   ├── ThemeToggle.jsx
    │   ├── UserMenu.jsx
    │   ├── care/
    │   │   ├── CareParts.jsx
    │   │   └── OptionSelect.jsx
    │   └── ui/
    │       ├── accordion.jsx
    │       ├── alert-dialog.jsx
    │       ├── alert.jsx
    │       ├── aspect-ratio.jsx
    │       ├── avatar.jsx
    │       ├── badge.jsx
    │       ├── breadcrumb.jsx
    │       ├── button.jsx
    │       ├── calendar.jsx
    │       ├── card.jsx
    │       ├── carousel.jsx
    │       ├── chart.jsx
    │       ├── checkbox.jsx
    │       ├── collapsible.jsx
    │       ├── command.jsx
    │       ├── context-menu.jsx
    │       ├── dialog.jsx
    │       ├── drawer.jsx
    │       ├── dropdown-menu.jsx
    │       ├── empty.jsx
    │       ├── error-boundary.jsx
    │       ├── hover-card.jsx
    │       ├── input-otp.jsx
    │       ├── input.jsx
    │       ├── label.jsx
    │       ├── menubar.jsx
    │       ├── navigation-menu.jsx
    │       ├── pagination.jsx
    │       ├── popover.jsx
    │       ├── progress.jsx
    │       ├── radio-group.jsx
    │       ├── resizable.jsx
    │       ├── scroll-area.jsx
    │       ├── select.jsx
    │       ├── separator.jsx
    │       ├── sheet.jsx
    │       ├── sidebar.jsx
    │       ├── skeleton.jsx
    │       ├── slider.jsx
    │       ├── sonner.jsx
    │       ├── switch.jsx
    │       ├── table.jsx
    │       ├── tabs.jsx
    │       ├── textarea.jsx
    │       ├── toggle-group.jsx
    │       ├── toggle.jsx
    │       └── tooltip.jsx
    ├── config/
    │   └── app.config.js
    ├── contexts/
    │   └── ThemeContext.jsx
    ├── hooks/
    │   ├── useFetch.js
    │   ├── useFunction.js
    │   ├── useIsMobile.js
    │   ├── useOwnerLayoutData.js
    │   └── useProfile.js
    ├── layouts/
    │   ├── OwnerLayout.jsx
    │   ├── PublicLayout.jsx
    │   └── RootLayout.jsx
    ├── lib/
    │   ├── care.js
    │   └── utils.js
    ├── pages/
    │   ├── Home.jsx
    │   ├── NotFound.jsx
    │   ├── Settings.jsx
    │   ├── Team.jsx
    │   ├── Alerts/
    │   │   ├── AlertDetail.jsx
    │   │   ├── AlertFormDialog.jsx
    │   │   └── Alerts.jsx
    │   ├── CheckIns/
    │   │   ├── CheckInDetail.jsx
    │   │   ├── CheckInFormDialog.jsx
    │   │   └── CheckIns.jsx
    │   ├── Elders/
    │   │   ├── ElderDetail.jsx
    │   │   ├── ElderFormDialog.jsx
    │   │   └── Elders.jsx
    │   ├── Reminders/
    │   │   ├── ReminderDetail.jsx
    │   │   ├── ReminderFormDialog.jsx
    │   │   └── Reminders.jsx
    │   ├── Summaries/
    │   │   ├── Summaries.jsx
    │   │   ├── SummaryDetail.jsx
    │   │   ├── SummaryEdit.jsx
    │   │   ├── SummaryForm.jsx
    │   │   └── SummaryNew.jsx
    │   └── auth/
    │       ├── AcceptInvitation.jsx
    │       ├── AccessDenied.jsx
    │       ├── AuthLayout.jsx
    │       ├── AuthPage.jsx
    │       ├── Callback.jsx
    │       ├── ChangePassword.jsx
    │       ├── EmailVerification.jsx
    │       ├── ErrorPage.jsx
    │       ├── ForgotPassword.jsx
    │       ├── PromptPassword.jsx
    │       ├── ProviderAuthPage.jsx
    │       └── ResetPassword.jsx
    ├── router/
    │   ├── index.jsx
    │   └── route.utils.js
    ├── services/
    │   ├── permissions.js
    │   ├── sdk.js
    │   ├── userPermissions.js
    │   ├── mockData/
    │   │   ├── alerts_c.json
    │   │   ├── elders_c.json
    │   │   ├── index.js
    │   │   ├── logs_c.json
    │   │   ├── reminders_c.json
    │   │   ├── summaries_c.json
    │   │   └── users.json
    │   └── policies/
    │       ├── alerts_c.policy.js
    │       ├── elders_c.policy.js
    │       ├── index.js
    │       ├── logs_c.policy.js
    │       ├── reminders_c.policy.js
    │       └── summaries_c.policy.js
    ├── store/
    │   ├── index.js
    │   └── userSlice.js
    └── utils/
        └── date.js
```

## Steps to Run This Project

### 1. Prerequisites

- Install Node.js (LTS version), which includes `npm`.
- Verify both commands in your terminal:

```bash
node -v
npm -v
```

### 2. Extract and Enter the Project Directory

Unzip the archive and change into the folder that directly contains `package.json` and `vite.config.js`:

```bash
cd path/to/program-protocol-flex-master
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Verify Environment and Data Sources

- Review `.env` and `src/config/app.config.js` before launching if connecting to an external backend.
- Inspect `src/services/sdk.js` and `src/services/mockData/index.js` when running locally against the included JSON fixtures (`alerts_c.json`, `elders_c.json`, `logs_c.json`, `reminders_c.json`, `summaries_c.json`, and `users.json`).

### 5. Start the Development Server

```bash
npm run dev
```

Open the local URL printed by Vite in your browser.

### 6. Build and Preview Production Output

```bash
npm run build
npm run preview
```

---

This is for informational purposes only. For medical advice or diagnosis, consult a professional. AI responses may include mistakes.
