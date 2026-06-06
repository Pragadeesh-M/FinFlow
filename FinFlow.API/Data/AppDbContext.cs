using FinFlow.API.Models;
using Microsoft.EntityFrameworkCore;

namespace FinFlow.API.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Transaction> Transactions => Set<Transaction>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Transaction>(e =>
        {
            e.Property(t => t.Amount).HasColumnType("decimal(18,2)");
            e.Property(t => t.Description).HasMaxLength(200);
            e.Property(t => t.Category).HasMaxLength(50);
            e.Property(t => t.Type).HasMaxLength(10);
        });

        // Seed data so the app looks alive from day one
        modelBuilder.Entity<Transaction>().HasData(
            new Transaction { Id = 1, Description = "Salary - FIS Global", Amount = 5500, Category = "Income", Type = "credit", Date = new DateTime(2024, 6, 1), CreatedAt = new DateTime(2024, 6, 1) },
            new Transaction { Id = 2, Description = "Woolworths Grocery", Amount = 120.50m, Category = "Groceries", Type = "debit", Date = new DateTime(2024, 6, 2), CreatedAt = new DateTime(2024, 6, 2) },
            new Transaction { Id = 3, Description = "Netflix Subscription", Amount = 22.99m, Category = "Entertainment", Type = "debit", Date = new DateTime(2024, 6, 3), CreatedAt = new DateTime(2024, 6, 3) },
            new Transaction { Id = 4, Description = "Electricity Bill", Amount = 180, Category = "Utilities", Type = "debit", Date = new DateTime(2024, 6, 5), CreatedAt = new DateTime(2024, 6, 5) },
            new Transaction { Id = 5, Description = "Freelance Payment", Amount = 800, Category = "Income", Type = "credit", Date = new DateTime(2024, 6, 7), CreatedAt = new DateTime(2024, 6, 7) },
            new Transaction { Id = 6, Description = "Gym Membership", Amount = 45, Category = "Health", Type = "debit", Date = new DateTime(2024, 6, 8), CreatedAt = new DateTime(2024, 6, 8) },
            new Transaction { Id = 7, Description = "Coles Supermarket", Amount = 95.30m, Category = "Groceries", Type = "debit", Date = new DateTime(2024, 6, 10), CreatedAt = new DateTime(2024, 6, 10) },
            new Transaction { Id = 8, Description = "Internet - Aussie Broadband", Amount = 69, Category = "Utilities", Type = "debit", Date = new DateTime(2024, 6, 12), CreatedAt = new DateTime(2024, 6, 12) },
            new Transaction { Id = 9, Description = "UberEats Dinner", Amount = 38.50m, Category = "Food & Dining", Type = "debit", Date = new DateTime(2024, 6, 14), CreatedAt = new DateTime(2024, 6, 14) },
            new Transaction { Id = 10, Description = "Salary - FIS Global", Amount = 5500, Category = "Income", Type = "credit", Date = new DateTime(2024, 7, 1), CreatedAt = new DateTime(2024, 7, 1) }
        );
    }
}
