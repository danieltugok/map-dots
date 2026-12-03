<?php
/* Copy this file to config.php in this same folder ON THE SERVER and fill in your Hostinger database details
   (hPanel -> Databases -> MySQL Databases). config.php is git-ignored: never commit it. */
return [
  'dsn'  => 'mysql:host=localhost;dbname=u00000000_db_name;charset=utf8mb4',
  'user' => 'user',
  'pass' => 'pass',
  'salt' => 'any-long-random-string', /* used to hash IP addresses for rate limiting */
];
