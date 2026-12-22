# Assessment 05 – Python Property Analytics
- **Objective**: Calculate occupancy rate, gross/net rental yield, arrears ratio, maintenance cost, and income-cap valuation indicators using `Decimal`.
- **Implementation**: `services/property-analytics/app/main.py` (`/api/v1/analytics/portfolio`).
- **Setup & Run**: `cd services/property-analytics && uvicorn app.main:app --port 8000`.
- **Tests**: `pytest -v` (7/7 passing, including `test_analytics_decimal_calculations`).
- **Limitations**: Valuation indicators are explicitly labeled as educational estimates, not certified appraisals.
