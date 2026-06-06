namespace FinFlow.API.DTOs;

public record CreateTransactionDto(
    string Description,
    decimal Amount,
    string Category,
    string Type,
    DateTime Date,
    string? Notes
);

public record UpdateTransactionDto(
    string Description,
    decimal Amount,
    string Category,
    string Type,
    DateTime Date,
    string? Notes
);

public record TransactionResponseDto(
    int Id,
    string Description,
    decimal Amount,
    string Category,
    string Type,
    DateTime Date,
    string? Notes,
    DateTime CreatedAt
);

public record SummaryDto(
    decimal TotalCredits,
    decimal TotalDebits,
    decimal NetBalance,
    List<CategorySummary> ByCategory
);

public record CategorySummary(string Category, decimal Total, int Count);
