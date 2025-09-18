# BICEPS Webapp PRD

## 1. Objective
The BICEPS Webapp enables individuals and managers to **track ratings over time**, visualize trends, and generate analytics. The goal is to improve self-awareness, facilitate manager insights, and provide actionable feedback using the BICEPS framework.

**Success Metrics:**
- User **adoption and engagement**
- **Net Promoter Score (NPS)** for user satisfaction

---

## 2. Users & Roles
- **Individual:** Can enter and update their own assessments, view personal trends, and export data.
- **Admin/Manager:** Can view and compare multiple individuals, see aggregated and side-by-side analytics, import/export data, and manage users.

---

## 3. Core Features

### 3.1 Data Capture
- **Fields captured:**
  - Principle (fixed BICEPS categories)
  - Description
  - Current Rating (High / Medium / Low)
  - Importance to You (High / Medium / Low)
  - Alignment (High / Medium / Low)
  - Ideas for Improvement
- **Multiple facets** evaluated per category (as in the spreadsheet)
- **Monthly snapshots** to track changes over time

### 3.2 Visualizations & Analytics
- **Spider (radar) charts** for individual and team ratings
- **Color-coding** based on rating (High = green, Medium = yellow, Low = red)
- **Aggregated team views** (averages across team members)
- **Side-by-side comparisons** of individuals

### 3.3 Guidance & Support
- Guidance and examples provided for each principle and facet to aid rating and improvement ideas

### 3.4 Data Management
- **Import:** From existing spreadsheet (setup/migration)
- **Export:** CSV or PDF
- **Privacy:** Individual data is private by default, visible only to the user and admins

### 3.5 Authentication & Security
- **Login:** Email/password and SSO (Google, Microsoft)
- **Data encryption:** At rest and in transit
- **Compliance:** GDPR

---

## 4. UX / UI Requirements
- Fully **responsive** for desktop and mobile
- **Manual updates** for monthly snapshots (no automated reminders)
- Clear visual cues (color coding, charts) to quickly identify gaps and trends

---

## 5. Technical Requirements
- **Hosting:** AWS
- **Future scalability:** Designed to accommodate additional users and features
- **Extensibility:** Future enhancements can include automated improvement suggestions

---

## 6. Constraints & Considerations
- **BICEPS principles remain fixed** for MVP
- **MVP focus:** tracking, analytics, visualization, export/import, guidance
- **Future enhancements:** AI-driven suggestions, benchmarking

---

## 7. Timeline & Milestones (To Be Determined)
- Define MVP scope
- Development sprints
- Internal testing and feedback
- Full launch

