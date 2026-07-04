# E-Sumbong Barangay Incident Reporting & Routing System

E-Sumbong is a modern, real-time, and mobile-friendly community incident reporting, classification, and routing database developed for **Barangay Camaman-an, Cagayan de Oro City**. It empowers residents to capture and submit neighborhood incidents (flooding, fires, road damage, public nuisances) while providing barangay officials with an automated, AI-assisted workspace to audit submissions, review coordinates, manage hotlines, and monitor incident hotspots.

---

## 💻 Tech Stack

* **Frontend:** React.js (Vite Single Page Application), Styled with custom Vanilla CSS frameworks (WCAG AA 4.5:1 contrast-compliant design system).
* **Backend:** Laravel 13 (stateless RESTful API).
* **AI Engine:** Google Gemini 2.5 Flash API (used for multimodal media extraction, incident summarization, duplicate checking, and generative AI detection).
* **Database:** Local MySQL/MariaDB database (primary transactional) & Supabase PostgreSQL (real-time publications & secure asset tracking).
* **Storage & Auth:** Supabase Storage (Private Buckets) & Supabase Auth (ES256 JWKS Key Resolution).

---

## 🌟 Key Features

### 1. Resident Portal & Media Stepper Wizard
* **Cross-Platform Shutter Capture:** Auto-detects device user-agents. Mobile users are presented with native camera access (`capture="environment"`), while desktops fall back to standard file upload pickers.
* **Optional Geotagging & Suggester:** Captures latitude and longitude coordinates silently at the shutter-release click. Utilizes OpenStreetMap's Nominatim API to reverse-geocode coordinates and auto-suggests the resident's location Purok (Purok 1–8) instantly.
* **Interactive Media Loader:** Supports uploading up to 5 photos or a single video file (enforces 5–20s duration and 15MB size limits client-side). Includes a skeleton loading card with shimmer animations.
* **Duplicate AI Prevention:** Implements a token-saving pre-validation bypass. The backend validates an `ai_pre_validated_at` timestamp (valid for 10 minutes) on final submission to prevent double billing on identical media uploads.

### 2. Gemini Multimodal Video & Image Pipelines
* **Resumable Video Handshake:** Streams large video recordings to the Gemini File API (`/upload/v1beta/files`) using a two-step resumable protocol.
* **ACTIVE Processing Loop:** Polls the uploaded video state at 2-second intervals, waiting until status is `'ACTIVE'` before passing the media uri to content generation endpoints.
* **AI-Generated Image Detection (Task 1B):** Scans submissions for generative AI indicators (warped geometries, smooth surfaces, nonsensical text). Suspected media routes automatically to a manual review queue.

### 3. Queue Workers & Background Processes
* **Chained Auditing Jobs:** Offloads tasks into isolated queues. `CheckDuplicateReport` compares new items with 48h history, then chains into `ProcessReportSeverity` (which updates classifications).
* **Chained Job Suspensions:** Reports flagged as suspected AI-generations automatically bypass background calculations. The jobs are suspended until cleared by officials.

### 4. Accessible Admin Portal (`/admin`)
* **Visual Navigation Sidebar:** Completely isolated from resident pages, incorporating multi-panel tabs:
  * **Dashboard:** Real-time KPI stats counter (total reports, pending audits, responding status, resolved counts, review flags) and recent activity logs.
  * **Incident Management:** Auditing board with keyword search queries, filters, and inspector drawer to override severities, update purok zones, approve flags, or view private media.
  * **Incident Analytics:** Rendered SVG graphs displaying Purok hotspot distributions and category breakdown counts.
  * **Notifications Hub:** Shows system activity logs, chime alert test tools, and volume settings.
  * **Emergency Hotlines:** CRUD configuration manager for telephone directory entries.
  * **Profile & Settings:** Account details claims and light/dark theme preference toggle.
* **Audio Alerts Synthesizer:** Instantly plays synthesized chiming sounds via the Web Audio API on new background reports detection, complete with an accessible global mute switch.

### 5. Private Storage Bucket & RLS Policies
* **Feed Exclusions:** The Supabase PostgreSQL database restricts public feeds using Row-Level Security select query policies, hiding flagged review items:
  ```sql
  create policy "Users can read own reports or addressed public reports"
  on public.reports for select
  using (
    auth.uid() = user_id 
    or (status = 'addressed' and flagged_for_review = false)
  );
  ```
* **Private Bucket Handshake:** Media assets are stored in a private `incident-media` bucket. Access requires requesting short-lived, signed resource URLs generated on-demand.

---

## 🛠️ Installation & Setup

### A. Prerequisites
* PHP >= 8.3 & Composer
* Node.js >= 20 & npm
* MySQL / MariaDB Server
* Supabase Account & Database

### B. Backend Configurations
1. Clone the project and navigate to the backend directory:
   ```bash
   cd backend
   composer install
   ```
2. Copy the environment variables template and configure the services:
   ```bash
   cp .env.example .env
   ```
   * *Configure MySQL connection parameters (`DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`).*
   * *Configure Gemini API credentials (`GEMINI_API_KEY`).*
   * *Configure Supabase credentials (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).*
3. Run the database migrations:
   ```bash
   php artisan migrate
   ```
4. Start the queue workers:
   ```bash
   php artisan queue:work --queue=notifications,ai
   ```
5. *(Production)* Copy the Supervisor queue monitor configurations:
   ```bash
   cp supervisor/laravel-worker.conf /etc/supervisor/conf.d/laravel-worker.conf
   sudo supervisorctl reread && sudo supervisorctl update
   ```

### C. Frontend Configurations
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   npm install
   ```
2. Configure the API endpoint and Supabase targets in `src/config.js` and `src/supabase.js`.
3. Start the local Vite development server:
   ```bash
   npm run dev
   ```
4. Run the production bundler to verify compliance:
   ```bash
   npm run build
   ```

---

## 🧑‍💻 Usage & Testing

* **Resident Reporting Portal:** Open `http://localhost:5173/` in your browser. Snap or upload media, auto-generate details via Gemini, review data, and submit.
* **Barangay Admin Portal:** Open `http://localhost:5173/admin`. Log in with official credentials to audit incident queues:
  * **Email:** `official@camamanan.gov`
  * **Password:** `CamamananOfficial2026!`
