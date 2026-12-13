import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, Employee, errorText } from '../api.service';
import { formatSalary, getAvatarStyle, getInitials } from '../ui-helpers';

@Component({
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    @if (error) {
      <div class="alert alert-error" role="alert">
        <span>{{ error }}</span>
        <a class="btn btn-secondary btn-sm" routerLink="/employees">Back to Directory</a>
      </div>
    }

    @if (loading) {
      <div class="card profile-hero">
        <div class="profile-identity" style="width: 100%;">
          <div class="skeleton-line" style="width: 64px; height: 64px; border-radius: 50%;"></div>
          <div style="flex: 1; max-width: 320px; display: grid; gap: 10px;">
            <div class="skeleton-line" style="height: 20px; width: 70%;"></div>
            <div class="skeleton-line" style="height: 14px; width: 50%;"></div>
          </div>
        </div>
      </div>
    } @else if (emp) {
      <section class="card profile-hero">
        <div class="profile-identity">
          <span
            class="avatar avatar-lg"
            [style.background]="avatarStyle(emp.employeeName).background"
            [style.color]="avatarStyle(emp.employeeName).color"
          >
            {{ initials(emp.employeeName) }}
          </span>
          <div>
            <div class="profile-name-row">
              <h1>{{ emp.employeeName }}</h1>
              <span class="id-badge">#{{ emp.id }}</span>
              <span class="status-badge" [class.status-active]="emp.isActive" [class.status-inactive]="!emp.isActive">
                {{ emp.isActive ? 'Active' : 'Inactive' }}
              </span>
            </div>
            <div class="profile-meta">
              <span>{{ emp.designation }}</span>
              <span>·</span>
              <span class="dept-pill">{{ emp.department }}</span>
            </div>
          </div>
        </div>

        <div class="header-actions">
          <a class="btn btn-secondary" routerLink="/employees">Back to Directory</a>
          <a class="btn btn-primary" [routerLink]="['/employees/edit', emp.id]">Edit Profile</a>
          <button type="button" class="btn btn-danger-soft" (click)="showDeleteModal = true">Delete</button>
        </div>
      </section>

      <section class="detail-grid">
        <div class="card detail-card">
          <h3>Contact Information</h3>
          <div class="detail-list">
            <div>
              <div class="detail-item-label">Work Email</div>
              <div class="detail-item-value">{{ emp.email }}</div>
            </div>
            <div>
              <div class="detail-item-label">Mobile Number</div>
              <div class="detail-item-value num-cell">{{ emp.mobileNumber }}</div>
            </div>
            <div>
              <div class="detail-item-label">Address</div>
              <div class="detail-item-value">{{ emp.address || '—' }}</div>
            </div>
          </div>
        </div>

        <div class="card detail-card">
          <h3>Employment Details</h3>
          <div class="detail-list">
            <div>
              <div class="detail-item-label">Department</div>
              <div class="detail-item-value">{{ emp.department }}</div>
            </div>
            <div>
              <div class="detail-item-label">Designation</div>
              <div class="detail-item-value">{{ emp.designation }}</div>
            </div>
            <div>
              <div class="detail-item-label">Joining Date</div>
              <div class="detail-item-value">
                {{ emp.joiningDate | date: 'dd MMM yyyy' }}
                @if (tenureLabel) {
                  <span style="color: var(--text-muted); font-weight: 400;">({{ tenureLabel }})</span>
                }
              </div>
            </div>
          </div>
        </div>

        <div class="card detail-card">
          <h3>Personal &amp; Compensation</h3>
          <div class="detail-list">
            <div>
              <div class="detail-item-label">Salary</div>
              <div class="detail-item-value num-cell">{{ formatSalaryValue(emp.salary) }}</div>
            </div>
            <div>
              <div class="detail-item-label">Gender</div>
              <div class="detail-item-value">{{ emp.gender || '—' }}</div>
            </div>
            <div>
              <div class="detail-item-label">Record Status</div>
              <div class="detail-item-value">{{ emp.isActive ? 'Active employee' : 'Inactive record' }}</div>
            </div>
          </div>
        </div>
      </section>
    }

    @if (showDeleteModal && emp) {
      <div class="modal-backdrop" (click)="!deleting && (showDeleteModal = false)">
        <div class="modal-card" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 6h18"/>
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
            </svg>
          </div>
          <h3>Delete {{ emp.employeeName }}?</h3>
          <p>This will permanently remove employee #{{ emp.id }} from the directory. This action cannot be undone.</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" (click)="showDeleteModal = false" [disabled]="deleting">Cancel</button>
            <button type="button" class="btn btn-danger" (click)="deleteEmployee()" [disabled]="deleting">
              {{ deleting ? 'Deleting...' : 'Delete Employee' }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class DetailComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  emp?: Employee;
  error = '';
  loading = true;
  showDeleteModal = false;
  deleting = false;

  initials = getInitials;
  avatarStyle = getAvatarStyle;
  formatSalaryValue = formatSalary;

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.loading = false;
      this.error = 'Invalid employee ID.';
      return;
    }
    this.api.getById(id).subscribe({
      next: data => {
        this.emp = data;
        this.loading = false;
      },
      error: err => {
        this.loading = false;
        this.error = errorText(err);
      }
    });
  }

  get tenureLabel(): string {
    if (!this.emp?.joiningDate) return '';
    const joined = new Date(this.emp.joiningDate);
    if (Number.isNaN(joined.getTime())) return '';
    const now = new Date();
    let months = (now.getFullYear() - joined.getFullYear()) * 12 + (now.getMonth() - joined.getMonth());
    if (months < 0) return 'Upcoming';
    if (months === 0) return 'Less than a month';
    const years = Math.floor(months / 12);
    const remMonths = months % 12;
    if (years > 0 && remMonths > 0) return `${years} yr${years > 1 ? 's' : ''} ${remMonths} mo${remMonths > 1 ? 's' : ''}`;
    if (years > 0) return `${years} yr${years > 1 ? 's' : ''}`;
    return `${remMonths} mo${remMonths > 1 ? 's' : ''}`;
  }

  deleteEmployee() {
    if (!this.emp?.id) return;
    this.deleting = true;
    this.api.delete(this.emp.id).subscribe({
      next: res => {
        this.deleting = false;
        this.router.navigate(['/employees'], {
          queryParams: { msg: res.message || 'Employee deleted successfully.' }
        });
      },
      error: err => {
        this.deleting = false;
        this.showDeleteModal = false;
        this.error = errorText(err);
      }
    });
  }
}
