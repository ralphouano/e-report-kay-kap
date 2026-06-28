# E-Sumbong UI/UX Overhaul & Professional Workspace Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Overhaul the user interfaces of E-Sumbong using the **UI/UX Pro Max Skill** guidelines. Integrate a professional multi-panel sidebar layout for the Admin Portal and design a premium, intuitive step-by-step reporting application for residents.

---

## Technical Specifications & UI/UX Principles

1. **Aesthetics & Theme:**
   * Premium warm/cool neutral palette with high contrast (text contrast ratio >= 4.5:1, WCAG AA compliant).
   * Glassmorphism highlights (`rgba(255, 255, 255, 0.85)` / `backdrop-filter: blur(12px)`) for card overlays.
   * Smooth micro-animations (hover transitions of 200ms using `cubic-bezier(0.4, 0, 0.2, 1)`).
   * Avoid emoji icons; use inline SVGs exclusively.
   * Responsive layout support across all breakpoints (375px, 768px, 1024px, 1440px).

2. **Admin Portal Sidebar Layout (`/admin`):**
   * **Sidebar Component:** Responsive dock-style sidebar with navigation links:
     * **Dashboard:** Key KPIs (total, pending, active, resolved, flagged counts) and recent activity quick-view list.
     * **Incident Management:** Incident audit list, multi-category searches, details inspector drawer.
     * **Incident Analytics:** Purok incident distribution charts, category breakdowns, monthly/weekly trends (built using lightweight CSS/SVG data bars to keep load times instantaneous).
      * **Notification Hub:** Live logs overview, alarm volume control settings.
      * **Hotline Settings:** Emergency telephone directories CRUD manager.
      * **Profile & Settings:** Display official account information (ID, Email, Role claim) and administrative preferences (theme toggles, notification preferences, session logs).

3. **Reporter UI Redesign (`/`):**
   * Redesign the report form as a multi-step stepper wizard (1: Snap Media, 2: Auto-Generate Details, 3: Verify & Submit).
   * Floating, interactive button inputs with loading states.
   * Sleek card grids for feed entries with category tags and status progress bars.

---

### Task 1: Style System Expansion (`index.css`)

**Files:**
- Modify: `frontend/src/index.css`

- [ ] **Step 1: Add dashboard grid, sidebar layout classes, and design elements**
  Add styles for `.admin-layout`, `.sidebar`, `.main-content`, steppers, progress bars, hover transitions, and dark/light responsive tokens.

---

### Task 2: Admin Portal Multi-Panel Refactoring (`AdminPortal.jsx`)

**Files:**
- Modify: `frontend/src/components/AdminPortal.jsx`

- [ ] **Step 1: Refactor AdminPortal structure with panels state and sidebar**
  Implement the sidebar navigation menu and mount the correct panels based on the active state (`dashboard`, `management`, `analytics`, `notifications`, `hotlines`, `settings`).
- [ ] **Step 2: Implement Dashboard overview panel**
  Provide metric cards and activity lists.
- [ ] **Step 3: Implement Incident Management panel**
  Migrate the audit table and inspect drawer.
- [ ] **Step 4: Implement Incident Analytics panel**
  Render visual representation metrics of incidents by Purok zone and incident categories.
- [ ] **Step 5: Implement Notification Hub panel**
  Include sound toggles and logs.
- [ ] **Step 6: Implement Profile & Settings panel**
  Create fields to show profile metadata claims (User ID, Email, Role status) and allow changing theme preferences (Light/Dark mode) or clearing cached sessions.

---

### Task 3: Resident Interface Overhaul (`ReportForm.jsx`, `Feed.jsx`, `App.jsx`)

**Files:**
- Modify: `frontend/src/components/ReportForm.jsx`
- Modify: `frontend/src/components/Feed.jsx`
- Modify: `frontend/src/components/HotlineList.jsx`
- Modify: `frontend/src/App.jsx`

- [ ] **Step 1: Overhaul ReportForm.jsx into step-by-step reporting stepper**
  Implement progressive wizard steps (1: Media Capture, 2: AI Details Generation, 3: Purok & Submit).
- [ ] **Step 2: Overhaul Feed.jsx card grid**
  Render reports with category badges, status bars, and formatted locations.
- [ ] **Step 3: Overhaul App.jsx Layout and tabs**

---

### Task 4: Verification & Walkthrough

- [ ] **Step 1: Run local Vite build to verify bundle success**
- [ ] **Step 2: Generate Walkthrough updates**
