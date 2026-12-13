# EmployeeCRUD (PeopleHub)

Full-stack Employee Management System built with **Angular 18** (standalone components), **ASP.NET Core (.NET 10)** Web API, **Entity Framework Core**, and **SQL Server**.

- **Git Repository:** https://github.com/KapinPatel/EmployeeCRUD
- **Frontend URL (Dev):** http://localhost:4200
- **Backend API Base URL:** http://localhost:5000
- **Swagger UI:** http://localhost:5000/swagger

---

## Table of Contents

1. [Project Structure](#project-structure)
2. [SQL Database Script](#sql-database-script)
3. [Database Tables and Relationships](#database-tables-and-relationships)
4. [API List with HTTP Methods](#api-list-with-http-methods)
5. [Postman Collection](#postman-collection)
6. [Project Setup and Execution Documentation](#project-setup-and-execution-documentation)
7. [Screenshots](#screenshots)

---

## Project Structure

```text
Employee/
├── Employee/                              # ASP.NET Core (.NET 10) Web API
│   ├── Controllers/
│   │   ├── AuthController.cs              # JWT login endpoint
│   │   ├── EmployeeController.cs          # Employee CRUD endpoints (soft delete)
│   │   └── WeatherForecastController.cs   # Default ASP.NET template controller
│   ├── Properties/
│   │   └── launchSettings.json
│   ├── appsettings.json                   # SQL Server connection string & JWT key
│   ├── appsettings.Development.json
│   ├── Employee.csproj
│   ├── Model.cs                           # Entities, DTOs, and AppDbContext
│   └── Program.cs                         # Middleware, CORS, Swagger, seed admin user
├── frontend/                              # Angular 18 SPA (PeopleHub)
│   ├── src/
│   │   ├── app/
│   │   │   ├── pages/
│   │   │   │   ├── login.component.ts     # Login page (/login)
│   │   │   │   ├── list.component.ts      # Directory, search, sort, CSV export, delete modal (/employees)
│   │   │   │   ├── form.component.ts      # Add & Edit employee form + live preview (/employees/add, /employees/edit/:id)
│   │   │   │   └── detail.component.ts    # Employee profile view + delete modal (/employees/:id)
│   │   │   ├── api.service.ts             # Typed HTTP client wrapper
│   │   │   ├── auth.ts                    # Route guard & JWT Bearer interceptor
│   │   │   └── ui-helpers.ts              # Avatar, salary formatting, date helpers
│   │   ├── index.html
│   │   ├── main.ts                        # Routes & AppComponent shell
│   │   └── styles.css
│   ├── angular.json
│   └── package.json
├── EmployeeDB.sql                         # SQL Server database & table creation script
├── EmployeeCRUD.postman_collection.json   # Postman v2.1 API test collection
├── Employee.slnx                          # Visual Studio solution file
└── README.md                              # Project documentation
```

---

## SQL Database Script

The full database creation script is located at [`EmployeeDB.sql`](./EmployeeDB.sql).

Summary of what it creates:
- Database: `EmployeeDb`
- Table: `Users`
- Table: `Employees`
- Filtered Unique Index: `UX_Employees_Email` on `Employees(Email) WHERE IsDeleted = 0`

---

## Database Tables and Relationships

### 1. `Users` Table
Stores application authentication accounts.

| Column | Data Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `Id` | `INT` | `IDENTITY`, `PRIMARY KEY` | Unique user identifier |
| `Username` | `VARCHAR(100)` | `NOT NULL`, `UNIQUE` | Login username |
| `Email` | `VARCHAR(150)` | `NOT NULL`, `UNIQUE` | Login email address |
| `PasswordHash` | `VARCHAR(MAX)` | `NOT NULL` | ASP.NET Identity hashed password |
| `IsActive` | `BIT` | `NOT NULL`, `DEFAULT 1` | Account active flag |
| `CreatedDate` | `DATETIME` | `NOT NULL`, `DEFAULT GETDATE()` | Record creation timestamp |

> On startup, `Program.cs` seeds a default admin user (`admin` / `Admin@123`, email `admin@test.com`) if the `Users` table is empty.

### 2. `Employees` Table
Stores employee directory records with soft-delete support.

| Column | Data Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `Id` | `INT` | `IDENTITY`, `PRIMARY KEY` | Unique employee identifier |
| `EmployeeName` | `VARCHAR(150)` | `NOT NULL` | Full name of the employee |
| `Email` | `VARCHAR(150)` | `NOT NULL` | Work email (unique among non-deleted rows) |
| `MobileNumber` | `VARCHAR(15)` | `NOT NULL` | 10-digit mobile number (validated as `^[6-9]\d{9}$`) |
| `Department` | `VARCHAR(100)` | `NOT NULL` | Department name |
| `Designation` | `VARCHAR(100)` | `NOT NULL` | Job title / role |
| `JoiningDate` | `DATE` | `NOT NULL` | Date of joining |
| `Address` | `VARCHAR(300)` | `NULL` | Residential address (optional) |
| `Gender` | `VARCHAR(10)` | `NULL` | Gender (`Male`, `Female`, `Other`, or `NULL`) |
| `Salary` | `DECIMAL(18,2)` | `NULL` | Compensation amount (optional, `>= 0.01` when set) |
| `IsActive` | `BIT` | `NOT NULL`, `DEFAULT 1` | Employment status (`1` = Active, `0` = Inactive) |
| `IsDeleted` | `BIT` | `NOT NULL`, `DEFAULT 0` | Soft-delete flag (`0` = Visible, `1` = Deleted) |
| `CreatedDate` | `DATETIME` | `NOT NULL`, `DEFAULT GETDATE()` | Record creation timestamp |
| `ModifiedDate` | `DATETIME` | `NULL` | Last update or soft-delete timestamp |

### Relationships & Indexing
- **Table Relationship:** `Users` and `Employees` are **independent (decoupled) tables** with no foreign-key constraint between them. `Users` handles JWT authentication for portal operators, while `Employees` stores managed workforce directory records.
- **Filtered Unique Index (`UX_Employees_Email`):** Defined on `Employees(Email) WHERE IsDeleted = 0`, ensuring two active (non-deleted) employees cannot share the same email while allowing email reuse after a record has been soft-deleted.

---

## API List with HTTP Methods

Base URL: `http://localhost:5000`

All `/api/Employee/*` endpoints require a JWT Bearer token in the `Authorization: Bearer <token>` header.

| Feature | HTTP Method | Endpoint | Auth | Request Body / Params | Success Response |
| :--- | :--- | :--- | :--- | :--- | :--- |
| User Login | `POST` | `/api/Auth/Login` | Public | `{ "login": "admin", "password": "Admin@123" }` | `200 OK` `{ "token": "<jwt>" }` |
| List Employees | `GET` | `/api/Employee/GetAllEmployees` | Bearer JWT | — | `200 OK` `Employee[]` (`IsDeleted = false`, sorted by `Id` desc) |
| Get Employee by ID | `GET` | `/api/Employee/GetEmployeeById/{id}` | Bearer JWT | Path param: `id` (`int`) | `200 OK` `Employee` (or `404 Not Found`) |
| Add Employee | `POST` | `/api/Employee/AddEmployee` | Bearer JWT | `EmployeeDto` JSON | `201 Created` `Employee` (or `409 Conflict` if email exists) |
| Update Employee | `PUT` | `/api/Employee/UpdateEmployee/{id}` | Bearer JWT | Path param: `id` (`int`), `EmployeeDto` JSON | `200 OK` `Employee` (`404` / `409` on error) |
| Delete Employee (Soft) | `DELETE` | `/api/Employee/DeleteEmployee/{id}` | Bearer JWT | Path param: `id` (`int`) | `200 OK` `{ "message": "Employee deleted successfully." }` |

### Sample `EmployeeDto` Payload (`POST` / `PUT`)

```json
{
  "employeeName": "Aarav Sharma",
  "email": "aarav.sharma@company.com",
  "mobileNumber": "9876543210",
  "department": "Engineering",
  "designation": "Software Engineer",
  "joiningDate": "2026-01-15",
  "address": "Bengaluru, Karnataka",
  "gender": "Male",
  "salary": 85000,
  "isActive": true
}
```

---

## Postman Collection

Import [`EmployeeCRUD.postman_collection.json`](./EmployeeCRUD.postman_collection.json) into Postman:

1. Open Postman → **Import** → select `EmployeeCRUD.postman_collection.json`.
2. Verify collection variable `baseUrl` is `http://localhost:5000`.
3. Run **Auth → Login** first. Its test script automatically saves the returned JWT into the `{{token}}` collection variable.
4. Run **Employees → Add Employee** (auto-saves `{{employeeId}}`), **Get All Employees**, **Get Employee By Id**, **Update Employee**, and **Delete Employee**.

---

## Project Setup and Execution Documentation

### Prerequisites
- [.NET 10 SDK](https://dotnet.microsoft.com/)
- [Node.js](https://nodejs.org/) (v18+ / v20+) & npm
- [Angular CLI](https://angular.dev/) (`@angular/cli` 18.x, included in `frontend/devDependencies`)
- **SQL Server / SQL Server Express** (e.g., `LAPTOP-EF69RISV\SQLEXPRESS` or local SQL Server instance)

### 1. Database Setup
1. Open **SQL Server Management Studio (SSMS)** or run `sqlcmd`.
2. Execute [`EmployeeDB.sql`](./EmployeeDB.sql) to create `EmployeeDb`, `Users`, `Employees`, and `UX_Employees_Email`.
3. Update the `ConnectionStrings:Default` value in [`Employee/appsettings.json`](./Employee/appsettings.json) if your SQL Server instance name differs:
   ```json
   "ConnectionStrings": {
     "Default": "Server=YOUR_SERVER\\SQLEXPRESS;Database=EmployeeDb;Trusted_Connection=True;TrustServerCertificate=True"
   }
   ```

### 2. Backend Setup & Run
From the repository root (`Employee/`):
```powershell
dotnet restore Employee/Employee.csproj
dotnet run --project Employee/Employee.csproj
```
- The API starts on **http://localhost:5000**.
- Swagger UI is available at **http://localhost:5000/swagger**.
- CORS is configured in `Program.cs` to allow `http://localhost:4200`.
- Default seeded login credentials:
  - **Username:** `admin` (or `admin@test.com`)
  - **Password:** `Admin@123`

### 3. Frontend Setup & Run
From the repository root:
```powershell
cd frontend
npm install
npm start
```
- Angular dev server starts on **http://localhost:4200**.
- Open **http://localhost:4200** in your browser and sign in with `admin` / `Admin@123`.

---

## Screenshots

Required UI screens (available once captured from the running app at `http://localhost:4200`):
1. **Login** (`/login`)
2. **Employee List** (`/employees`)
3. **Add Employee** (`/employees/add`)
4. **View Employee** (`/employees/:id`)
5. **Edit Employee** (`/employees/edit/:id`)
6. **Delete Employee** (Confirmation modal on `/employees` or `/employees/:id`)
