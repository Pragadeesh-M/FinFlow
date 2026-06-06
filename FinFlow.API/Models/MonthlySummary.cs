namespace FinFlow.API.Models;

public record MonthlySummary(
    int Year,
    string Month,
    int MonthNum,
    double Food,
    double Groceries,
    double Misc,
    double Rent,
    double Transport,
    double Airport,
    double TotalSpent,
    double Salary,
    double Profit
);
