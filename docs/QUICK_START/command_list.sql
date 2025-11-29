✅ SAFE + NOT RESTRICTED COMMANDS
✔️ Database selection
USE database_name;
SELECT DATABASE();

✔️ Show tables
SHOW TABLES;
SHOW TABLES LIKE 'pattern';

✔️ View table structure
SHOW COLUMNS FROM table_name;
SHOW FIELDS FROM table_name;

✔️ View CREATE TABLE statement

Usually allowed:

SHOW CREATE TABLE table_name;

✔️ Check row counts
SELECT COUNT(*) FROM table_name;

✔️ Select data
SELECT * FROM table_name LIMIT 10;
SELECT column FROM table_name WHERE condition;

✔️ Insert / Update / Delete

Allowed because they are basic CRUD:

INSERT INTO table_name (...)
VALUES (...);

UPDATE table_name
SET column = value
WHERE condition;

DELETE FROM table_name
WHERE condition;

✔️ Create / Alter / Drop

(Usually allowed because it only affects your own database)

CREATE TABLE table_name (...);

ALTER TABLE table_name ADD column_name datatype;

DROP TABLE table_name;

✔️ Index operations
CREATE INDEX index_name ON table_name (column);
DROP INDEX index_name ON table_name;