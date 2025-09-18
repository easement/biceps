# BICEPS API Documentation

## Overview

The BICEPS API provides endpoints for managing user authentication, assessments, teams, and guidance content for the BICEPS framework web application.

**Base URL**: `http://localhost:5001/api`

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

## API Endpoints

### Authentication (`/api/auth`)

#### Register User
- **POST** `/api/auth/register`
- **Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "password123",
    "firstName": "John",
    "lastName": "Doe",
    "role": "INDIVIDUAL" // Optional: INDIVIDUAL, MANAGER, ADMIN
  }
  ```
- **Response**: User object and JWT token

#### Login User
- **POST** `/api/auth/login`
- **Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "password123"
  }
  ```
- **Response**: User object and JWT token

#### Get User Profile
- **GET** `/api/auth/profile`
- **Headers**: Authorization required
- **Response**: User profile information

#### Update User Profile
- **PUT** `/api/auth/profile`
- **Headers**: Authorization required
- **Body**:
  ```json
  {
    "firstName": "John",
    "lastName": "Doe",
    "email": "newemail@example.com"
  }
  ```

#### Change Password
- **PUT** `/api/auth/change-password`
- **Headers**: Authorization required
- **Body**:
  ```json
  {
    "currentPassword": "oldpassword",
    "newPassword": "newpassword123"
  }
  ```

#### Verify Token
- **GET** `/api/auth/verify`
- **Headers**: Authorization required
- **Response**: Token validation status

### Assessments (`/api/assessments`)

#### Get All Assessments
- **GET** `/api/assessments`
- **Headers**: Authorization required
- **Query Parameters**:
  - `year` (optional): Filter by year
  - `month` (optional): Filter by month
- **Response**: Array of assessments with ratings

#### Get Specific Assessment
- **GET** `/api/assessments/:id`
- **Headers**: Authorization required
- **Response**: Assessment details with ratings

#### Create Assessment
- **POST** `/api/assessments`
- **Headers**: Authorization required
- **Body**:
  ```json
  {
    "month": 9,
    "year": 2025,
    "teamId": "team-id", // Optional
    "ratings": [
      {
        "principle": "BALANCE",
        "description": "Working on better work-life balance",
        "currentRating": "MEDIUM",
        "importance": "HIGH",
        "alignment": "MEDIUM",
        "improvementIdeas": "Set clearer boundaries"
      },
      // ... 5 more ratings for each BICEPS principle
    ]
  }
  ```

#### Update Assessment
- **PUT** `/api/assessments/:id`
- **Headers**: Authorization required
- **Body**: Same as create assessment

#### Delete Assessment
- **DELETE** `/api/assessments/:id`
- **Headers**: Authorization required

#### Get Assessment Statistics
- **GET** `/api/assessments/stats/summary`
- **Headers**: Authorization required
- **Response**: Total assessments, latest assessment, monthly stats

### Teams (`/api/teams`)

#### Get All Teams (Managers/Admins only)
- **GET** `/api/teams`
- **Headers**: Authorization required (MANAGER or ADMIN role)
- **Response**: Array of teams with members and statistics

#### Get User's Teams
- **GET** `/api/teams/my-teams`
- **Headers**: Authorization required
- **Response**: Teams the user is a member of

#### Get Specific Team
- **GET** `/api/teams/:id`
- **Headers**: Authorization required
- **Response**: Team details with members and assessments

#### Create Team (Managers/Admins only)
- **POST** `/api/teams`
- **Headers**: Authorization required (MANAGER or ADMIN role)
- **Body**:
  ```json
  {
    "name": "Development Team",
    "description": "Software development team",
    "memberEmails": ["user1@example.com", "user2@example.com"]
  }
  ```

#### Update Team (Managers/Admins only)
- **PUT** `/api/teams/:id`
- **Headers**: Authorization required (MANAGER or ADMIN role)
- **Body**:
  ```json
  {
    "name": "Updated Team Name",
    "description": "Updated description"
  }
  ```

#### Add Team Members (Managers/Admins only)
- **POST** `/api/teams/:id/members`
- **Headers**: Authorization required (MANAGER or ADMIN role)
- **Body**:
  ```json
  {
    "memberEmails": ["newuser@example.com"]
  }
  ```

#### Remove Team Member (Managers/Admins only)
- **DELETE** `/api/teams/:id/members/:userId`
- **Headers**: Authorization required (MANAGER or ADMIN role)

#### Delete Team (Managers/Admins only)
- **DELETE** `/api/teams/:id`
- **Headers**: Authorization required (MANAGER or ADMIN role)

### Guidance (`/api/guidance`)

#### Get All Guidance Content
- **GET** `/api/guidance`
- **Headers**: Authorization required
- **Response**: Array of guidance content for all BICEPS principles

#### Get Guidance for Specific Principle
- **GET** `/api/guidance/:principle`
- **Headers**: Authorization required
- **Parameters**: `principle` - One of: BALANCE, INTEGRITY, COMMUNICATION, EXCELLENCE, PASSION, SERVICE
- **Response**: Guidance content for the specified principle

#### Get BICEPS Principles Overview
- **GET** `/api/guidance/principles/overview`
- **Headers**: Authorization required
- **Response**: Overview of all BICEPS principles with descriptions and icons

#### Get Rating Scales Information
- **GET** `/api/guidance/rating-scales/info`
- **Headers**: Authorization required
- **Response**: Detailed information about rating scales (Current Rating, Importance, Alignment)

### Monitoring (`/api/monitoring`)

#### Database Health Check
- **GET** `/api/monitoring/health`
- **Response**: Database health status

#### Database Metrics
- **GET** `/api/monitoring/metrics`
- **Response**: Database performance metrics

#### Performance Report
- **GET** `/api/monitoring/report`
- **Response**: Comprehensive performance report

#### Backup Status
- **GET** `/api/monitoring/backup/status`
- **Response**: Backup system status

#### Create Backup
- **POST** `/api/monitoring/backup/create`
- **Response**: Backup creation status

#### List Backups
- **GET** `/api/monitoring/backup/list`
- **Response**: List of available backups

#### Cleanup Old Backups
- **POST** `/api/monitoring/backup/cleanup`
- **Response**: Cleanup operation status

## Data Models

### User Roles
- `INDIVIDUAL`: Regular user who can create assessments
- `MANAGER`: Can manage teams and view team assessments
- `ADMIN`: Full system access

### BICEPS Principles
- `BALANCE`: Work-life balance and personal well-being
- `INTEGRITY`: Ethical behavior and moral principles
- `COMMUNICATION`: Effective communication and collaboration
- `EXCELLENCE`: High standards and continuous improvement
- `PASSION`: Enthusiasm and commitment to work
- `SERVICE`: Helping others and contributing to society

### Rating Levels
- `LOW`: Needs improvement / Not important / Not aligned
- `MEDIUM`: Adequate / Moderately important / Partially aligned
- `HIGH`: Strong performance / Very important / Well aligned

## Error Responses

All endpoints return consistent error responses:

```json
{
  "error": "Error Type",
  "message": "Detailed error message"
}
```

### Common HTTP Status Codes
- `200`: Success
- `201`: Created
- `400`: Bad Request (validation error)
- `401`: Unauthorized (authentication required)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `409`: Conflict (resource already exists)
- `500`: Internal Server Error

## Rate Limiting

Currently no rate limiting is implemented. This will be added in production.

## CORS

The API supports CORS for the frontend application running on `http://localhost:3000`.

## Development

To run the API in development mode:
```bash
cd backend
npm run dev
```

The API will be available at `http://localhost:5001`
