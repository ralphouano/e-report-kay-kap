# Accessible Admin Portal & Manual Review Queue Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a fully independent Admin Portal (`/admin`) for Barangay Officials with live notification overlays, a robust table of incident reports, hotline management, and complete review controls. Apply Inclusive Design standards (contrast, focus-states, ARIA, no emojis, sound mutes).

**Architecture:**
1. **Frontend Routing & View Separation:**
   * Modify `App.jsx` to load either the main Resident Portal or the `<AdminPortal />` view based on `window.location.pathname === '/admin'`.
   * Normal residents visiting the root route (`/`) will only see a clean portal without references to official admin layouts.
2. **Admin Portal View (`frontend/src/components/AdminPortal.jsx`):**
   * **Authentication Guard:** Prompt the official to sign in with their credentials (e.g. `official@camamanan.gov`). Cache the token. If a resident visits `/admin`, redirect/render the official login form.
   * **Incident Reports Table:**
     * Render a data grid of all reports with sorting, search inputs, and filters (by status, severity, and flagging).
     * Detail Inspect Drawer/Modal: Allows officials to preview private video/photos (signed URLs), view coordinates, change category, severity, adjust status, and clear flagged review reports.
   * **Live Notification Hub:**
     * Polling mechanism checking the backend reports count every 5 seconds.
     * Instantly shows slide-in alert notifications with sound effects. Includes a global mute switch for accessibility.
   * **Emergency Directory CRUD:**
     * Tab allowing officials to add or delete hotlines in real-time.
3. **Backend API Enhancements:**
   * Add `/api/hotlines/{id}` delete route in `routes/api.php`.
   * Expand `AdminController@updateStatus` to allow updating category, flagging status, and purok. If a report is cleared from the review queue (`flagged_for_review = false`), resume the `CheckDuplicateReport` job chain.
4. **Inclusive & Accessible UI Styling:**
   * Strict adherence to WCAG AA 4.5:1 text-to-background contrast.
   * Clear `:focus-visible` focus rings (at least 2px width) on all interactive controls.
   * SVG icons only (Lucide/Heroicon inline SVGs), respecting users with visual impairments.
   * Responsive breakpoints at 375px, 768px, 1024px, 1440px.

---

### Task 1: Backend Controllers and Routes Update

**Files:**
- Modify: `backend/routes/api.php`
- Modify: `backend/app/Http/Controllers/AdminController.php`

- [ ] **Step 1: Register delete hotline route in api.php**
- [ ] **Step 2: Expand AdminController@updateStatus logic**
  Update `updateStatus` to validate and update category, flagged status, and purok. Trigger the duplicate/severity check if cleared.

---

### Task 2: Implement AdminPortal View & Separated Routing

**Files:**
- Modify: `frontend/src/App.jsx`
- [NEW] Create: `frontend/src/components/AdminPortal.jsx`

- [ ] **Step 1: Update App.jsx to handle separated URL route rendering**
  Configure simple pathname checks to render the separate Admin Portal view.
- [ ] **Step 2: Create AdminPortal.jsx component**
  Write the login guard, reports table, live notification overlays, and hotline managers. Incorporate inclusive design patterns (keyboard nav, mute controls, contrast).

---

### Task 3: Verification & Walkthrough

- [ ] **Step 1: Confirm backend test suite passes**
- [ ] **Step 2: Generate Walkthrough updates**
