# AI Generation Detection & Review Queue Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable Gemini to detect AI-generated images during pre-validation or submission, routing them to a manual review queue by setting a `flagged_for_review` database column, and suspending auto-processing severity jobs until cleared.

**Architecture:**
1. **Database Schema Update:**
   * Create a Laravel database migration to add `flagged_for_review` (boolean, default false) and `flag_reason` (string, nullable) columns to the `reports` table.
   * Add the new columns to the `Report` model fillable properties.
2. **Supabase SQL Specification:**
   * Update the select policy in `docs/superpowers/specs/supabase_setup.sql` to block flagged reports from the public feed:
     ```sql
     create policy "Users can read own reports or addressed public reports"
     on public.reports for select
     using (
       auth.uid() = user_id 
       or (status = 'addressed' and flagged_for_review = false)
     );
     ```
3. **Refined Multimodal Prompts (Task 1B):**
   * Update the Gemini prompts in both `MediaAnalysisController` and `ReportController` to scan for AI image characteristics (geometry anomalies, impossible lighting, dreamlike smoothness, blurred text) and return `"ai_generated_suspicion": true/false` and `"ai_generated_reason"`.
4. **Backend Controllers Integration:**
   * Modify `MediaAnalysisController@analyze` to return a `flagged => true` JSON response if the image is suspected of being AI-generated, without rejecting the report.
   * Update `ReportController@store` to receive and save the flagging attributes. If the pre-validation is skipped, execute the safeguard to detect AI suspicion. If flagged, save the report but suspend the `CheckDuplicateReport` and `ProcessReportSeverity` job chains.
5. **Frontend React Integration:**
   * Update `ReportForm.jsx` to parse and store `flagged` and `flag_reason` states.
   * Display a warning badge if the pre-validation AI flags the image.
   * Pass `flagged_for_review` and `flag_reason` fields during submission.

**Tech Stack:** PHP, Laravel 11, React (Vite)

---

### Task 1: Database Migration & Schema Update

- [ ] **Step 1: Generate migration file**

Run the artisan command to generate the database migration:
```bash
php artisan make:migration add_flagged_for_review_to_reports_table --table=reports
```

- [ ] **Step 2: Define migration table updates**

Identify the generated migration file and overwrite its contents to add `flagged_for_review` and `flag_reason` columns.

- [ ] **Step 3: Run migrations**

Execute `php artisan migrate` to apply the database changes.

- [ ] **Step 4: Update Report model fillable fields**

Add `flagged_for_review` and `flag_reason` to the `$fillable` array in `backend/app/Models/Report.php`.

---

### Task 2: Update Supabase Setup SQL Specification

- [ ] **Step 1: Modify select policy in supabase_setup.sql**

Update the select policy inside `docs/superpowers/specs/supabase_setup.sql`.

---

### Task 3: Integrate AI-Generation Prompt & Logic in MediaAnalysisController

**Files:**
- Modify: `backend/app/Http/Controllers/MediaAnalysisController.php`

- [ ] **Step 1: Update prompt and response parser in MediaAnalysisController**

* Append Task 1B definition to the prompt.
* Update schema in prompt to return `ai_generated_suspicion` and `ai_generated_reason`.
* Update `analyze()` method to return `flagged => true` and the reason if suspected.

---

### Task 4: Integrate Flag Handling in ReportController@store

**Files:**
- Modify: `backend/app/Http/Controllers/ReportController.php`

- [ ] **Step 1: Update validation rules and job suspension in ReportController**

* Accept `flagged_for_review` and `flag_reason` in validator.
* If safeguard check executes, include Task 1B in the prompt.
* Save the report with the flagged attributes.
* Skip dispatching `CheckDuplicateReport` job if the report is flagged for review.

---

### Task 5: Frontend UI React Components Integration

**Files:**
- Modify: `frontend/src/components/ReportForm.jsx`

- [ ] **Step 1: Update ReportForm states and submit handlers**

* Add `flaggedForReview` and `flagReason` states.
* On successful pre-validation, if `data.flagged` is true, display the warning and save state.
* Append the states to `formData` on submission.
