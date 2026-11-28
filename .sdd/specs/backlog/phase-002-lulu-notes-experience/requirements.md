# Phase 002 — LuLu Notes Experience, Presentation and Release Backlog

**Phase:** Phase 002 — LuLu Notes Experience  
**Created:** 2026-11-28  
**Source:** Owner walkthrough recording, 2026-11-28 (transcript reviewed in full)  
**Status:** 📝 DRAFT — BACKLOG CAPTURE  
**Approved:** UNAPPROVED — NO EXECUTION AUTHORITY  
**Depends On:** Phase 001 (architecture foundation), the deployed Hosting release and OTA `1.1.19`  
**Precedes:** Nothing yet; this backlog is the input to later phase selection

> This document records the owner's spoken brief as requirements. It does not authorize implementation, deployment, publication or merge. Items are grouped by surface and numbered for later phase slicing. Priorities are the agent's proposed ordering and remain subject to owner approval.

---

## 🎯 Phase Overview

**Goal:** Turn the current LuLu Notes build into a coherent, theme-consistent, demo-ready product whose landing page explains the technology credibly and whose in-app surfaces match the notebook metaphor, while keeping the privacy and offline story honest.

**Why This Phase Matters:** The FNB hackathon judging depends on a judge understanding, within minutes, that this is a real privacy-preserving notebook with a local-first decisions model, not a themed mockup. The owner also needs to demo the product on their own account, which currently fails because passkeys cannot be added to an existing Google-linked account.

**Duration Estimate:** Multiple sprints; slice per requirement group.  
**Complexity:** High (theming is cross-cutting; demo freshness touches data, seeds and insights).

---

## 📋 Requirements

### A. Landing page presentation

#### REQ-002.1: Crop the notebook preview instead of framing a short book

**User Story:**  
As a visitor, I need the notebook preview to read as a real, tall notebook that continues past the fold, so the page feels intentional rather than like a stubby mockup.

**Acceptance Criteria:**
1. WHEN the hero notebook is rendered THEN the frame appears on the top and sides only, with the bottom deliberately cropped by the section edge rather than closed with a visible bottom frame.
2. WHEN the preview state tabs are shown THEN they sit in the upper area of the notebook, above the previewed content.
3. WHEN the hero is measured on desktop and mobile THEN the crop frees vertical space compared with the current fully framed preview.
4. WHEN the user scrolls into the next section THEN the crop reads as a deliberate transition, not as a clipped card.

**Priority:** 🟡 HIGH

---

#### REQ-002.2: Show a technical section that explains how LuLu Notes actually works

**User Story:**  
As a judge or technically curious visitor, I need a concrete explanation of the privacy pipeline and platform support so I can believe the product is real.

**Acceptance Criteria:**
1. WHEN the technical section is read THEN it identifies the decisions model as the core technology and states clearly that it is designed to run locally, that this demo runs it in the cloud, and that it has been exercised locally in a browser and on a mobile device.
2. WHEN the section describes processing THEN it explains that personal identifying information is detected, scrubbed and concealed before any cloud or guide interaction, and that originals stay with the user.
3. WHEN the section describes offline use THEN it states the offline/on-device intent as a privacy advantage for South African users, without claiming that on-device inference is already shipped.
4. WHEN the section describes South African language support THEN it names the supported languages and the level of support, and does not claim coverage that has not been verified.
5. WHEN the section describes devices THEN it lists web, Android (direct APK preview download) and iOS (source build from GitHub, no direct download), and makes the Android/iOS difference explicit.
6. WHEN the section is presented THEN it uses a flow or diagram plus a short technology list rather than prose alone.
7. WHEN a claim is made THEN it is consistent with the deployed build and with `.sdd` evidence.

**Priority:** 🔴 CRITICAL

---

#### REQ-002.3: Transition the landing header into a floating document header on scroll

**User Story:**  
As a visitor, I need the header to visibly change state when I scroll so the page feels alive and content clearly passes behind it.

**Acceptance Criteria:**
1. WHEN the page is at the top THEN the header renders in its current flat, static presentation.
2. WHEN the user scrolls past the hero THEN the header transitions into a floating document/dock treatment with a distinct surface (including a dark treatment where the theme calls for it), and page content scrolls behind it.
3. WHEN the user scrolls back to the top THEN the header returns to its initial presentation.
4. WHEN the transition runs THEN it respects reduced-motion preferences and does not shift layout.

**Priority:** 🟡 HIGH

---

#### REQ-002.4: Make the LuLu Notes brand prominent, including the browser tab

**User Story:**  
As a visitor, I need to see and recognise the product name immediately, including in the browser tab, so the product is memorable and shareable.

**Acceptance Criteria:**
1. WHEN the landing page loads THEN the "LuLu Notes" wordmark/label is visually prominent in the header or hero.
2. WHEN the browser tab is shown THEN its title reads "LuLu Notes" (plus an optional short page descriptor), not a legacy name.
3. WHEN any page of the web app is open THEN the document title and metadata use the LuLu Notes name consistently.

**Priority:** 🟡 HIGH

---

#### REQ-002.5: Remove em dashes from product copy

**User Story:**  
As the owner, I need the copy to read in the product's voice, so I want em dashes removed from user-facing text.

**Acceptance Criteria:**
1. WHEN landing, onboarding and in-app copy is scanned THEN no em dash (—) appears in user-facing strings.
2. WHEN a sentence needed a break THEN it uses a comma, colon, full stop or parentheses instead.
3. WHEN code comments or developer-only text contain an em dash THEN it is out of scope for this requirement.

**Priority:** 🟢 MEDIUM

---

### B. Global theming

#### REQ-002.6: Apply the selected theme to the whole product, not just the landing hero

**User Story:**  
As a user, I need my chosen notebook theme to change every surface so the app feels like one object rather than a themed landing page with unrelated cards.

**Acceptance Criteria:**
1. WHEN Slate Studio, Warm Beige or Deep Forest is selected THEN every landing section, card, companion accent, private surface and in-app surface uses that theme's tokens.
2. WHEN the theme changes THEN no section keeps the previous theme's blue/slate accent unless that colour is part of the new theme.
3. WHEN a colour is used in a component THEN it resolves from a shared token (CSS custom property or theme map), not a hardcoded hex value.
4. WHEN the three themes are audited THEN each has a complete light and dark token set.
5. WHEN the app starts THEN the theme defaults to light, and dark mode is entered only by an explicit user choice or the existing system preference rule.
6. WHEN Deep Forest is selected THEN it is not treated as "dark by default"; it is a green light theme with its own dark variant.

**Priority:** 🔴 CRITICAL

---

#### REQ-002.7: Keep exactly three notebook themes and expose them in settings

**User Story:**  
As a user, I need a small, clear set of themes I can switch between from settings.

**Acceptance Criteria:**
1. WHEN settings are opened THEN the three notebook themes are selectable with names and swatches.
2. WHEN a theme is selected THEN the choice persists on the device and applies immediately across the app.
3. WHEN a fourth theme is considered THEN it is not added without owner approval.

**Priority:** 🟡 HIGH

---

### C. Identity and access

#### REQ-002.8: Allow an existing account to add a passkey or another sign-in method

**User Story:**  
As a user who signed in with Google, I need to register a passkey on this device so I can open protected content and use conceal/reveal.

**Acceptance Criteria:**
1. WHEN a signed-in account has no passkey THEN settings and the private gate offer "Add a passkey" with a working WebAuthn registration flow.
2. WHEN registration succeeds THEN the credential is bound to the current account and can be used for sign-in and private step-up.
3. WHEN the device uses a PIN, password, Face ID or fingerprint THEN the platform's user-verification prompt is used and explained in plain language.
4. WHEN a passkey cannot be added THEN the user sees a dismissible, non-technical explanation and a retry path.
5. WHEN the owner opens account security THEN the owner-only passkey visibility note is either explained or removed so it does not read as a bug.

**Priority:** 🔴 CRITICAL (blocks private, support and reveal demos)

---

#### REQ-002.9: Audit owner-only and admin surfaces

**User Story:**  
As the owner, I need to know why I can see AI access and admin panels so demo accounts never expose controls they should not.

**Acceptance Criteria:**
1. WHEN an ordinary account is signed in THEN AI access, model settings and admin diagnostics are not reachable.
2. WHEN the owner account is signed in THEN owner surfaces are labelled as owner-only.
3. WHEN a surface is gated by role THEN the gate is enforced in both UI and backend rules, and the gating rule is documented.

**Priority:** 🟡 HIGH

---

#### REQ-002.10: Email alerts and security notifications work

**User Story:**  
As a user, I need account and security emails to arrive so I trust the account is protected.

**Acceptance Criteria:**
1. WHEN a security-relevant event occurs THEN the configured email path sends the expected message.
2. WHEN delivery fails THEN the failure is recorded for the owner and is dismissible for the user.
3. WHEN email is unavailable THEN the app still functions and says so without exposing provider internals.

**Priority:** 🟢 MEDIUM

---

### D. Demo content, freshness and labels

#### REQ-002.11: Demo content is always relative to today

**User Story:**  
As a demo user, I need demo data to look current, so the notebook shows this week, last week and next week rather than fixed dates.

**Acceptance Criteria:**
1. WHEN demo Daily data is generated THEN the current week runs Sunday to Saturday and contains content for every day.
2. WHEN demo data is generated THEN a previous week and a future week are also populated.
3. WHEN the demo is opened on any date THEN the three weeks are recalculated relative to that date; no hardcoded week numbers or dates are used.
4. WHEN journals and stories are seeded THEN their timestamps are relative to today and stay plausible over time.
5. WHEN demo entries are shown THEN they are clearly labelled as demo, distinct from the user's own entries.

**Priority:** 🔴 CRITICAL

---

#### REQ-002.12: Demo data can be switched off

**User Story:**  
As a user who only wants the support tools, or who wants a clean notebook, I need to hide or disable demo data.

**Acceptance Criteria:**
1. WHEN demo data is disabled THEN demo entries and demo daily content are hidden and the user's own content remains.
2. WHEN demo data is enabled again THEN the current demo set returns without duplicating entries.
3. WHEN the choice is made THEN it persists on the device and in the account copy where applicable.
4. WHEN demo data is off THEN the Daily view shows the empty template described in REQ-002.15.

**Priority:** 🟡 HIGH

---

#### REQ-002.13: Refresh the signed-in account's copy of the demo catalogue

**User Story:**  
As the owner testing my own account, I need my account to receive the new demo entries so I can test the components as a real user would.

**Acceptance Criteria:**
1. WHEN the owner signs in after the catalogue update THEN the account's starter entries match the current master catalogue version.
2. WHEN an older catalogue version is detected THEN it is migrated or re-seeded, and superseded demo entries are removed.
3. WHEN the master catalogue changes THEN existing user copies are not silently overwritten with user edits lost.
4. WHEN seeding fails THEN the user sees a dismissible message and the owner receives a persisted notification.

**Priority:** 🔴 CRITICAL

---

### E. Home, Daily and non-time-bound tools

#### REQ-002.14: Let the user choose the start view

**User Story:**  
As a user, I need to choose whether the app opens on Home or Daily.

**Acceptance Criteria:**
1. WHEN the preference is unset THEN the app uses the agreed default.
2. WHEN the user selects Home or Daily THEN the next launch opens that view.
3. WHEN the preference is changed THEN it applies without a reload and persists per account/device.

**Priority:** 🟡 HIGH

---

#### REQ-002.15: Daily is a template the user can fill

**User Story:**  
As a user without demo data, I need an empty Daily layout that I can fill myself.

**Acceptance Criteria:**
1. WHEN Daily is opened with demo data off THEN it shows the same layout as the demo template with empty editable slots.
2. WHEN the user adds content THEN it is saved to their own account and survives reload.
3. WHEN the week changes THEN the template rolls to the new current week.

**Priority:** 🟡 HIGH

---

#### REQ-002.16: Separate time-bound Daily content from persistent Home content

**User Story:**  
As a user tracking things that are not tied to a date, such as films watched, I need persistent sections on Home rather than in Daily.

**Acceptance Criteria:**
1. WHEN content is time-bound THEN it lives in Daily.
2. WHEN content is progress-based or open-ended THEN it can live on Home, below the time-bound summary.
3. WHEN Home shows "Today's focus" THEN it reflects the current day's Daily activities.
4. WHEN a persistent section is added THEN it remains accessible regardless of the date.

**Priority:** 🟡 HIGH

---

#### REQ-002.17: Add real tools for placing sections and elements

**User Story:**  
As a user, I need to add tables, lists and other blocks, not only stickers, so I can shape the notebook around my life.

**Acceptance Criteria:**
1. WHEN the canvas tool tray is opened THEN it offers tables, lists, notes, stickers and other supported blocks.
2. WHEN a block is added THEN it can be positioned and moved on the canvas.
3. WHEN the left column is shown THEN its template stack is locked and not user-editable.
4. WHEN the right side grows THEN it scrolls vertically only, never horizontally.
5. WHEN a block type is not implemented THEN it is not shown as available.

**Priority:** 🟢 MEDIUM

---

### F. Journals, Stories and reading

#### REQ-002.18: Fix journal date and back-button collisions

**User Story:**  
As a reader, I need dates and controls to sit in clear, consistent places so the page does not look broken.

**Acceptance Criteria:**
1. WHEN a journal or story is open THEN the date is not underneath the back button.
2. WHEN a floating back control is present THEN page content is offset so nothing is obscured.
3. WHEN the date is shown on the left page THEN it is aligned to the page's right edge (or the agreed alignment) rather than cramped at the top-left.
4. WHEN the page is scrolled THEN the header and date do not overlap content.

**Priority:** 🟡 HIGH

---

#### REQ-002.19: Space story cards and make collections open on card click

**User Story:**  
As a user, I need story cards to be readable and collections to open when I click the card itself.

**Acceptance Criteria:**
1. WHEN story cards are listed THEN there is consistent vertical spacing between them.
2. WHEN a collection card is clicked THEN the collection opens; no separate "show collection" control is required.
3. WHEN a collection is open THEN it is visually distinct from the parent card (colour coding or equivalent).
4. WHEN the collection is open THEN the date/back-button rules from REQ-002.18 apply.

**Priority:** 🟡 HIGH

---

#### REQ-002.20: Page through stories across both pages with clear location

**User Story:**  
As a reader, I need previous/next to feel like turning pages in a book, and I need to know where I am.

**Acceptance Criteria:**
1. WHEN previous/next is used THEN the spread advances both pages as a book spread, not only one side.
2. WHEN a story or collection is open THEN the header shows the book/collection name.
3. WHEN deeper than the top level THEN a breadcrumb (or equivalent) shows the path back.
4. WHEN the view is an overview THEN the left page holds the list and the right page holds the preview.

**Priority:** 🟡 HIGH

---

#### REQ-002.21: Improve Library and Insights overviews

**User Story:**  
As a user, I need Library and Insights to work as overviews, not as lists without context.

**Acceptance Criteria:**
1. WHEN Library is opened THEN the left page supports search/filters and the right page shows results in the same spread language as other views.
2. WHEN Insights is opened THEN it summarises the current, previous and future demo weeks so the high-level picture is visible.
3. WHEN there is no data THEN an honest empty state explains what will appear.

**Priority:** 🟢 MEDIUM

---

### G. Writing, processing and Lu

#### REQ-002.22: Process completed paragraphs while writing

**User Story:**  
As a writer, I need my writing to be protected as I go, so I do not have to hide anything manually.

**Acceptance Criteria:**
1. WHEN the writer inserts two line breaks THEN the completed paragraph is sent for PII review and concealed above the cursor.
2. WHEN an entry is saved or closed THEN the whole entry is processed.
3. WHEN reveal mode is active THEN the writer can see the concealed text; otherwise it stays concealed.
4. WHEN processing fails THEN the paragraph is not silently discarded and the writer is told, dismissibly.
5. WHEN demo mode is active THEN completed paragraphs are processed by default.

**Priority:** 🔴 CRITICAL

---

#### REQ-002.23: Simplify composer inputs and keep Lu inline

**User Story:**  
As a writer, I need obvious inputs and a guide that does not throw me onto another page.

**Acceptance Criteria:**
1. WHEN the composer toolbar is shown THEN it offers typing, image, dictation and live speech as the primary inputs.
2. WHEN the overflow menu is shown THEN every action in it is understandable, or the menu is removed.
3. WHEN Lu is invoked from the composer THEN the interaction happens inline or in a panel, not by navigating away.
4. WHEN live speech is used THEN the user can start and stop it in place and see what was captured.

**Priority:** 🟡 HIGH

---

#### REQ-002.24: Extend entry composition beyond the current kinds

**User Story:**  
As a user, I need to add other components to an entry and choose where they go, including recurring ones.

**Acceptance Criteria:**
1. WHEN composing THEN the user can add supported components (list, table, media, sticker) and choose their position.
2. WHEN a component is marked recurring THEN the user can choose weekly persistence or a fresh copy each period.
3. WHEN a recurring component is created THEN the rule is visible and editable.
4. WHEN the recurrence model is not implemented THEN the option is not offered.

**Priority:** 🟢 MEDIUM

---

### H. Support

#### REQ-002.25: Make Support data match the demo and keep sharing under user control

**User Story:**  
As a user, I need support content that lines up with the demo stories, and I need to decide what is shared.

**Acceptance Criteria:**
1. WHEN Support is opened THEN its content matches the current demo catalogue and the seeded demo journals/stories.
2. WHEN Support data is updated THEN it is published to the backend catalogue, not only local files.
3. WHEN the user shares with Lu THEN only the scrubbed version is sent, and the user sees what will be shared before sending.
4. WHEN Lu responds THEN the interaction reads as a chat (reach out or research) and cites what was flagged without exposing originals.
5. WHEN the user declines to share THEN nothing leaves the device.

**Priority:** 🟡 HIGH

---

### I. Profile, appearance and app identity

#### REQ-002.26: Add appearance shortcuts beside notifications

**User Story:**  
As a user, I need a quick way to switch light and dark from the top bar, with themes still in settings.

**Acceptance Criteria:**
1. WHEN the header is shown THEN a light/dark shortcut sits beside notifications.
2. WHEN the shortcut is used THEN the effective appearance changes immediately and persists.
3. WHEN themes are changed THEN they remain in settings and are not duplicated in the header.

**Priority:** 🟢 MEDIUM

---

#### REQ-002.27: Allow the app icon to be changed on mobile

**User Story:**  
As a user who needs discretion, I need to change the app icon so the app does not advertise what it is.

**Acceptance Criteria:**
1. WHEN the user opens appearance settings on Android or iOS THEN a set of alternative icons is offered.
2. WHEN an icon is chosen THEN the home-screen icon changes on the supported platform.
3. WHEN the platform does not support icon switching THEN the option is hidden, not broken.
4. WHEN icons are shown THEN they read as a neutral note app and do not reveal the product's purpose.

**Priority:** 🟢 MEDIUM (mobile only)

---

### J. Release and distribution

#### REQ-002.28: Package Android and iOS builds and publish the source

**User Story:**  
As the owner, I need this revision packaged for both mobile platforms and pushed to GitHub so I can test on a handset.

**Acceptance Criteria:**
1. WHEN the release build runs THEN `dist/app` is built from the committed tree and synced into both native projects.
2. WHEN the Android build completes THEN a debug-signed APK is produced and its path and checksum are recorded.
3. WHEN the iOS build completes THEN the build number is incremented and the app is installed on the paired iPhone.
4. WHEN the work is pushed THEN the commit history is coherent and `main` is in sync with `origin/main`.
5. WHEN a public Android preview is published THEN the download link and checksum are updated; iOS remains source-build only.

**Priority:** 🔴 CRITICAL (immediate owner request)

---

## 🎯 Success Criteria for Phase 002

Phase 002 is COMPLETE when:

1. A first-time judge can read the landing page and explain the privacy pipeline, the local-first model and the three device paths without asking a question.
2. Switching between Slate Studio, Warm Beige and Deep Forest changes every surface, and each theme has a working light and dark mode.
3. The owner can add a passkey to their Google-linked account and complete a conceal/reveal demo on a phone.
4. Demo data always shows the current, previous and future week, and can be switched off.
5. Journals, Stories and Support read as one notebook: no overlapping dates, real collection navigation, current demo content.
6. Android and iOS builds exist for the accepted revision and the source is pushed.

---

## 📝 Dependencies & Assumptions

**Dependencies:**
- Owner to share the tactile/analog component library reference (audio dials, graphs) before the radio/audio work starts.
- New background and sign-in imagery will be generated separately; current imagery is Deep Forest-aligned and may clash with other themes until replaced.
- Internet radio or music integration depends on the chosen provider's API terms; no provider has been selected.
- Passkey addition depends on the backend WebAuthn registration endpoint accepting an authenticated existing account.
- Theme consistency depends on replacing remaining hardcoded component colours with shared tokens.

**Assumptions:**
- The deployed demo continues to run the decisions model in the cloud.
- Local/on-device inference is tested but not shipped; the technical section must say so.
- iOS distribution remains a source build from GitHub, not a direct download or TestFlight.
- Android remains a debug-signed preview APK.

**Risks:**
1. **Theme regression risk:** a token sweep can miss hardcoded colours in rarely used surfaces.
   - **Mitigation:** audit by grepping for hex values, then verify each theme on every route.
2. **Passkey lockout:** users who signed in with Google cannot reach private content.
   - **Mitigation:** treat REQ-002.8 as the first implementation item.
3. **Demo drift:** relative demo data can break if seeds keep absolute dates.
   - **Mitigation:** generate dates at seed time from the current date and test at week boundaries.
4. **Unsupported claims:** the technical section could overstate local inference or language coverage.
   - **Mitigation:** every claim maps to evidence in `.sdd/evidence/`.

---

## 🔐 Privacy & Security Model

**Data Classification:** Confidential (journal content), Restricted (protected/private entries and entity mappings).

**PII Risk:** [x] Yes

### Masking Strategy
- [x] Cloud processing receives scrubbed text only
- [x] Entity replacements come from the programmatic entity library
- [x] Protected originals stay device-side
- [x] Data minimisation: support sharing sends only the scrubbed selection the user confirms
- [x] Offline/on-device path is described as intent until shipped

---

## ✅ Approval Checkpoint

**🛑 STOP - DO NOT PROCEED TO DESIGN WITHOUT APPROVAL**

**Before proceeding, please confirm:**
1. Do these requirements match the walkthrough?
2. Which requirement groups should be sliced into the next active phase first?
3. Are the proposed priorities correct (theming, passkeys, demo freshness, stories/journals first)?

**Please respond with:**
- ✅ "Approved - proceed to Design"
- 🔄 "I have changes..." (specify changes)
- ❓ "I have questions..." (ask questions)

---

**Once approved, the next artifact is a Design document for the selected slice, not for the whole backlog.**
