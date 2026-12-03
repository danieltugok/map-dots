<?php
/* Copy this file to config.php in this same folder ON THE SERVER and fill in your Hostinger database details
   (hPanel -> Databases -> MySQL Databases). config.php is git-ignored: never commit it. u311803651_ */
return [
  'dsn'  => 'mysql:host=localhost;dbname=u311803651_mapdots;charset=utf8mb4',
  'user' => 'u311803651_mapdots_app',
  'pass' => 'kbemEvPqgwh66NC',
  'salt' => 'any-long-random-string', /* used to hash IP addresses for rate limiting */
];
