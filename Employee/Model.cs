using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using System.Reflection.Emit;

namespace EmployeeApi;

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public bool IsActive { get; set; } = true;
    public DateTime CreatedDate { get; set; } = DateTime.Now;
}

public class Employee
{
    public int Id { get; set; }
    public string EmployeeName { get; set; } = "";
    public string Email { get; set; } = "";
    public string MobileNumber { get; set; } = "";
    public string Department { get; set; } = "";
    public string Designation { get; set; } = "";
    public DateOnly JoiningDate { get; set; }
    public string? Address { get; set; }      // ? means optional
    public string? Gender { get; set; }
    public decimal? Salary { get; set; }
    public bool IsActive { get; set; } = true;
    public bool IsDeleted { get; set; }
    public DateTime CreatedDate { get; set; } = DateTime.Now;
    public DateTime? ModifiedDate { get; set; }
}

// DTOs: the data the API accepts, with validation rules
public record LoginDto([Required] string Login, [Required, MinLength(6)] string Password);

public record EmployeeDto(
    [Required, StringLength(150)] string EmployeeName,
    [Required, EmailAddress, StringLength(150)] string Email,
    [Required, RegularExpression(@"^[6-9]\d{9}$", ErrorMessage = "Enter a valid 10-digit mobile number.")] string MobileNumber,
    [Required, StringLength(100)] string Department,
    [Required, StringLength(100)] string Designation,
    [Required] DateOnly? JoiningDate,
    [StringLength(300)] string? Address,
    [StringLength(10)] string? Gender,
    [Range(0.01, 100000000)] decimal? Salary,
    bool IsActive = true);

// DbContext: the bridge between C# and the database
public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Employee> Employees => Set<Employee>();

    protected override void OnModelCreating(ModelBuilder b) =>
        b.Entity<Employee>().Property(e => e.Salary).HasPrecision(18, 2);
}