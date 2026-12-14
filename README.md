# IssueFlow – Project & Issue Management Platform

IssueFlow is a MERN-stack application designed to help software teams manage projects, track issues, collaborate with team members and monitor project progress.

It provides a centralized platform for project management, issue tracking, team collaboration, notifications, analytics and risk monitoring.

**GitHub Repository:** [IssueFlow](https://github.com/Adhithya123-bit/IssueFlow-)

## 1. Problem Statement

Managing projects, tasks, deadlines and team responsibilities across different tools can make it difficult to track progress and identify potential delays.

IssueFlow addresses this problem by providing a centralized platform where teams can organize projects, assign issues, collaborate, monitor activities and identify potential project risks.

## 2. Features and Functionality

**Authentication and Authorization**
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected routes and APIs.
- Project ownership and membership-based access control.

**Project Management**
- Create, update, view and delete projects.
- Add and remove project members.
- Manage project details and status.
- Control project access based on ownership and membership.

**Issue Management**
- Create, update, view and delete issues.
- Assign issues to project members.
- Set priorities: Low, Medium, High and Critical.
- Track statuses: To Do, In Progress, In Review and Done.
- Set due dates.
- Search and filter issues.

**Comments and Activity Timeline**
- Add comments to issues.
- Track issue updates and assignments.
- Record status and priority changes.
- View project-level and issue-level activities.

**Notifications**
- Notifications for assignments, comments and status changes.
- Display unread notification counts.
- Mark notifications as read.
- Mark all notifications as read.
- Delete notifications.

**Dashboard and Analytics**
- Project and issue statistics.
- Personal task overview.
- Issue status and priority distributions.
- Recent project activities.
- Team workload monitoring.

**Kanban Board**
- Visualize issues based on workflow status.
- Track progress across different stages.
- Update issue statuses.

**Smart Issue Health & Risk Center**

A rule-based system that identifies issues requiring attention.

| Risk factor | Score |
|---|---:|
| Overdue issue | +40 |
| Due within 2 days | +20 |
| Critical priority | +30 |
| High priority | +15 |
| Unassigned issue | +15 |

Risk categories:
- Critical: 55 or above.
- High: 35–54.
- Medium: 15–34.
- Healthy: Below 15.

Completed issues are excluded from active risk calculations.

The system also identifies workload risks based on open issues, overdue issues and critical issues assigned to team members.

The risk evaluation uses predefined business rules and does not require an external AI API.

## 3. Technologies Used

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript, Tailwind CSS |
| Routing | React Router |
| API Communication | Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Development Tools | VS Code, Antigravity, Code0 |
| Version Control | Git, GitHub |

## 4. Application Architecture

IssueFlow follows a modular client-server architecture.

The React frontend communicates with the Express backend using REST APIs. The backend handles authentication, authorization, request processing and business logic. Mongoose manages database interactions with MongoDB.

The backend follows a modular structure consisting of routes, controllers, middleware, models, services and utility modules. The frontend uses reusable components, pages, API services and authentication context.

**Application Flow:**

React Frontend → Axios API Client → Express REST API → Authentication Middleware → Controllers and Services → Mongoose Models → MongoDB.

## 5. AI Development Experience – Code0

**Tool:** [Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0)

Code0 was used as an AI-assisted development tool to support application understanding, code analysis, implementation review and testing.

The following activities describe the specific areas of Code0 assistance:

### Activity 1: Application Architecture and Codebase Understanding
- Used Code0 to analyze the MERN application architecture and understand the organization of frontend components, backend modules and database integration.
- Used its explanations to trace frontend API requests through Express routes, controllers and Mongoose models.
- Independently verified the identified files and followed the actual request flow in the source code.
- **Outcome:** Improved understanding of the application's architecture and responsibilities of its major modules.

### Activity 2: Authentication and Authorization Review
- Used Code0 to analyze JWT authentication, password hashing, authentication middleware and protected routes.
- Reviewed how project ownership and membership-based authorization are implemented.
- Independently verified the authentication flow and tested protected API access and project permissions.
- **Outcome:** Improved understanding of authentication, authorization and access-control implementation.

### Activity 3: Issue Management and Risk Evaluation Analysis
- Used Code0 to examine issue creation, validation, assignment and MongoDB integration.
- Analyzed the Smart Issue Health & Risk Center, including scoring conditions, risk categories and workload evaluation.
- Independently checked the relevant source code and compared expected risk scores with actual API responses.
- **Outcome:** Improved understanding of issue management workflows, database operations and rule-based risk evaluation.

## 6. Testing and Debugging

The application was verified through frontend build checks, lint checks and API-level workflow testing during development.

### Frontend Verification

Commands:

```bash
npm run build
npm run lint
```

Reported development results:
- Production build: Successful.
- Lint errors: 0.
- Lint warnings: 7.

### Functional and API Verification

The following areas were tested during development:

- User registration and authentication.
- Protected routes and authorization.
- Project creation and membership management.
- Issue creation, assignment and status updates.
- Comments and activity timeline.
- Notification generation and read status.
- Dashboard statistics and team workload.
- Kanban status persistence.
- Risk scoring and completed-issue exclusion.
- Project-level access restrictions.

### Known Limitations

- A dedicated automated unit and integration testing suite is not currently included.
- Full manual browser regression testing should be completed.
- Production deployment and deployed-environment testing remain future work.

## 7. License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

**IssueFlow – Project Management, Issue Tracking and Team Collaboration in One Platform.**
