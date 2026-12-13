import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, Employee, errorText } from '../api.service';
import { formatSalary, getAvatarStyle, getInitials, normalizeDateInput } from '../ui-helpers';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ id ? 'Edit Employee Profile' : 'Add New Employee' }}</h1>
        <p class="page-subtitle">
          {{ id ? 'Update personal details, role assignment, and status.' : 'Create a new employee record in the directory.' }}
        </p>
      </div>
      <div class="header-actions">
        <a class="btn btn-secondary" routerLink="/employees">Back to Directory</a>
      </div>
    </div>

    @if (error) {
      <div class="alert alert-error" role="alert">
        <span>{{ error }}</span>
        <button type="button" class="alert-close" (click)="error = ''" aria-label="Dismiss error">&times;</button>
      </div>
    }

    <div class="form-layout">
      <form class="card form-card" [formGroup]="form" (ngSubmit)="save()">
        <div class="form-section">
          <h2 class="section-title">Personal &amp; Contact Information</h2>
          <p class="section-desc">Core identity and contact details for reaching this employee.</p>

          <div class="form-grid">
            <div class="field">
              <label for="employeeName">Full Name <span class="req">*</span></label>
              <input
                id="employeeName"
                class="input-control"
                [class.is-invalid]="invalid('employeeName')"
                formControlName="employeeName"
                maxlength="150"
                placeholder="e.g. Aarav Sharma"
              >
              @if (invalid('employeeName')) {
                <span class="field-error">Employee name is required.</span>
              }
            </div>

            <div class="field">
              <label for="email">Work Email <span class="req">*</span></label>
              <input
                id="email"
                type="email"
                class="input-control"
                [class.is-invalid]="invalid('email')"
                formControlName="email"
                maxlength="150"
                placeholder="e.g. aarav@company.com"
              >
              @if (invalid('email')) {
                <span class="field-error">Enter a valid email address.</span>
              }
            </div>

            <div class="field">
              <label for="mobileNumber">Mobile Number <span class="req">*</span></label>
              <input
                id="mobileNumber"
                class="input-control"
                [class.is-invalid]="invalid('mobileNumber')"
                formControlName="mobileNumber"
                maxlength="10"
                placeholder="10-digit number (starts with 6–9)"
              >
              @if (invalid('mobileNumber')) {
                <span class="field-error">Enter a valid 10-digit mobile number starting with 6–9.</span>
              }
            </div>

            <div class="field">
              <label for="gender">Gender</label>
              <select id="gender" class="input-control" formControlName="gender">
                <option value="">Prefer not to say / Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div class="field field-full">
              <label for="address">Residential Address</label>
              <textarea
                id="address"
                class="input-control"
                formControlName="address"
                maxlength="300"
                placeholder="Street, city, state, postal code"
              ></textarea>
              <span class="field-hint">Optional, up to 300 characters.</span>
            </div>
          </div>
        </div>

        <div class="form-section">
          <h2 class="section-title">Role, Compensation &amp; Status</h2>
          <p class="section-desc">Department placement, joining date, and employment state.</p>

          <div class="form-grid">
            <div class="field">
              <label for="department">Department <span class="req">*</span></label>
              <input
                id="department"
                class="input-control"
                [class.is-invalid]="invalid('department')"
                formControlName="department"
                maxlength="100"
                placeholder="e.g. Engineering, HR, Finance"
              >
              @if (invalid('department')) {
                <span class="field-error">Department is required.</span>
              }
            </div>

            <div class="field">
              <label for="designation">Designation <span class="req">*</span></label>
              <input
                id="designation"
                class="input-control"
                [class.is-invalid]="invalid('designation')"
                formControlName="designation"
                maxlength="100"
                placeholder="e.g. Senior Software Engineer"
              >
              @if (invalid('designation')) {
                <span class="field-error">Designation is required.</span>
              }
            </div>

            <div class="field">
              <label for="joiningDate">Joining Date <span class="req">*</span></label>
              <input
                id="joiningDate"
                type="date"
                class="input-control"
                [class.is-invalid]="invalid('joiningDate')"
                formControlName="joiningDate"
              >
              @if (invalid('joiningDate')) {
                <span class="field-error">Joining date is required.</span>
              }
            </div>

            <div class="field">
              <label for="salary">Salary</label>
              <input
                id="salary"
                type="number"
                step="any"
                class="input-control"
                [class.is-invalid]="invalid('salary')"
                formControlName="salary"
                placeholder="e.g. 75000"
              >
              @if (invalid('salary')) {
                <span class="field-error">Salary must be greater than 0.</span>
              }
            </div>

            <div class="field">
              <label for="isActive">Employment Status</label>
              <select id="isActive" class="input-control" formControlName="isActive">
                <option [ngValue]="true">Active</option>
                <option [ngValue]="false">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        <div class="form-actions">
          <a class="btn btn-secondary" routerLink="/employees">Cancel</a>
          <button type="submit" class="btn btn-primary" [disabled]="saving || loadingRecord">
            {{ saving ? (id ? 'Updating...' : 'Saving...') : (id ? 'Update Employee' : 'Save Employee') }}
          </button>
        </div>
      </form>

      <!-- Live Profile Summary Preview -->
      <aside class="card preview-card" aria-label="Live employee summary">
        <div class="preview-header">
          <span
            class="avatar"
            style="width: 48px; height: 48px; font-size: 17px;"
            [style.background]="avatarStyle(v.employeeName || 'New').background"
            [style.color]="avatarStyle(v.employeeName || 'New').color"
          >
            {{ initials(v.employeeName || 'New Employee') }}
          </span>
          <div style="min-width: 0;">
            <div style="font-weight: 700; font-size: 16px; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
              {{ v.employeeName || 'New Employee' }}
            </div>
            <div style="font-size: 13px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
              {{ v.designation || 'Role / Designation' }}
            </div>
          </div>
        </div>

        <div class="preview-list">
          <div class="preview-row">
            <span>Status</span>
            <span class="status-badge" [class.status-active]="v.isActive" [class.status-inactive]="!v.isActive">
              {{ v.isActive ? 'Active' : 'Inactive' }}
            </span>
          </div>
          <div class="preview-row">
            <span>Department</span>
            <span>{{ v.department || '—' }}</span>
          </div>
          <div class="preview-row">
            <span>Email</span>
            <span>{{ v.email || '—' }}</span>
          </div>
          <div class="preview-row">
            <span>Mobile</span>
            <span>{{ v.mobileNumber || '—' }}</span>
          </div>
          <div class="preview-row">
            <span>Joining Date</span>
            <span>{{ v.joiningDate ? (v.joiningDate | date: 'dd MMM yyyy') : '—' }}</span>
          </div>
          <div class="preview-row">
            <span>Salary</span>
            <span>{{ formatSalaryValue(v.salary) }}</span>
          </div>
        </div>
      </aside>
    </div>
  `
})
export class FormComponent implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  error = '';
  loadingRecord = false;
  saving = false;

  initials = getInitials;
  avatarStyle = getAvatarStyle;
  formatSalaryValue = formatSalary;

  form = this.fb.group({
    employeeName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    mobileNumber: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    department: ['', Validators.required],
    designation: ['', Validators.required],
    joiningDate: ['', Validators.required],
    gender: [''],
    address: [''],
    salary: [null as number | null, Validators.min(0.01)],
    isActive: [true]
  });

  private labels: Record<string, string> = {
    employeeName: 'Employee name',
    email: 'a valid email',
    mobileNumber: 'a valid 10-digit mobile number',
    department: 'Department',
    designation: 'Designation',
    joiningDate: 'Joining date',
    salary: 'a positive salary'
  };

  get v() {
    return this.form.getRawValue();
  }

  invalid(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.touched && c.invalid;
  }

  ngOnInit() {
    if (!this.id) return;
    this.loadingRecord = true;
    this.api.getById(this.id).subscribe({
      next: emp => {
        this.form.patchValue({
          ...emp,
          joiningDate: normalizeDateInput(emp.joiningDate),
          gender: emp.gender ?? '',
          address: emp.address ?? ''
        });
        this.loadingRecord = false;
      },
      error: err => {
        this.loadingRecord = false;
        this.error = errorText(err);
      }
    });
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const bad = Object.keys(this.form.controls)
        .filter(k => this.form.get(k)!.invalid)
        .map(k => this.labels[k]);
      this.error = 'Please check: ' + bad.join(', ') + '.';
      return;
    }
    this.error = '';
    this.saving = true;
    const data = this.form.getRawValue() as unknown as Employee;
    const request = this.id ? this.api.update(this.id, data) : this.api.create(data);
    request.subscribe({
      next: () => {
        this.saving = false;
        this.router.navigate(['/employees'], {
          queryParams: {
            msg: this.id ? 'Employee updated successfully.' : 'Employee added successfully.'
          }
        });
      },
      error: err => {
        this.saving = false;
        this.error = errorText(err);
      }
    });
  }
}
