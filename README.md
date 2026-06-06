# FinFlow — AI-Powered Banking Transaction Dashboard

A full-stack banking transaction dashboard built with **ASP.NET Core 10 Web API**, **React + TypeScript**, and **Claude AI** for spending insights.

![CI](https://github.com/Pragadeesh-M/FinFlow/actions/workflows/ci.yml/badge.svg)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | ASP.NET Core 10 Minimal API (C#) |
| ORM | Entity Framework Core (In-Memory / SQL Server) |
| Frontend | React 18 + TypeScript |
| Charts | Recharts |
| AI | Anthropic Claude API (claude-haiku) |
| CI/CD | GitHub Actions |

## Features

- **Full CRUD** — Create, read, update, delete transactions
- **Filtering** — Filter by type (credit/debit), category, date range
- **Spending Summary** — Real-time aggregation by category with bar charts
- **AI Insight** — One-click Claude AI analysis of spending patterns
- **Swagger UI** — Self-documenting REST API at `/swagger`

## Running Locally

### Backend (API)
```bash
cd FinFlow.API
dotnet run
# API: http://localhost:5070
# Swagger: http://localhost:5070/swagger
```

### Frontend (React)
```bash
cd finflow-ui
npm install
npm start
# UI: http://localhost:3000
```

### Enable AI Insight (optional)
Add your Claude API key to `FinFlow.API/appsettings.json`:
```json
{
  "Claude": {
    "ApiKey": "your-key-here"
  }
}
```
Or set the environment variable: `CLAUDE_API_KEY=your-key`

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/transactions` | List all (supports `?type=debit&category=Groceries`) |
| GET | `/api/transactions/{id}` | Get by ID |
| POST | `/api/transactions` | Create new |
| PUT | `/api/transactions/{id}` | Update |
| DELETE | `/api/transactions/{id}` | Delete |
| GET | `/api/transactions/summary` | Aggregated summary by category |
| GET | `/api/transactions/ai-insight` | Claude AI spending analysis |

## Architecture

```
FinFlow/
├── FinFlow.API/          # ASP.NET Core Minimal API
│   ├── Models/           # Transaction entity
│   ├── DTOs/             # Request/response records
│   ├── Data/             # EF Core DbContext + seed data
│   └── Program.cs        # All endpoints (Minimal API style)
├── finflow-ui/           # React + TypeScript frontend
│   └── src/
│       ├── App.tsx        # Main dashboard component
│       ├── api.ts         # Axios API client
│       └── types.ts       # TypeScript interfaces
└── .github/workflows/    # GitHub Actions CI
```
