import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface Employee {
  id?: number; employeeName: string; email: string; mobileNumber: string;
  department: string; designation: string; joiningDate: string;
  address?: string | null; gender?: string | null; salary?: number | null; isActive: boolean;
}

// turns any error into a message the user can read
export function errorText(err: any): string {
  if (err.status === 0) return 'Cannot reach the server. Is the API running?';
  if (err.error?.errors) return Object.values(err.error.errors).flat().join(' ');
  return err.error?.message || 'Something went wrong.';
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private url = 'http://localhost:5000/api';

  login(data: object) { return this.http.post<{ token: string }>(`${this.url}/Auth/Login`, data); }
  getAll() { return this.http.get<Employee[]>(`${this.url}/Employee/GetAllEmployees`); }
  getById(id: number) { return this.http.get<Employee>(`${this.url}/Employee/GetEmployeeById/${id}`); }
  create(emp: Employee) { return this.http.post(`${this.url}/Employee/AddEmployee`, emp); }
  update(id: number, emp: Employee) { return this.http.put(`${this.url}/Employee/UpdateEmployee/${id}`, emp); }
  delete(id: number) { return this.http.delete<{ message: string }>(`${this.url}/Employee/DeleteEmployee/${id}`); }
}