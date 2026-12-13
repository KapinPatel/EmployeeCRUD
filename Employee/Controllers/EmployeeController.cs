using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EmployeeApi.Controllers;

[Authorize]
[ApiController]
[Route("api/Employee")]
public class EmployeeController(AppDbContext db) : ControllerBase
{
    // READ (list): only rows that are not deleted
    [HttpGet("GetAllEmployees")]
    public async Task<IActionResult> GetAllEmployees() =>
        Ok(await db.Employees.Where(e => !e.IsDeleted).OrderByDescending(e => e.Id).ToListAsync());

    // READ (one)
    [HttpGet("GetEmployeeById/{id:int}")]
    public async Task<IActionResult> GetEmployeeById(int id)
    {
        var emp = await Find(id);
        return emp == null ? Missing() : Ok(emp);
    }

    // CREATE
    [HttpPost("AddEmployee")]
    public async Task<IActionResult> AddEmployee(EmployeeDto dto)
    {
        if (await EmailTaken(dto.Email, 0))
            return Conflict(new { message = "Email already exists." });

        var emp = new Employee();
        Copy(dto, emp);
        db.Employees.Add(emp);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetEmployeeById), new { id = emp.Id }, emp);
    }

    // UPDATE
    [HttpPut("UpdateEmployee/{id:int}")]
    public async Task<IActionResult> UpdateEmployee(int id, EmployeeDto dto)
    {
        var emp = await Find(id);   // deleted records are not found, so they can't be updated
        if (emp == null) return Missing();
        if (await EmailTaken(dto.Email, id))
            return Conflict(new { message = "Email already exists." });

        Copy(dto, emp);
        emp.ModifiedDate = DateTime.Now;
        await db.SaveChangesAsync();
        return Ok(emp);
    }

    // DELETE (soft): only set the flag, the row stays in the table
    [HttpDelete("DeleteEmployee/{id:int}")]
    public async Task<IActionResult> DeleteEmployee(int id)
    {
        var emp = await Find(id);
        if (emp == null) return Missing();

        emp.IsDeleted = true;
        emp.ModifiedDate = DateTime.Now;
        await db.SaveChangesAsync();
        return Ok(new { message = "Employee deleted successfully." });
    }

    // ---- helper methods ----
    private Task<Employee?> Find(int id) =>
        db.Employees.FirstOrDefaultAsync(e => e.Id == id && !e.IsDeleted);

    private Task<bool> EmailTaken(string email, int id) =>
        db.Employees.AnyAsync(e => e.Email == email && e.Id != id && !e.IsDeleted);

    private IActionResult Missing() => NotFound(new { message = "Employee not found." });

    private static void Copy(EmployeeDto d, Employee e)
    {
        e.EmployeeName = d.EmployeeName.Trim();
        e.Email = d.Email.Trim();
        e.MobileNumber = d.MobileNumber.Trim();
        e.Department = d.Department.Trim();
        e.Designation = d.Designation.Trim();
        e.JoiningDate = d.JoiningDate!.Value;
        e.Address = d.Address?.Trim();
        e.Gender = d.Gender;
        e.Salary = d.Salary;
        e.IsActive = d.IsActive;
    }
}