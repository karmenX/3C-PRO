# 3C-PRO Database (Microsoft Azure SQL)

This folder contains the Azure SQL (T-SQL) schema, initial 3C+ dataset, and seed script based on the SRS ERD (Fig 17 & Table 7).

## Files

- `01_schema.sql` — Idempotent T-SQL script creating all tables, constraints, and filtered unique indexes (`SAMPLE`, `SURVEY_SAMPLE`, `DEVELOPER`, `SUBMITTED_SAMPLE`, `MODEL`, `TRAINED_ON`, `PREDICTION`, `FEEDBACK`).
- `02_seed_initial_data.sql` — Idempotent, transactional seed script loading all 60 rows from `data/initial_survey_dataset.csv` (including `mystery`, with comma decimals converted to dot decimals), an initial active mock `MODEL` (`MockLinearRegression`), and `TRAINED_ON` mappings.
- `data/initial_survey_dataset.csv` — Original 3C+ survey dataset (60 rows, semicolon-separated).

## Schema Extensions

- `SURVEY_SAMPLE.mystery` (`INT`, `0` or `1`) — Preserves the `Mystery` column from the CSV dataset.
- `MODEL.algorithm` (`VARCHAR(100)`) — Stores the algorithm/model name returned as `active_model` in SRS Fig 11.
- `DEVELOPER.extension_version` (`VARCHAR(20)`) — Matches the user creation payload in SRS Fig 8.

## Setup in Azure Portal Query Editor

1. Open your Azure SQL Database in the Azure Portal and launch **Query editor (preview)**.
2. Run the full contents of `01_schema.sql`.
3. Run the full contents of `02_seed_initial_data.sql`.

Both scripts are safe to re-run without duplicating rows.

## Verification Queries

```sql
SELECT COUNT(*) AS sample_count FROM dbo.SAMPLE;
SELECT COUNT(*) AS survey_sample_count FROM dbo.SURVEY_SAMPLE;
SELECT COUNT(*) AS trained_on_count FROM dbo.TRAINED_ON;
SELECT version_id, algorithm, n_samples, is_active FROM dbo.MODEL;

-- Check decimal values converted properly (expect 3.50, 6.50, 2.50)
SELECT question_no, mystery, result
FROM dbo.SURVEY_SAMPLE
WHERE question_no IN ('7-m', '19-m', '3')
ORDER BY question_no;
```

Expected counts after initial seed:
- `SAMPLE`: `60`
- `SURVEY_SAMPLE`: `60`
- `TRAINED_ON`: `60`
- `MODEL`: `1` row with `is_active = 1`
