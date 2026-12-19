-- ============================================================================
-- 3C-PRO Initial Data Seed Script (Azure SQL / T-SQL)
-- Loads all 60 rows from database/data/initial_survey_dataset.csv (including
-- mystery column; comma decimals converted to dot decimals) and seeds a v1
-- mock active MODEL plus TRAINED_ON mappings.
-- Safe to re-run (idempotent).
-- ============================================================================

SET XACT_ABORT ON;

BEGIN TRANSACTION;

DECLARE @Seed TABLE (
    row_order         INT          IDENTITY(1,1) NOT NULL,
    question_no       VARCHAR(20)  NOT NULL,
    loc               INT          NOT NULL,
    nesting_level     INT          NOT NULL,
    if_count          INT          NOT NULL,
    else_count        INT          NOT NULL,
    for_count         INT          NOT NULL,
    while_count       INT          NOT NULL,
    switch_count      INT          NOT NULL,
    and_or_count      INT          NOT NULL,
    ternary_count     INT          NOT NULL,
    break_count       INT          NOT NULL,
    pointer_count     INT          NOT NULL,
    recursive         INT          NOT NULL,
    mystery           INT          NOT NULL,
    no_of_parameters  INT          NOT NULL,
    result            DECIMAL(4,2) NOT NULL
);

INSERT INTO @Seed (
    question_no, loc, nesting_level, if_count, else_count, for_count,
    while_count, switch_count, and_or_count, ternary_count, break_count,
    pointer_count, recursive, mystery, no_of_parameters, result
) VALUES
    ('1',    4,  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1.00),
    ('1-m',  4,  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1.00),
    ('2',    6,  0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1.00),
    ('2-m',  6,  0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1.00),
    ('4',    9,  2, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3.00),
    ('4-m',  9,  2, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3.00),
    ('22',   8,  1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 3.00),
    ('22-m', 8,  1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 3.00),
    ('23',   10, 2, 2, 0, 1, 0, 0, 2, 0, 0, 0, 0, 0, 4, 3.00),
    ('23-m', 10, 2, 2, 0, 1, 0, 0, 2, 0, 0, 0, 0, 1, 4, 4.00),
    ('7',    11, 2, 1, 0, 1, 0, 0, 2, 0, 0, 0, 0, 0, 4, 3.00),
    ('7-m',  11, 2, 1, 0, 1, 0, 0, 2, 0, 0, 0, 0, 1, 4, 3.50),
    ('8',    15, 4, 3, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 3, 5.00),
    ('8-m',  15, 4, 3, 0, 2, 0, 0, 0, 0, 0, 0, 0, 1, 3, 5.00),
    ('9',    19, 3, 3, 0, 2, 0, 0, 1, 0, 2, 0, 0, 0, 3, 5.00),
    ('9-m',  19, 3, 3, 0, 2, 0, 0, 1, 0, 2, 0, 0, 1, 3, 6.00),
    ('10',   27, 5, 5, 1, 4, 0, 0, 3, 1, 1, 0, 0, 0, 3, 6.00),
    ('10-m', 27, 5, 5, 1, 4, 0, 0, 3, 1, 1, 0, 0, 1, 3, 7.00),
    ('29',   19, 3, 3, 0, 1, 1, 0, 2, 0, 2, 0, 0, 0, 3, 7.00),
    ('29-m', 19, 3, 3, 0, 1, 1, 0, 2, 0, 2, 0, 0, 1, 3, 6.00),
    ('12',   4,  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 1.00),
    ('12-m', 4,  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 5, 1.00),
    ('13',   3,  0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 2.00),
    ('13-m', 3,  0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 2.00),
    ('6',    13, 1, 5, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1.00),
    ('6-m',  13, 1, 5, 4, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1.00),
    ('14',   5,  1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 3.00),
    ('14-m', 5,  1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 3.00),
    ('15',   8,  1, 0, 0, 1, 0, 0, 0, 0, 0, 2, 0, 0, 3, 5.00),
    ('15-m', 8,  1, 0, 0, 1, 0, 0, 0, 0, 0, 2, 0, 1, 3, 4.00),
    ('16',   6,  0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 3, 2.00),
    ('16-m', 6,  0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 1, 3, 4.00),
    ('17',   10, 2, 0, 0, 2, 0, 0, 0, 0, 0, 3, 0, 0, 5, 7.00),
    ('17-m', 10, 2, 0, 0, 2, 0, 0, 0, 0, 0, 3, 0, 1, 5, 7.00),
    ('18',   6,  1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 4.00),
    ('18-m', 6,  1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 1, 1, 5.00),
    ('19',   13, 3, 1, 0, 2, 0, 0, 0, 0, 0, 4, 0, 0, 4, 7.00),
    ('19-m', 13, 3, 1, 0, 2, 0, 0, 0, 0, 0, 4, 0, 1, 4, 6.50),
    ('20',   15, 2, 1, 0, 0, 0, 0, 0, 2, 0, 3, 1, 0, 4, 6.00),
    ('20-m', 15, 2, 1, 0, 0, 0, 0, 0, 2, 0, 3, 1, 1, 4, 5.00),
    ('3',    7,  1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2.50),
    ('3-m',  7,  1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 2, 2.00),
    ('11',   5,  0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 2, 2.00),
    ('11-m', 5,  0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 1, 2, 2.00),
    ('21',   13, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 2.00),
    ('21-m', 13, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 2.00),
    ('5',    11, 3, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 3, 5.00),
    ('5-m',  11, 3, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 1, 3, 4.00),
    ('24',   9,  1, 0, 0, 0, 1, 0, 0, 0, 0, 3, 0, 0, 1, 2.00),
    ('24-m', 9,  1, 0, 0, 0, 1, 0, 0, 0, 0, 3, 0, 1, 1, 2.00),
    ('25',   17, 2, 2, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 3, 2.00),
    ('25-m', 17, 2, 2, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 3, 2.00),
    ('26',   9,  1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 3, 3.00),
    ('26-m', 9,  1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 3, 4.00),
    ('27',   13, 3, 1, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 3, 5.00),
    ('27-m', 13, 3, 1, 0, 3, 0, 0, 0, 0, 0, 0, 0, 1, 3, 6.00),
    ('28',   11, 2, 0, 0, 2, 0, 0, 0, 0, 0, 5, 0, 0, 2, 5.00),
    ('28-m', 11, 2, 0, 0, 2, 0, 0, 0, 0, 0, 5, 0, 1, 2, 7.00),
    ('30',   29, 4, 2, 0, 1, 3, 0, 2, 0, 0, 6, 1, 0, 4, 6.00),
    ('30-m', 29, 4, 2, 0, 1, 3, 0, 2, 0, 0, 6, 1, 1, 4, 6.00);

-- Stage OUTPUT rows in a table variable (SQL Server forbids OUTPUT INTO
-- directly into a table that has enabled foreign key constraints).
DECLARE @Inserted TABLE (
    sample_id    INT          NOT NULL,
    question_no  VARCHAR(20)  NOT NULL,
    mystery      INT          NOT NULL,
    result       DECIMAL(4,2) NOT NULL
);

MERGE INTO dbo.SAMPLE AS target
USING (
    SELECT s.*
    FROM @Seed AS s
    WHERE NOT EXISTS (
        SELECT 1
        FROM dbo.SURVEY_SAMPLE AS ss
        WHERE ss.question_no = s.question_no
    )
) AS src
ON 1 = 0
WHEN NOT MATCHED THEN
    INSERT (
        loc, nesting_level, if_count, else_count, for_count,
        while_count, switch_count, and_or_count, ternary_count, break_count,
        pointer_count, recursive, no_of_parameters, sample_type
    )
    VALUES (
        src.loc, src.nesting_level, src.if_count, src.else_count, src.for_count,
        src.while_count, src.switch_count, src.and_or_count, src.ternary_count, src.break_count,
        src.pointer_count, src.recursive, src.no_of_parameters, 'survey'
    )
OUTPUT inserted.sample_id, src.question_no, src.mystery, src.result
INTO @Inserted (sample_id, question_no, mystery, result);

INSERT INTO dbo.SURVEY_SAMPLE (sample_id, question_no, mystery, result)
SELECT sample_id, question_no, mystery, result
FROM @Inserted;

-- Seed initial v1 mock model if no MODEL exists yet
IF NOT EXISTS (SELECT 1 FROM dbo.MODEL)
BEGIN
    DECLARE @SurveyCount INT = (SELECT COUNT(*) FROM dbo.SURVEY_SAMPLE);
    DECLARE @InitialVersionId INT;

    INSERT INTO dbo.MODEL (
        algorithm, n_samples, model_path, snapshot_path, metadata_path, is_active, previous_version_id
    )
    VALUES (
        'MockLinearRegression',
        @SurveyCount,
        'models/mock_v1.pkl',
        'snapshots/survey_v1.csv',
        'metadata/mock_v1.json',
        1,
        NULL
    );

    SET @InitialVersionId = SCOPE_IDENTITY();

    INSERT INTO dbo.TRAINED_ON (version_id, sample_id, weight, target_value)
    SELECT @InitialVersionId, ss.sample_id, 1.0000, ss.result
    FROM dbo.SURVEY_SAMPLE AS ss
    WHERE NOT EXISTS (
        SELECT 1
        FROM dbo.TRAINED_ON AS t
        WHERE t.version_id = @InitialVersionId
          AND t.sample_id = ss.sample_id
    );
END;

COMMIT TRANSACTION;
