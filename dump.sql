MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- 1. Show all tables
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SHOW TABLES;
+------------------------------+
| Tables_in_gabalakad_database |
+------------------------------+
| activity_log                 |
| alert                        |
| battery_status               |
| contact                      |
| dashboard_activity_latest    |
| dashboard_battery_latest     |
| dashboard_location_latest    |
| dashboard_reflector_latest   |
| dashboard_sensor_latest      |
| device                       |
| gps_tracking                 |
| location_log                 |
| location_logs_view           |
| night_reflector_status       |
| sensor_log                   |
| user                         |
| user_contact                 |
+------------------------------+
17 rows in set (0.0007 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL >
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- 2. Describe each table (structure + data types)
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE user;
+---------------------+--------------+------+-----+-------------------+-----------------------------------------------+
| Field               | Type         | Null | Key | Default           | Extra                                         |
+---------------------+--------------+------+-----+-------------------+-----------------------------------------------+
| user_id             | int          | NO   | PRI | NULL              | auto_increment                                |
| name                | varchar(100) | NO   |     | NULL              |                                               |
| blind_full_name     | varchar(100) | YES  |     | NULL              |                                               |
| blind_age           | int          | YES  |     | NULL              |                                               |
| blind_phone_number  | varchar(20)  | YES  |     | NULL              |                                               |
| first_name          | varchar(100) | NO   |     | NULL              |                                               |
| last_name           | varchar(100) | NO   |     | NULL              |                                               |
| email               | varchar(100) | NO   | UNI | NULL              |                                               |
| phone_number        | varchar(20)  | NO   |     | NULL              |                                               |
| impairment_level    | varchar(50)  | NO   |     | NULL              |                                               |
| device_id           | int          | YES  |     | NULL              |                                               |
| password            | varchar(255) | NO   |     | NULL              |                                               |
| is_verified         | tinyint(1)   | NO   |     | 0                 |                                               |
| verification_code   | varchar(10)  | YES  |     | NULL              |                                               |
| created_at          | timestamp    | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED                             |
| updated_at          | timestamp    | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED on update CURRENT_TIMESTAMP |
| refresh_token       | varchar(255) | YES  |     | NULL              |                                               |
| relationship        | varchar(50)  | YES  |     | NULL              |                                               |
| reset_token         | varchar(255) | YES  |     | NULL              |                                               |
| reset_token_expires | datetime     | YES  |     | NULL              |                                               |
| avatar              | varchar(255) | YES  |     | NULL              |                                               |
+---------------------+--------------+------+-----+-------------------+-----------------------------------------------+
21 rows in set (0.0014 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE contact;
+--------------+--------------+------+-----+-------------------+-----------------------------------------------+
| Field        | Type         | Null | Key | Default           | Extra                                         |
+--------------+--------------+------+-----+-------------------+-----------------------------------------------+
| contact_id   | int          | NO   | PRI | NULL              | auto_increment                                |
| name         | varchar(100) | NO   |     | NULL              |                                               |
| phone_number | varchar(20)  | NO   | UNI | NULL              |                                               |
| password     | varchar(255) | NO   |     | NULL              |                                               |
| google_id    | varchar(128) | YES  |     | NULL              |                                               |
| email        | varchar(100) | YES  |     | NULL              |                                               |
| is_active    | bit(1)       | NO   |     | b'1'              |                                               |
| created_at   | timestamp    | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED                             |
| updated_at   | timestamp    | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED on update CURRENT_TIMESTAMP |
+--------------+--------------+------+-----+-------------------+-----------------------------------------------+
9 rows in set (0.0010 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE device;
+---------------+--------------+------+-----+-------------------+-----------------------------------------------+
| Field         | Type         | Null | Key | Default           | Extra                                         |
+---------------+--------------+------+-----+-------------------+-----------------------------------------------+
| device_id     | int          | NO   | PRI | NULL              | auto_increment                                |
| serial_number | varchar(100) | NO   | UNI | NULL              |                                               |
| is_active     | bit(1)       | NO   |     | b'1'              |                                               |
| created_at    | timestamp    | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED                             |
| updated_at    | timestamp    | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED on update CURRENT_TIMESTAMP |
+---------------+--------------+------+-----+-------------------+-----------------------------------------------+
5 rows in set (0.0010 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE alert;
+-------------------+--------------+------+-----+-------------------+-------------------+
| Field             | Type         | Null | Key | Default           | Extra             |
+-------------------+--------------+------+-----+-------------------+-------------------+
| alert_id          | int          | NO   | PRI | NULL              | auto_increment    |
| device_id         | int          | NO   | MUL | NULL              |                   |
| serial_number     | varchar(100) | YES  |     | NULL              |                   |
| user_id           | int          | NO   | MUL | NULL              |                   |
| alert_type        | varchar(50)  | NO   | MUL | NULL              |                   |
| alert_description | text         | NO   |     | NULL              |                   |
| trigger_type      | varchar(50)  | YES  |     | NULL              |                   |
| timestamp         | datetime     | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
| is_resolved       | bit(1)       | YES  |     | b'0'              |                   |
| resolved_at       | datetime     | YES  |     | NULL              |                   |
| created_at        | timestamp    | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
+-------------------+--------------+------+-----+-------------------+-------------------+
11 rows in set (0.0009 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE gps_tracking;
+---------------+--------------+------+-----+-------------------+-------------------+
| Field         | Type         | Null | Key | Default           | Extra             |
+---------------+--------------+------+-----+-------------------+-------------------+
| gps_track_id  | int          | NO   | PRI | NULL              | auto_increment    |
| device_id     | int          | NO   | MUL | NULL              |                   |
| serial_number | varchar(100) | YES  |     | NULL              |                   |
| latitude      | float(10,6)  | NO   | MUL | NULL              |                   |
| longitude     | float(10,6)  | NO   |     | NULL              |                   |
| timestamp     | datetime     | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
| created_at    | timestamp    | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
+---------------+--------------+------+-----+-------------------+-------------------+
7 rows in set (0.0008 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE location_log;
+-----------------+--------------+------+-----+-------------------+-------------------+
| Field           | Type         | Null | Key | Default           | Extra             |
+-----------------+--------------+------+-----+-------------------+-------------------+
| log_id          | int          | NO   | PRI | NULL              | auto_increment    |
| device_id       | int          | NO   | MUL | NULL              |                   |
| serial_number   | varchar(100) | YES  |     | NULL              |                   |
| latitude        | float(10,6)  | NO   | MUL | NULL              |                   |
| longitude       | float(10,6)  | NO   |     | NULL              |                   |
| timestamp       | datetime     | NO   | MUL | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
| created_at      | timestamp    | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
| altitude        | float        | YES  |     | NULL              |                   |
| speed           | float        | YES  |     | NULL              |                   |
| heading         | float        | YES  |     | NULL              |                   |
| accuracy        | float        | YES  |     | NULL              |                   |
| signal_strength | int          | YES  |     | NULL              |                   |
| street_name     | varchar(255) | YES  |     | NULL              |                   |
| city_name       | varchar(255) | YES  |     | NULL              |                   |
| place_name      | varchar(255) | YES  |     | NULL              |                   |
| context_tag     | varchar(255) | YES  |     | NULL              |                   |
| poi_name        | varchar(255) | YES  |     | NULL              |                   |
| poi_type        | varchar(100) | YES  |     | NULL              |                   |
| poi_distance_m  | int          | YES  |     | NULL              |                   |
| poi_distance_km | float        | YES  |     | NULL              |                   |
| poi_lat         | float(10,6)  | YES  |     | NULL              |                   |
| poi_lon         | float(10,6)  | YES  |     | NULL              |                   |
| poi_distance    | float        | YES  |     | NULL              |                   |
+-----------------+--------------+------+-----+-------------------+-------------------+
23 rows in set (0.0012 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE sensor_log;
+--------------+---------------+------+-----+-------------------+-------------------+
| Field        | Type          | Null | Key | Default           | Extra             |
+--------------+---------------+------+-----+-------------------+-------------------+
| sens_log_id  | int           | NO   | PRI | NULL              | auto_increment    |
| device_id    | int           | NO   | MUL | NULL              |                   |
| sensor_type  | varchar(50)   | NO   | MUL | NULL              |                   |
| sensor_value | decimal(10,4) | YES  |     | NULL              |                   |
| timestamp    | datetime      | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
| created_at   | timestamp     | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
+--------------+---------------+------+-----+-------------------+-------------------+
6 rows in set (0.0008 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE user_contact;
+-----------------+-------------+------+-----+-------------------+-------------------+
| Field           | Type        | Null | Key | Default           | Extra             |
+-----------------+-------------+------+-----+-------------------+-------------------+
| user_contact_id | int         | NO   | PRI | NULL              | auto_increment    |
| contact_id      | int         | NO   | MUL | NULL              |                   |
| user_id         | int         | NO   | MUL | NULL              |                   |
| relationship    | varchar(50) | NO   | MUL | NULL              |                   |
| created_at      | timestamp   | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
+-----------------+-------------+------+-----+-------------------+-------------------+
5 rows in set (0.0008 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE battery_status;
+---------------+--------------+------+-----+-------------------+-------------------+
| Field         | Type         | Null | Key | Default           | Extra             |
+---------------+--------------+------+-----+-------------------+-------------------+
| battery_id    | int          | NO   | PRI | NULL              | auto_increment    |
| device_id     | int          | NO   | MUL | NULL              |                   |
| battery_level | decimal(5,2) | NO   |     | NULL              |                   |
| timestamp     | datetime     | NO   | MUL | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
+---------------+--------------+------+-----+-------------------+-------------------+
4 rows in set (0.0010 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE night_reflector_status;
+--------------+------------------+------+-----+-------------------+-------------------+
| Field        | Type             | Null | Key | Default           | Extra             |
+--------------+------------------+------+-----+-------------------+-------------------+
| reflector_id | int              | NO   | PRI | NULL              | auto_increment    |
| device_id    | int              | NO   | MUL | NULL              |                   |
| status       | enum('on','off') | NO   |     | NULL              |                   |
| timestamp    | datetime         | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
+--------------+------------------+------+-----+-------------------+-------------------+
4 rows in set (0.0008 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE activity_log;
+------------+-------------+------+-----+-------------------+-------------------+
| Field      | Type        | Null | Key | Default           | Extra             |
+------------+-------------+------+-----+-------------------+-------------------+
| id         | int         | NO   | PRI | NULL              | auto_increment    |
| device_id  | int         | NO   | MUL | NULL              |                   |
| event_type | varchar(64) | NO   |     | NULL              |                   |
| payload    | json        | YES  |     | NULL              |                   |
| timestamp  | datetime    | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
+------------+-------------+------+-----+-------------------+-------------------+
5 rows in set (0.0008 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL >
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- 3. Show all indexes per table
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SHOW INDEX FROM user;
+-------+------------+----------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| Table | Non_unique | Key_name | Seq_in_index | Column_name | Collation | Cardinality | Sub_part | Packed | Null | Index_type | Comment | Index_comment | Visible | Expression |
+-------+------------+----------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| user  |          0 | PRIMARY  |            1 | user_id     | A         |           2 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| user  |          0 | email    |            1 | email       | A         |           2 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
+-------+------------+----------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
2 rows in set (0.0067 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SHOW INDEX FROM contact;
+---------+------------+--------------+--------------+--------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| Table   | Non_unique | Key_name     | Seq_in_index | Column_name  | Collation | Cardinality | Sub_part | Packed | Null | Index_type | Comment | Index_comment | Visible | Expression |
+---------+------------+--------------+--------------+--------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| contact |          0 | PRIMARY      |            1 | contact_id   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| contact |          0 | phone_number |            1 | phone_number | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
+---------+------------+--------------+--------------+--------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
2 rows in set (0.0031 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SHOW INDEX FROM device;
+--------+------------+---------------+--------------+---------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| Table  | Non_unique | Key_name      | Seq_in_index | Column_name   | Collation | Cardinality | Sub_part | Packed | Null | Index_type | Comment | Index_comment | Visible | Expression |
+--------+------------+---------------+--------------+---------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| device |          0 | PRIMARY       |            1 | device_id     | A         |           2 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| device |          0 | serial_number |            1 | serial_number | A         |           2 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
+--------+------------+---------------+--------------+---------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
2 rows in set (0.0025 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SHOW INDEX FROM alert;
+-------+------------+--------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| Table | Non_unique | Key_name                 | Seq_in_index | Column_name | Collation | Cardinality | Sub_part | Packed | Null | Index_type | Comment | Index_comment | Visible | Expression |
+-------+------------+--------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| alert |          0 | PRIMARY                  |            1 | alert_id    | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| alert |          1 | idx_alert_device_id      |            1 | device_id   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| alert |          1 | idx_alert_user_id        |            1 | user_id     | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| alert |          1 | idx_alert_type_timestamp |            1 | alert_type  | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| alert |          1 | idx_alert_type_timestamp |            2 | timestamp   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
+-------+------------+--------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
5 rows in set (0.0057 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SHOW INDEX FROM gps_tracking;
+--------------+------------+-------------------+--------------+--------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| Table        | Non_unique | Key_name          | Seq_in_index | Column_name  | Collation | Cardinality | Sub_part | Packed | Null | Index_type | Comment | Index_comment | Visible | Expression |
+--------------+------------+-------------------+--------------+--------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| gps_tracking |          0 | PRIMARY           |            1 | gps_track_id | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| gps_tracking |          1 | idx_gps_device_id |            1 | device_id    | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| gps_tracking |          1 | idx_gps_lat_long  |            1 | latitude     | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| gps_tracking |          1 | idx_gps_lat_long  |            2 | longitude    | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
+--------------+------------+-------------------+--------------+--------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
4 rows in set (0.0047 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SHOW INDEX FROM location_log;
+--------------+------------+-------------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| Table        | Non_unique | Key_name                      | Seq_in_index | Column_name | Collation | Cardinality | Sub_part | Packed | Null | Index_type | Comment | Index_comment | Visible | Expression |
+--------------+------------+-------------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| location_log |          0 | PRIMARY                       |            1 | log_id      | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| location_log |          1 | idx_loc_device_id             |            1 | device_id   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| location_log |          1 | idx_loc_latitude              |            1 | latitude    | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| location_log |          1 | idx_loc_timestamp             |            1 | timestamp   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| location_log |          1 | idx_location_device_timestamp |            1 | device_id   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| location_log |          1 | idx_location_device_timestamp |            2 | timestamp   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
+--------------+------------+-------------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
6 rows in set (0.0068 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SHOW INDEX FROM sensor_log;
+------------+------------+---------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| Table      | Non_unique | Key_name                  | Seq_in_index | Column_name | Collation | Cardinality | Sub_part | Packed | Null | Index_type | Comment | Index_comment | Visible | Expression |
+------------+------------+---------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| sensor_log |          0 | PRIMARY                   |            1 | sens_log_id | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| sensor_log |          1 | idx_sensor_device_id      |            1 | device_id   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| sensor_log |          1 | idx_sensor_type_timestamp |            1 | sensor_type | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| sensor_log |          1 | idx_sensor_type_timestamp |            2 | timestamp   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
+------------+------------+---------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
4 rows in set (0.0047 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SHOW INDEX FROM user_contact;
+--------------+------------+---------------------+--------------+-----------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| Table        | Non_unique | Key_name            | Seq_in_index | Column_name     | Collation | Cardinality | Sub_part | Packed | Null | Index_type | Comment | Index_comment | Visible | Expression |
+--------------+------------+---------------------+--------------+-----------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| user_contact |          0 | PRIMARY             |            1 | user_contact_id | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| user_contact |          1 | idx_uc_contact_id   |            1 | contact_id      | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| user_contact |          1 | idx_uc_user_id      |            1 | user_id         | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| user_contact |          1 | idx_uc_relationship |            1 | relationship    | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
+--------------+------------+---------------------+--------------+-----------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
4 rows in set (0.0056 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SHOW INDEX FROM battery_status;
+----------------+------------+------------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| Table          | Non_unique | Key_name                     | Seq_in_index | Column_name | Collation | Cardinality | Sub_part | Packed | Null | Index_type | Comment | Index_comment | Visible | Expression |
+----------------+------------+------------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| battery_status |          0 | PRIMARY                      |            1 | battery_id  | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| battery_status |          1 | idx_battery_device           |            1 | device_id   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| battery_status |          1 | idx_battery_timestamp        |            1 | timestamp   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| battery_status |          1 | idx_battery_device_timestamp |            1 | device_id   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| battery_status |          1 | idx_battery_device_timestamp |            2 | timestamp   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
+----------------+------------+------------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
5 rows in set (0.0058 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SHOW INDEX FROM night_reflector_status;
+------------------------+------------+---------------------------+--------------+--------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| Table                  | Non_unique | Key_name                  | Seq_in_index | Column_name  | Collation | Cardinality | Sub_part | Packed | Null | Index_type | Comment | Index_comment | Visible | Expression |
+------------------------+------------+---------------------------+--------------+--------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| night_reflector_status |          0 | PRIMARY                   |            1 | reflector_id | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| night_reflector_status |          1 | idx_reflector_device_time |            1 | device_id    | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| night_reflector_status |          1 | idx_reflector_device_time |            2 | timestamp    | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
+------------------------+------------+---------------------------+--------------+--------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
3 rows in set (0.0037 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SHOW INDEX FROM activity_log;
+--------------+------------+--------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| Table        | Non_unique | Key_name                 | Seq_in_index | Column_name | Collation | Cardinality | Sub_part | Packed | Null | Index_type | Comment | Index_comment | Visible | Expression |
+--------------+------------+--------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
| activity_log |          0 | PRIMARY                  |            1 | id          | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| activity_log |          1 | idx_activity_device_time |            1 | device_id   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
| activity_log |          1 | idx_activity_device_time |            2 | timestamp   | A         |           0 |     NULL | NULL   |      | BTREE      |         |               | YES     | NULL       |
+--------------+------------+--------------------------+--------------+-------------+-----------+-------------+----------+--------+------+------------+---------+---------------+---------+------------+
3 rows in set (0.0037 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL >
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- 4. Show all foreign key relationships
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT
                                                   ->     table_name,
                                                   ->     constraint_name,
                                                   ->     referenced_table_name,
                                                   ->     referenced_column_name
                                                   -> FROM information_schema.KEY_COLUMN_USAGE
                                                   -> WHERE TABLE_SCHEMA = 'gabalakad_database'
                                                   -> AND referenced_table_name IS NOT NULL
                                                   -> ORDER BY table_name;
+------------------------+-------------------------------+-----------------------+------------------------+
| TABLE_NAME             | CONSTRAINT_NAME               | REFERENCED_TABLE_NAME | REFERENCED_COLUMN_NAME |
+------------------------+-------------------------------+-----------------------+------------------------+
| activity_log           | activity_log_ibfk_1           | device                | device_id              |
| alert                  | alert_ibfk_1                  | device                | device_id              |
| alert                  | alert_ibfk_2                  | user                  | user_id                |
| alert                  | fk_alert_device               | device                | device_id              |
| alert                  | fk_alert_user                 | user                  | user_id                |
| battery_status         | battery_status_ibfk_1         | device                | device_id              |
| battery_status         | fk_battery_device             | device                | device_id              |
| gps_tracking           | fk_gps_device                 | device                | device_id              |
| location_log           | fk_location_device            | device                | device_id              |
| location_log           | location_log_ibfk_1           | device                | device_id              |
| night_reflector_status | fk_reflector_device           | device                | device_id              |
| night_reflector_status | night_reflector_status_ibfk_1 | device                | device_id              |
| sensor_log             | fk_sensor_device              | device                | device_id              |
| sensor_log             | sensor_log_ibfk_1             | device                | device_id              |
| user_contact           | user_contact_ibfk_1           | contact               | contact_id             |
| user_contact           | user_contact_ibfk_2           | user                  | user_id                |
+------------------------+-------------------------------+-----------------------+------------------------+
16 rows in set (0.0021 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL >
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- 5. Show all views (for dashboards)
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SHOW FULL TABLES WHERE TABLE_TYPE = 'VIEW';
+------------------------------+------------+
| Tables_in_gabalakad_database | Table_type |
+------------------------------+------------+
| dashboard_activity_latest    | VIEW       |
| dashboard_battery_latest     | VIEW       |
| dashboard_location_latest    | VIEW       |
| dashboard_reflector_latest   | VIEW       |
| dashboard_sensor_latest      | VIEW       |
| location_logs_view           | VIEW       |
+------------------------------+------------+
6 rows in set (0.0008 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL >
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- 6. Describe each dashboard view (optional)
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE dashboard_battery_latest;
+---------------+--------------+------+-----+-------------------+-------------------+
| Field         | Type         | Null | Key | Default           | Extra             |
+---------------+--------------+------+-----+-------------------+-------------------+
| device_id     | int          | NO   |     | NULL              |                   |
| battery_level | decimal(5,2) | NO   |     | NULL              |                   |
| timestamp     | datetime     | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
+---------------+--------------+------+-----+-------------------+-------------------+
3 rows in set (0.0010 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE dashboard_sensor_latest;
+--------------+---------------+------+-----+-------------------+-------------------+
| Field        | Type          | Null | Key | Default           | Extra             |
+--------------+---------------+------+-----+-------------------+-------------------+
| device_id    | int           | NO   |     | NULL              |                   |
| sensor_type  | varchar(50)   | NO   |     | NULL              |                   |
| sensor_value | decimal(10,4) | YES  |     | NULL              |                   |
| timestamp    | datetime      | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
+--------------+---------------+------+-----+-------------------+-------------------+
4 rows in set (0.0007 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE dashboard_location_latest;
+-----------------+--------------+------+-----+-------------------+-------------------+
| Field           | Type         | Null | Key | Default           | Extra             |
+-----------------+--------------+------+-----+-------------------+-------------------+
| device_id       | int          | NO   |     | NULL              |                   |
| latitude        | float(10,6)  | NO   |     | NULL              |                   |
| longitude       | float(10,6)  | NO   |     | NULL              |                   |
| timestamp       | datetime     | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
| street_name     | varchar(255) | YES  |     | NULL              |                   |
| city_name       | varchar(255) | YES  |     | NULL              |                   |
| place_name      | varchar(255) | YES  |     | NULL              |                   |
| context_tag     | varchar(255) | YES  |     | NULL              |                   |
| poi_name        | varchar(255) | YES  |     | NULL              |                   |
| poi_type        | varchar(100) | YES  |     | NULL              |                   |
| poi_distance    | float        | YES  |     | NULL              |                   |
| poi_distance_m  | int          | YES  |     | NULL              |                   |
| poi_distance_km | float        | YES  |     | NULL              |                   |
| poi_lat         | float(10,6)  | YES  |     | NULL              |                   |
| poi_lon         | float(10,6)  | YES  |     | NULL              |                   |
+-----------------+--------------+------+-----+-------------------+-------------------+
15 rows in set (0.0010 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE dashboard_reflector_latest;
+-----------+------------------+------+-----+-------------------+-------------------+
| Field     | Type             | Null | Key | Default           | Extra             |
+-----------+------------------+------+-----+-------------------+-------------------+
| device_id | int              | NO   |     | NULL              |                   |
| status    | enum('on','off') | NO   |     | NULL              |                   |
| timestamp | datetime         | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
+-----------+------------------+------+-----+-------------------+-------------------+
3 rows in set (0.0008 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE dashboard_activity_latest;
+---------------+-------------+------+-----+-------------------+-------------------+
| Field         | Type        | Null | Key | Default           | Extra             |
+---------------+-------------+------+-----+-------------------+-------------------+
| device_id     | int         | NO   |     | NULL              |                   |
| last_activity | varchar(64) | NO   |     | NULL              |                   |
| timestamp     | datetime    | NO   |     | CURRENT_TIMESTAMP | DEFAULT_GENERATED |
+---------------+-------------+------+-----+-------------------+-------------------+
3 rows in set (0.0007 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > DESCRIBE dashboard_latest;
ERROR: 1146 (42S02): Table 'gabalakad_database.dashboard_latest' doesn't exist
 MySQL  localhost:3306 ssl  gabalakad_database  SQL >
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- 7. Quick content previews (first 5 rows for sanity check)
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM user LIMIT 5;
+---------+--------------+-----------------+-----------+--------------------+------------+-----------+-------------+--------------+-------------------+-----------+--------------------------------------------------------------+-------------+-------------------+---------------------+---------------------+---------------+--------------+-------------+---------------------+--------+
| user_id | name         | blind_full_name | blind_age | blind_phone_number | first_name | last_name | email       | phone_number | impairment_level  | device_id | password                                                     | is_verified | verification_code | created_at          | updated_at          | refresh_token | relationship | reset_token | reset_token_expires | avatar |
+---------+--------------+-----------------+-----------+--------------------+------------+-----------+-------------+--------------+-------------------+-----------+--------------------------------------------------------------+-------------+-------------------+---------------------+---------------------+---------------+--------------+-------------+---------------------+--------+
|      24 | test admin   | junjun          |        25 | 09123548730        | test       | admin     | a@gmail.com | 09123548735  | Partially Sighted |      NULL | $2b$10$IXA8Yt9Ipzf7KC/AMmvQp.97C29LQGRMKtq24Ux0dqKB7NALU5Ju. |           0 | 249257            | 2025-10-27 13:47:32 | 2025-10-27 13:47:32 | NULL          | Parent       | NULL        | NULL                | NULL   |
|      26 | tests admins | junjuns         |        25 | 09123548734        | tests      | admins    | b@gmail.com | 09123548734  | Partially Sighted |      NULL | $2b$10$lHB9zkccD7rJdbQPVSq90efvaMZXKMj/D6GeIQ14TeWxEdLNvHiiS |           0 | 751041            | 2025-10-27 13:50:35 | 2025-10-27 13:50:35 | NULL          | Child        | NULL        | NULL                | NULL   |
+---------+--------------+-----------------+-----------+--------------------+------------+-----------+-------------+--------------+-------------------+-----------+--------------------------------------------------------------+-------------+-------------------+---------------------+---------------------+---------------+--------------+-------------+---------------------+--------+
2 rows in set (0.0112 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM contact LIMIT 5;
Empty set (0.0085 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM device LIMIT 5;
+-----------+---------------+-----------+---------------------+---------------------+
| device_id | serial_number | is_active | created_at          | updated_at          |
+-----------+---------------+-----------+---------------------+---------------------+
|        62 | GL001         | 0x01      | 2025-10-27 13:47:32 | 2025-10-27 13:47:32 |
|        63 | GL002         | 0x01      | 2025-10-27 13:50:35 | 2025-10-27 13:50:35 |
+-----------+---------------+-----------+---------------------+---------------------+
2 rows in set (0.0124 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM alert LIMIT 5;
Empty set (0.0074 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM gps_tracking LIMIT 5;
Empty set (0.0073 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM location_log LIMIT 5;
Empty set (0.0087 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM sensor_log LIMIT 5;
Empty set (0.0070 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM user_contact LIMIT 5;
Empty set (0.0104 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM battery_status LIMIT 5;
Empty set (0.0078 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM night_reflector_status LIMIT 5;
Empty set (0.0070 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM activity_log LIMIT 5;
Empty set (0.0068 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL >
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- 8. Quick view data check
Query OK, 0 rows affected (0.0002 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM dashboard_latest LIMIT 5;
ERROR: 1146 (42S02): Table 'gabalakad_database.dashboard_latest' doesn't exist
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM dashboard_battery_latest LIMIT 5;
Empty set (0.0006 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM dashboard_sensor_latest LIMIT 5;
Empty set (0.0004 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM dashboard_location_latest LIMIT 5;
Empty set (0.0006 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM dashboard_reflector_latest LIMIT 5;
Empty set (0.0004 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT * FROM dashboard_activity_latest LIMIT 5;
Empty set (0.0004 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL >
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- 9. Schema summary (counts)
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT COUNT(*) AS total_users FROM user;
+-------------+
| total_users |
+-------------+
|           2 |
+-------------+
1 row in set (0.0008 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT COUNT(*) AS total_devices FROM device;
+---------------+
| total_devices |
+---------------+
|             2 |
+---------------+
1 row in set (0.0004 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT COUNT(*) AS total_contacts FROM contact;
+----------------+
| total_contacts |
+----------------+
|              0 |
+----------------+
1 row in set (0.0004 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT COUNT(*) AS total_alerts FROM alert;
+--------------+
| total_alerts |
+--------------+
|            0 |
+--------------+
1 row in set (0.0004 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT COUNT(*) AS total_sensor_logs FROM sensor_log;
+-------------------+
| total_sensor_logs |
+-------------------+
|                 0 |
+-------------------+
1 row in set (0.0004 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT COUNT(*) AS total_location_logs FROM location_log;
+---------------------+
| total_location_logs |
+---------------------+
|                   0 |
+---------------------+
1 row in set (0.0003 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT COUNT(*) AS total_battery_records FROM battery_status;
+-----------------------+
| total_battery_records |
+-----------------------+
|                     0 |
+-----------------------+
1 row in set (0.0003 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT COUNT(*) AS total_reflector_records FROM night_reflector_status;
+-------------------------+
| total_reflector_records |
+-------------------------+
|                       0 |
+-------------------------+
1 row in set (0.0004 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT COUNT(*) AS total_activity_records FROM activity_log;
+------------------------+
| total_activity_records |
+------------------------+
|                      0 |
+------------------------+
1 row in set (0.0003 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL >
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- 10. Show all timestamps of creation for monitoring
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > SELECT
                                                   ->     table_name,
                                                   ->     create_time
                                                   -> FROM information_schema.tables
                                                   -> WHERE table_schema = 'gabalakad_database'
                                                   -> ORDER BY create_time DESC;
+----------------------------+---------------------+
| TABLE_NAME                 | CREATE_TIME         |
+----------------------------+---------------------+
| activity_log               | 2025-10-27 13:45:34 |
| battery_status             | 2025-10-27 13:45:34 |
| dashboard_activity_latest  | 2025-10-27 13:45:34 |
| dashboard_battery_latest   | 2025-10-27 13:45:34 |
| dashboard_location_latest  | 2025-10-27 13:45:34 |
| dashboard_reflector_latest | 2025-10-27 13:45:34 |
| dashboard_sensor_latest    | 2025-10-27 13:45:34 |
| gps_tracking               | 2025-10-27 13:45:34 |
| location_log               | 2025-10-27 13:45:34 |
| location_logs_view         | 2025-10-27 13:45:34 |
| night_reflector_status     | 2025-10-27 13:45:34 |
| sensor_log                 | 2025-10-27 13:45:34 |
| user_contact               | 2025-10-27 13:45:34 |
| alert                      | 2025-10-27 13:45:33 |
| contact                    | 2025-10-27 13:45:33 |
| device                     | 2025-10-27 13:45:33 |
| user                       | 2025-10-27 13:45:33 |
+----------------------------+---------------------+
17 rows in set (0.0009 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL >
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ----------------------------------------------------------
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- END OF SCHEMA VERIFICATION SCRIPT
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL > -- ==========================================================
Query OK, 0 rows affected (0.0001 sec)
 MySQL  localhost:3306 ssl  gabalakad_database  SQL >
 MySQL  localhost:3306 ssl  gabalakad_database  SQL >