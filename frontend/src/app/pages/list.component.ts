import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, Employee, errorText } from '../api.service';
import { formatSalary, getAvatarStyle, getInitials } from '../ui-helpers';

type SortKey =
  | 'id'
  | 'employeeName'
  | 'email'
  | 'mobileNumber'
  | 'department'
  | 'designation'
  | 'joiningDate'
  | 'salary'
  | 'gender'
  | 'isActive';

type SortDir = 'asc' | 'desc';
type StatusFilter = 'all' | 'active' | 'inactive';

@Component({
  standalone: true,
  imports: [RouterLink, DatePipe, FormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Employee Directory</h1>
        <p class="page-subtitle">Browse, filter, and sort all team members across departments.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-secondary" (click)="exportCsv()" [disabled]="sortedEmployees.length === 0">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" x2="12" y1="15" y2="3"/>
          </svg>
          Export CSV
        </button>
        <button type="button" class="btn btn-secondary" (click)="load()" [disabled]="loading">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/>
            <path d="M21 3v5h-5"/>
          </svg>
          Refresh
        </button>
        <a class="btn btn-primary" routerLink="/employees/add">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" x2="12" y1="5" y2="19"/>
            <line x1="5" x2="19" y1="12" y2="12"/>
          </svg>
          Add Employee
        </a>
      </div>
    </div>

    @if (message) {
      <div class="alert alert-success" role="status">
        <span>{{ message }}</span>
        <button type="button" class="alert-close" (click)="message = ''" aria-label="Dismiss message">&times;</button>
      </div>
    }
    @if (error) {
      <div class="alert alert-error" role="alert">
        <span>{{ error }}</span>
        <button type="button" class="alert-close" (click)="error = ''" aria-label="Dismiss error">&times;</button>
      </div>
    }

    <!-- KPI Summary -->
    <section class="kpi-grid" aria-label="Directory summary">
      <div class="kpi-card">
        <div>
          <div class="kpi-label">Total Employees</div>
          <div class="kpi-value">{{ employees.length }}</div>
          <div class="kpi-meta">{{ sortedEmployees.length }} matching current filters</div>
        </div>
        <div class="kpi-icon blue" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
        </div>
      </div>

      <div class="kpi-card">
        <div>
          <div class="kpi-label">Active Staff</div>
          <div class="kpi-value">{{ activeCount }}</div>
          <div class="kpi-meta">{{ activeRate }}% of workforce</div>
        </div>
        <div class="kpi-icon green" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
        </div>
      </div>

      <div class="kpi-card">
        <div>
          <div class="kpi-label">Departments</div>
          <div class="kpi-value">{{ departments.length }}</div>
          <div class="kpi-meta">{{ inactiveCount }} inactive records</div>
        </div>
        <div class="kpi-icon purple" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect width="16" height="20" x="4" y="2" rx="2" ry="2"/>
            <path d="M9 22v-4h6v4"/>
            <path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/>
            <path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/>
            <path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>
          </svg>
        </div>
      </div>

      <div class="kpi-card">
        <div>
          <div class="kpi-label">Average Salary</div>
          <div class="kpi-value">{{ averageSalaryLabel }}</div>
          <div class="kpi-meta">{{ salariedCount }} with compensation set</div>
        </div>
        <div class="kpi-icon amber" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" x2="12" y1="2" y2="22"/>
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
          </svg>
        </div>
      </div>
    </section>

    <!-- Main Directory Card -->
    <section class="card directory-card">
      <!-- Top Row: Status Tabs -->
      <div class="toolbar-top">
        <div class="status-tabs" role="tablist" aria-label="Filter by status">
          <button
            type="button"
            class="status-tab"
            [class.active]="statusFilter === 'all'"
            (click)="setStatusFilter('all')"
          >
            All <span class="tab-count">{{ employees.length }}</span>
          </button>
          <button
            type="button"
            class="status-tab"
            [class.active]="statusFilter === 'active'"
            (click)="setStatusFilter('active')"
          >
            Active <span class="tab-count">{{ activeCount }}</span>
          </button>
          <button
            type="button"
            class="status-tab"
            [class.active]="statusFilter === 'inactive'"
            (click)="setStatusFilter('inactive')"
          >
            Inactive <span class="tab-count">{{ inactiveCount }}</span>
          </button>
        </div>
      </div>

      <!-- Second Row: Search, Filters & Comprehensive Sorting Controls -->
      <div class="toolbar-filters">
        <div class="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" x2="16.65" y1="21" y2="16.65"/>
          </svg>
          <input
            type="text"
            [ngModel]="q"
            (ngModelChange)="onSearchChange($event)"
            placeholder="Search by ID (number), name, email, phone, department, or role..."
            aria-label="Search employees by ID or text"
          >
          @if (q) {
            <button type="button" class="search-clear" (click)="onSearchChange('')" aria-label="Clear search">&times;</button>
          }
        </div>

        <select
          class="filter-select"
          [ngModel]="departmentFilter"
          (ngModelChange)="onFilterChange('department', $event)"
          aria-label="Filter by department"
        >
          <option value="">All Departments</option>
          @for (dept of departments; track dept) {
            <option [value]="dept">{{ dept }}</option>
          }
        </select>

        <select
          class="filter-select"
          [ngModel]="genderFilter"
          (ngModelChange)="onFilterChange('gender', $event)"
          aria-label="Filter by gender"
        >
          <option value="">All Genders</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
          <option value="__none">Unspecified</option>
        </select>

        <!-- Primary Sort + Direction -->
        <div class="sort-group">
          <span class="sort-label">Sort by</span>
          <select [ngModel]="sortKey" (ngModelChange)="onSortKeyChange($event)" aria-label="Primary sort field">
            <option value="id">ID</option>
            <option value="employeeName">Name</option>
            <option value="email">Email</option>
            <option value="mobileNumber">Mobile</option>
            <option value="department">Department</option>
            <option value="designation">Designation</option>
            <option value="joiningDate">Joining Date</option>
            <option value="salary">Salary</option>
            <option value="gender">Gender</option>
            <option value="isActive">Status</option>
          </select>
          <button
            type="button"
            class="sort-dir-btn"
            (click)="toggleDirection()"
            [title]="'Toggle sort direction (' + directionLabel + ')'"
          >
            {{ directionLabel }}
          </button>
        </div>

        <!-- Secondary Tie-Breaker Sort -->
        <div class="sort-group">
          <span class="sort-label">Then by</span>
          <select [ngModel]="secondarySortKey" (ngModelChange)="onSecondarySortChange($event)" aria-label="Secondary sort field">
            <option value="">None</option>
            <option value="employeeName">Name (A → Z)</option>
            <option value="joiningDate">Joining Date (Newest)</option>
            <option value="salary">Salary (Highest)</option>
            <option value="department">Department (A → Z)</option>
            <option value="id">ID (Low → High)</option>
          </select>
        </div>

        @if (hasCustomState) {
          <button type="button" class="btn btn-ghost btn-sm" (click)="resetAll()">
            Reset
          </button>
        }
      </div>

      <!-- Table -->
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>
                <button type="button" class="th-sort-btn" [class.sorted]="sortKey === 'id'" (click)="sortBy('id')">
                  <span>ID</span>
                  <span class="sort-icon">{{ sortIndicator('id') }}</span>
                </button>
              </th>
              <th>
                <button type="button" class="th-sort-btn" [class.sorted]="sortKey === 'employeeName'" (click)="sortBy('employeeName')">
                  <span>Employee</span>
                  <span class="sort-icon">{{ sortIndicator('employeeName') }}</span>
                </button>
              </th>
              <th>
                <button type="button" class="th-sort-btn" [class.sorted]="sortKey === 'email'" (click)="sortBy('email')">
                  <span>Email</span>
                  <span class="sort-icon">{{ sortIndicator('email') }}</span>
                </button>
              </th>
              <th>
                <button type="button" class="th-sort-btn" [class.sorted]="sortKey === 'mobileNumber'" (click)="sortBy('mobileNumber')">
                  <span>Mobile</span>
                  <span class="sort-icon">{{ sortIndicator('mobileNumber') }}</span>
                </button>
              </th>
              <th>
                <button type="button" class="th-sort-btn" [class.sorted]="sortKey === 'department'" (click)="sortBy('department')">
                  <span>Department</span>
                  <span class="sort-icon">{{ sortIndicator('department') }}</span>
                </button>
              </th>
              <th>
                <button type="button" class="th-sort-btn" [class.sorted]="sortKey === 'designation'" (click)="sortBy('designation')">
                  <span>Designation</span>
                  <span class="sort-icon">{{ sortIndicator('designation') }}</span>
                </button>
              </th>
              <th>
                <button type="button" class="th-sort-btn" [class.sorted]="sortKey === 'joiningDate'" (click)="sortBy('joiningDate')">
                  <span>Joined</span>
                  <span class="sort-icon">{{ sortIndicator('joiningDate') }}</span>
                </button>
              </th>
              <th>
                <button type="button" class="th-sort-btn" [class.sorted]="sortKey === 'salary'" (click)="sortBy('salary')">
                  <span>Salary</span>
                  <span class="sort-icon">{{ sortIndicator('salary') }}</span>
                </button>
              </th>
              <th>
                <button type="button" class="th-sort-btn" [class.sorted]="sortKey === 'isActive'" (click)="sortBy('isActive')">
                  <span>Status</span>
                  <span class="sort-icon">{{ sortIndicator('isActive') }}</span>
                </button>
              </th>
              <th class="th-static">Actions</th>
            </tr>
          </thead>

          <tbody>
            @if (loading) {
              @for (row of [1, 2, 3, 4, 5]; track row) {
                <tr>
                  <td><div class="skeleton-line" style="width: 36px;"></div></td>
                  <td><div class="skeleton-line" style="width: 150px;"></div></td>
                  <td><div class="skeleton-line" style="width: 170px;"></div></td>
                  <td><div class="skeleton-line" style="width: 95px;"></div></td>
                  <td><div class="skeleton-line" style="width: 100px;"></div></td>
                  <td><div class="skeleton-line" style="width: 115px;"></div></td>
                  <td><div class="skeleton-line" style="width: 90px;"></div></td>
                  <td><div class="skeleton-line" style="width: 75px;"></div></td>
                  <td><div class="skeleton-line" style="width: 70px;"></div></td>
                  <td><div class="skeleton-line" style="width: 110px;"></div></td>
                </tr>
              }
            } @else {
              @for (e of pagedEmployees; track e.id) {
                <tr class="clickable-row" (click)="openEmployee(e)" title="Click to open {{ e.employeeName }}">
                  <td><span class="id-badge">#{{ e.id }}</span></td>
                  <td>
                    <div class="emp-cell">
                      <span
                        class="avatar"
                        [style.background]="avatarStyle(e.employeeName).background"
                        [style.color]="avatarStyle(e.employeeName).color"
                      >
                        {{ initials(e.employeeName) }}
                      </span>
                      <div>
                        <a class="emp-name-link" [routerLink]="['/employees', e.id]" (click)="$event.stopPropagation()">{{ e.employeeName }}</a>
                        @if (e.gender) {
                          <span class="emp-sub">{{ e.gender }}</span>
                        }
                      </div>
                    </div>
                  </td>
                  <td>{{ e.email }}</td>
                  <td class="num-cell">{{ e.mobileNumber }}</td>
                  <td><span class="dept-pill">{{ e.department }}</span></td>
                  <td>{{ e.designation }}</td>
                  <td class="num-cell">{{ e.joiningDate | date: 'dd MMM yyyy' }}</td>
                  <td class="num-cell">{{ formatSalaryValue(e.salary) }}</td>
                  <td>
                    <span class="status-badge" [class.status-active]="e.isActive" [class.status-inactive]="!e.isActive">
                      {{ e.isActive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td>
                    <div class="row-actions" (click)="$event.stopPropagation()">
                      <a class="btn btn-ghost btn-sm" [routerLink]="['/employees/edit', e.id]" title="Edit employee">Edit</a>
                      <button type="button" class="btn btn-danger-soft btn-sm" (click)="askDelete(e)" title="Delete employee">
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="10">
                    <div class="empty-state">
                      <div class="empty-icon" aria-hidden="true">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <circle cx="11" cy="11" r="8"/>
                          <line x1="21" x2="16.65" y1="21" y2="16.65"/>
                        </svg>
                      </div>
                      <h3>{{ employees.length === 0 ? 'No employees yet' : 'No matching employees' }}</h3>
                      <p>
                        {{
                          employees.length === 0
                            ? 'Get started by adding your first team member to the directory.'
                            : 'Try adjusting your search query, status tab, or department filter.'
                        }}
                      </p>
                      @if (employees.length === 0) {
                        <a class="btn btn-primary btn-sm" routerLink="/employees/add">Add first employee</a>
                      } @else {
                        <button type="button" class="btn btn-secondary btn-sm" (click)="resetAll()">Clear filters &amp; sorting</button>
                      }
                    </div>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <!-- Pagination & Result Count Footer -->
      <div class="table-footer">
        <div>
          Showing <strong>{{ rangeStart }}–{{ rangeEnd }}</strong> of <strong>{{ sortedEmployees.length }}</strong>
          {{ sortedEmployees.length === 1 ? 'employee' : 'employees' }}
          @if (sortedEmployees.length !== employees.length) {
            <span>(filtered from {{ employees.length }} total)</span>
          }
        </div>

        <div class="pagination-controls">
          <label style="display: inline-flex; align-items: center; gap: 6px;">
            Rows:
            <select class="filter-select" style="height: 32px;" [ngModel]="pageSize" (ngModelChange)="onPageSizeChange($event)">
              <option [ngValue]="10">10</option>
              <option [ngValue]="25">25</option>
              <option [ngValue]="50">50</option>
              <option [ngValue]="0">All</option>
            </select>
          </label>

          @if (totalPages > 1) {
            <div class="page-buttons">
              <button type="button" class="page-btn" [disabled]="page <= 1" (click)="page = page - 1">Prev</button>
              @for (p of visiblePages; track p) {
                <button type="button" class="page-btn" [class.active]="p === page" (click)="page = p">{{ p }}</button>
              }
              <button type="button" class="page-btn" [disabled]="page >= totalPages" (click)="page = page + 1">Next</button>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- Delete Confirmation Modal -->
    @if (pendingDelete) {
      <div class="modal-backdrop" (click)="cancelDelete()">
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title" (click)="$event.stopPropagation()">
          <div class="modal-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 6h18"/>
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
            </svg>
          </div>
          <h3 id="delete-modal-title">Delete employee record?</h3>
          <p>
            You are about to permanently remove <strong>{{ pendingDelete.employeeName }}</strong>
            (#{{ pendingDelete.id }} · {{ pendingDelete.email }}). This action cannot be undone.
          </p>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" (click)="cancelDelete()" [disabled]="deleting">Cancel</button>
            <button type="button" class="btn btn-danger" (click)="confirmDelete()" [disabled]="deleting">
              {{ deleting ? 'Deleting...' : 'Delete Employee' }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class ListComponent implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);

  employees: Employee[] = [];
  loading = true;
  deleting = false;
  pendingDelete: Employee | null = null;

  q = '';
  statusFilter: StatusFilter = 'all';
  departmentFilter = '';
  genderFilter = '';

  sortKey: SortKey = 'id';
  sortDir: SortDir = 'asc';
  secondarySortKey: SortKey | '' = 'employeeName';

  page = 1;
  pageSize = 10;

  error = '';
  message = inject(ActivatedRoute).snapshot.queryParamMap.get('msg') ?? '';

  initials = getInitials;
  avatarStyle = getAvatarStyle;
  formatSalaryValue = formatSalary;

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.api.getAll().subscribe({
      next: data => {
        this.employees = data;
        this.loading = false;
        this.clampPage();
      },
      error: err => {
        this.loading = false;
        this.error = errorText(err);
      }
    });
  }

  get activeCount(): number {
    return this.employees.filter(e => e.isActive).length;
  }

  get inactiveCount(): number {
    return this.employees.length - this.activeCount;
  }

  get activeRate(): number {
    if (this.employees.length === 0) return 0;
    return Math.round((this.activeCount / this.employees.length) * 100);
  }

  get departments(): string[] {
    const unique = new Set(
      this.employees.map(e => (e.department ?? '').trim()).filter(Boolean)
    );
    return Array.from(unique).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
  }

  get salariedCount(): number {
    return this.employees.filter(e => e.salary !== null && e.salary !== undefined && Number(e.salary) > 0).length;
  }

  get averageSalaryLabel(): string {
    const salaries = this.employees
      .map(e => e.salary)
      .filter((s): s is number => s !== null && s !== undefined && Number(s) > 0);
    if (salaries.length === 0) return '—';
    const avg = salaries.reduce((sum, val) => sum + Number(val), 0) / salaries.length;
    return formatSalary(Math.round(avg));
  }

  get hasCustomState(): boolean {
    return (
      this.q.trim() !== '' ||
      this.statusFilter !== 'all' ||
      this.departmentFilter !== '' ||
      this.genderFilter !== '' ||
      this.sortKey !== 'id' ||
      this.sortDir !== 'asc' ||
      this.secondarySortKey !== 'employeeName'
    );
  }

  get filteredEmployees(): Employee[] {
    const term = this.q.trim().toLowerCase();
    return this.employees.filter(e => {
      if (this.statusFilter === 'active' && !e.isActive) return false;
      if (this.statusFilter === 'inactive' && e.isActive) return false;
      if (this.departmentFilter && e.department !== this.departmentFilter) return false;
      if (this.genderFilter === '__none' && (e.gender ?? '').trim() !== '') return false;
      if (this.genderFilter && this.genderFilter !== '__none' && e.gender !== this.genderFilter) return false;

      if (!term) return true;

      const idTerm = this.searchedNumericIdText;
      if (idTerm) {
        const targetId = Number(idTerm);
        const isHashPrefixed = term.startsWith('#');
        const isMobileNumber = !isHashPrefixed && /^[6-9]\d{9}$/.test(idTerm);
        if (isMobileNumber) {
          return e.id === targetId || (e.mobileNumber ?? '').includes(idTerm);
        }
        return e.id === targetId;
      }

      const idText = e.id !== undefined && e.id !== null ? String(e.id) : '';
      const fields = [
        idText,
        idText ? `#${idText}` : '',
        e.employeeName,
        e.email,
        e.mobileNumber,
        e.department,
        e.designation,
        e.address ?? ''
      ];
      return fields.some(v => v.toLowerCase().includes(term));
    });
  }

  get sortedEmployees(): Employee[] {
    const items = [...this.filteredEmployees];
    const idTerm = this.searchedNumericIdText;

    items.sort((a, b) => {
      if (idTerm && this.sortKey === 'id' && this.sortDir === 'asc') {
        const exactId = Number(idTerm);
        const aExact = a.id === exactId ? 0 : 1;
        const bExact = b.id === exactId ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;

        const aIdMatch = String(a.id ?? '').includes(idTerm) ? 0 : 1;
        const bIdMatch = String(b.id ?? '').includes(idTerm) ? 0 : 1;
        if (aIdMatch !== bIdMatch) return aIdMatch - bIdMatch;
      }

      const primary = this.compareByKey(a, b, this.sortKey, this.sortDir);
      if (primary !== 0) return primary;

      if (this.secondarySortKey && this.secondarySortKey !== this.sortKey) {
        const secondaryDir: SortDir =
          this.secondarySortKey === 'joiningDate' || this.secondarySortKey === 'salary' ? 'desc' : 'asc';
        const secondary = this.compareByKey(a, b, this.secondarySortKey, secondaryDir);
        if (secondary !== 0) return secondary;
      }

      return (a.id ?? 0) - (b.id ?? 0);
    });
    return items;
  }

  get totalPages(): number {
    if (this.pageSize <= 0) return 1;
    return Math.max(1, Math.ceil(this.sortedEmployees.length / this.pageSize));
  }

  get pagedEmployees(): Employee[] {
    if (this.pageSize <= 0) return this.sortedEmployees;
    const start = (this.page - 1) * this.pageSize;
    return this.sortedEmployees.slice(start, start + this.pageSize);
  }

  get rangeStart(): number {
    if (this.sortedEmployees.length === 0) return 0;
    if (this.pageSize <= 0) return 1;
    return (this.page - 1) * this.pageSize + 1;
  }

  get rangeEnd(): number {
    if (this.sortedEmployees.length === 0) return 0;
    if (this.pageSize <= 0) return this.sortedEmployees.length;
    return Math.min(this.page * this.pageSize, this.sortedEmployees.length);
  }

  get visiblePages(): number[] {
    const total = this.totalPages;
    const maxButtons = 5;
    let start = Math.max(1, this.page - 2);
    const end = Math.min(total, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    const pages: number[] = [];
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }

  get directionLabel(): string {
    const dir = this.sortDir;
    switch (this.sortKey) {
      case 'id':
      case 'salary':
      case 'mobileNumber':
        return dir === 'asc' ? 'Low → High' : 'High → Low';
      case 'joiningDate':
        return dir === 'asc' ? 'Oldest → Newest' : 'Newest → Oldest';
      case 'isActive':
        return dir === 'asc' ? 'Active first' : 'Inactive first';
      default:
        return dir === 'asc' ? 'A → Z' : 'Z → A';
    }
  }

  sortBy(key: SortKey) {
    if (this.sortKey === key) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortKey = key;
      this.sortDir = key === 'joiningDate' || key === 'salary' ? 'desc' : 'asc';
    }
    this.page = 1;
  }

  onSortKeyChange(key: SortKey) {
    this.sortKey = key;
    this.sortDir = key === 'joiningDate' || key === 'salary' ? 'desc' : 'asc';
    this.page = 1;
  }

  onSecondarySortChange(key: SortKey | '') {
    this.secondarySortKey = key;
    this.page = 1;
  }

  toggleDirection() {
    this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    this.page = 1;
  }

  sortIndicator(key: SortKey): string {
    if (this.sortKey !== key) return '⇅';
    return this.sortDir === 'asc' ? '↑' : '↓';
  }

  setStatusFilter(status: StatusFilter) {
    this.statusFilter = status;
    this.page = 1;
  }

  private get searchedNumericIdText(): string {
    const cleaned = this.q.trim().replace(/^#/, '');
    return /^\d+$/.test(cleaned) ? cleaned : '';
  }

  onSearchChange(val: string) {
    this.q = val;
    if (this.searchedNumericIdText) {
      this.sortKey = 'id';
      this.sortDir = 'asc';
    }
    this.page = 1;
  }

  onFilterChange(type: 'department' | 'gender', val: string) {
    if (type === 'department') this.departmentFilter = val;
    else this.genderFilter = val;
    this.page = 1;
  }

  onPageSizeChange(size: number) {
    this.pageSize = Number(size);
    this.page = 1;
  }

  resetAll() {
    this.q = '';
    this.statusFilter = 'all';
    this.departmentFilter = '';
    this.genderFilter = '';
    this.sortKey = 'id';
    this.sortDir = 'asc';
    this.secondarySortKey = 'employeeName';
    this.page = 1;
  }

  openEmployee(emp: Employee) {
    if (emp.id) {
      this.router.navigate(['/employees', emp.id]);
    }
  }

  askDelete(emp: Employee) {
    this.pendingDelete = emp;
  }

  cancelDelete() {
    if (this.deleting) return;
    this.pendingDelete = null;
  }

  confirmDelete() {
    if (!this.pendingDelete?.id) return;
    this.deleting = true;
    this.api.delete(this.pendingDelete.id).subscribe({
      next: res => {
        this.deleting = false;
        this.pendingDelete = null;
        this.message = res.message || 'Employee deleted successfully.';
        this.error = '';
        this.load();
      },
      error: err => {
        this.deleting = false;
        this.pendingDelete = null;
        this.error = errorText(err);
      }
    });
  }

  exportCsv() {
    const headers = [
      'ID', 'Name', 'Email', 'Mobile', 'Department',
      'Designation', 'Joining Date', 'Gender', 'Salary', 'Status', 'Address'
    ];
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = this.sortedEmployees.map(e => [
      e.id ?? '',
      e.employeeName,
      e.email,
      e.mobileNumber,
      e.department,
      e.designation,
      e.joiningDate,
      e.gender ?? '',
      e.salary ?? '',
      e.isActive ? 'Active' : 'Inactive',
      e.address ?? ''
    ].map(escape).join(','));

    const csv = [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'employees-directory.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  private clampPage() {
    if (this.page > this.totalPages) this.page = this.totalPages;
    if (this.page < 1) this.page = 1;
  }

  private compareByKey(a: Employee, b: Employee, key: SortKey, dir: SortDir): number {
    const factor = dir === 'asc' ? 1 : -1;

    switch (key) {
      case 'id':
        return ((a.id ?? 0) - (b.id ?? 0)) * factor;

      case 'salary': {
        const sa = a.salary;
        const sb = b.salary;
        const aMissing = sa === null || sa === undefined || Number.isNaN(Number(sa));
        const bMissing = sb === null || sb === undefined || Number.isNaN(Number(sb));
        if (aMissing && bMissing) return 0;
        if (aMissing) return 1; // keep empty salaries at the bottom
        if (bMissing) return -1;
        return (Number(sa) - Number(sb)) * factor;
      }

      case 'joiningDate': {
        const ta = Date.parse(a.joiningDate || '');
        const tb = Date.parse(b.joiningDate || '');
        const aBad = Number.isNaN(ta);
        const bBad = Number.isNaN(tb);
        if (aBad && bBad) return 0;
        if (aBad) return 1;
        if (bBad) return -1;
        return (ta - tb) * factor;
      }

      case 'isActive': {
        const va = a.isActive ? 0 : 1; // Active = 0 so asc puts Active first
        const vb = b.isActive ? 0 : 1;
        return (va - vb) * factor;
      }

      case 'gender': {
        const ga = (a.gender ?? '').trim();
        const gb = (b.gender ?? '').trim();
        if (!ga && !gb) return 0;
        if (!ga) return 1;
        if (!gb) return -1;
        return ga.localeCompare(gb, undefined, { sensitivity: 'base' }) * factor;
      }

      default: {
        const va = String(a[key] ?? '').trim();
        const vb = String(b[key] ?? '').trim();
        return va.localeCompare(vb, undefined, { numeric: true, sensitivity: 'base' }) * factor;
      }
    }
  }
}
