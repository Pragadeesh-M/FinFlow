using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using FinFlow.API.Data;
using FinFlow.API.DTOs;
using FinFlow.API.Models;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseInMemoryDatabase("FinFlowDb"));

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new() { Title = "FinFlow API", Version = "v1", Description = "Banking Transaction Dashboard API" });
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReact", policy =>
        policy.WithOrigins("http://localhost:3000", "http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod());
});

builder.Services.AddHttpClient();

var app = builder.Build();

// Seed the in-memory DB on startup
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();
}

app.UseSwagger();
app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "FinFlow API v1"));
app.UseCors("AllowReact");

// ── GET all transactions (with optional filters) ──────────────────────────────
app.MapGet("/api/transactions", async (
    AppDbContext db,
    string? category,
    string? type,
    DateTime? from,
    DateTime? to) =>
{
    var query = db.Transactions.AsQueryable();

    if (!string.IsNullOrEmpty(category))
        query = query.Where(t => t.Category == category);
    if (!string.IsNullOrEmpty(type))
        query = query.Where(t => t.Type == type);
    if (from.HasValue)
        query = query.Where(t => t.Date >= from.Value);
    if (to.HasValue)
        query = query.Where(t => t.Date <= to.Value);

    var results = await query.OrderByDescending(t => t.Date).ToListAsync();
    return Results.Ok(results.Select(ToDto));
})
.WithName("GetTransactions")
.WithSummary("Get all transactions with optional filters");

// ── GET single transaction ────────────────────────────────────────────────────
app.MapGet("/api/transactions/{id:int}", async (int id, AppDbContext db) =>
{
    var t = await db.Transactions.FindAsync(id);
    return t is null ? Results.NotFound() : Results.Ok(ToDto(t));
})
.WithName("GetTransaction")
.WithSummary("Get a transaction by ID");

// ── POST create transaction ───────────────────────────────────────────────────
app.MapPost("/api/transactions", async (CreateTransactionDto dto, AppDbContext db) =>
{
    var transaction = new Transaction
    {
        Description = dto.Description,
        Amount = dto.Amount,
        Category = dto.Category,
        Type = dto.Type,
        Date = dto.Date,
        Notes = dto.Notes
    };
    db.Transactions.Add(transaction);
    await db.SaveChangesAsync();
    return Results.Created($"/api/transactions/{transaction.Id}", ToDto(transaction));
})
.WithName("CreateTransaction")
.WithSummary("Create a new transaction");

// ── PUT update transaction ────────────────────────────────────────────────────
app.MapPut("/api/transactions/{id:int}", async (int id, UpdateTransactionDto dto, AppDbContext db) =>
{
    var transaction = await db.Transactions.FindAsync(id);
    if (transaction is null) return Results.NotFound();

    transaction.Description = dto.Description;
    transaction.Amount = dto.Amount;
    transaction.Category = dto.Category;
    transaction.Type = dto.Type;
    transaction.Date = dto.Date;
    transaction.Notes = dto.Notes;

    await db.SaveChangesAsync();
    return Results.Ok(ToDto(transaction));
})
.WithName("UpdateTransaction")
.WithSummary("Update an existing transaction");

// ── DELETE transaction ────────────────────────────────────────────────────────
app.MapDelete("/api/transactions/{id:int}", async (int id, AppDbContext db) =>
{
    var transaction = await db.Transactions.FindAsync(id);
    if (transaction is null) return Results.NotFound();

    db.Transactions.Remove(transaction);
    await db.SaveChangesAsync();
    return Results.NoContent();
})
.WithName("DeleteTransaction")
.WithSummary("Delete a transaction");

// ── GET summary (aggregated by category) ─────────────────────────────────────
app.MapGet("/api/transactions/summary", async (AppDbContext db) =>
{
    var all = await db.Transactions.ToListAsync();

    var totalCredits = all.Where(t => t.Type == "credit").Sum(t => t.Amount);
    var totalDebits = all.Where(t => t.Type == "debit").Sum(t => t.Amount);

    var byCategory = all
        .GroupBy(t => t.Category)
        .Select(g => new CategorySummary(g.Key, g.Sum(t => t.Amount), g.Count()))
        .ToList();

    return Results.Ok(new SummaryDto(totalCredits, totalDebits, totalCredits - totalDebits, byCategory));
})
.WithName("GetSummary")
.WithSummary("Get spending summary grouped by category");

// ── GET AI spending insight (calls Claude API) ────────────────────────────────
app.MapGet("/api/transactions/ai-insight", async (AppDbContext db, IHttpClientFactory httpFactory, IConfiguration config) =>
{
    var recent = await db.Transactions
        .OrderByDescending(t => t.Date)
        .Take(30)
        .ToListAsync();

    var txSummary = string.Join("\n", recent.Select(t =>
        $"- {t.Date:yyyy-MM-dd} | {t.Type.ToUpper()} | {t.Category} | ${t.Amount} | {t.Description}"));

    var prompt = $"""
        You are a personal finance assistant. Analyse these recent bank transactions and provide:
        1. A 2-sentence spending pattern summary
        2. Top 2 areas where the user is spending most
        3. One practical saving tip

        Transactions:
        {txSummary}

        Keep the response under 120 words. Be direct and friendly.
        """;

    var apiKey = config["Claude:ApiKey"] ?? Environment.GetEnvironmentVariable("CLAUDE_API_KEY");
    if (string.IsNullOrEmpty(apiKey))
        return Results.Ok(new { insight = "AI insight unavailable — add CLAUDE_API_KEY to appsettings or environment variables to enable this feature." });

    try
    {
        var client = httpFactory.CreateClient();
        client.DefaultRequestHeaders.Add("x-api-key", apiKey);
        client.DefaultRequestHeaders.Add("anthropic-version", "2023-06-01");

        var body = JsonSerializer.Serialize(new
        {
            model = "claude-haiku-4-5-20251001",
            max_tokens = 300,
            messages = new[] { new { role = "user", content = prompt } }
        });

        var response = await client.PostAsync(
            "https://api.anthropic.com/v1/messages",
            new StringContent(body, Encoding.UTF8, "application/json"));

        if (!response.IsSuccessStatusCode)
            return Results.Ok(new { insight = "AI service temporarily unavailable." });

        var json = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(json);
        var text = doc.RootElement
            .GetProperty("content")[0]
            .GetProperty("text")
            .GetString();

        return Results.Ok(new { insight = text });
    }
    catch
    {
        return Results.Ok(new { insight = "AI service temporarily unavailable." });
    }
})
.WithName("GetAiInsight")
.WithSummary("Get AI-powered spending insight from Claude");

// ── GET monthly summaries (real expense data from UQ Cost Analysis) ───────────
app.MapGet("/api/monthly-summaries", (int? year) =>
{
    var data = year.HasValue
        ? FinFlow.API.Data.RealData.Summaries.Where(m => m.Year == year.Value)
        : FinFlow.API.Data.RealData.Summaries;
    return Results.Ok(data);
})
.WithName("GetMonthlySummaries")
.WithSummary("Get real monthly expense summaries from expense tracker");

// ── GET available years ───────────────────────────────────────────────────────
app.MapGet("/api/monthly-summaries/years", () =>
    Results.Ok(FinFlow.API.Data.RealData.Summaries.Select(m => m.Year).Distinct().OrderBy(y => y))
)
.WithName("GetYears")
.WithSummary("Get available years in expense data");

app.Run();

static TransactionResponseDto ToDto(Transaction t) =>
    new(t.Id, t.Description, t.Amount, t.Category, t.Type, t.Date, t.Notes, t.CreatedAt);
