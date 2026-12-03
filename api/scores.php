<?php
/* Scores API for the trivia games (same origin as the pages, so no CORS).
     GET  api/scores.php?game=us-states   -> { top: [...] }                    top 10
     POST api/scores.php  JSON body        -> { id, rank, top: [...] }          save a score
   POST body: { game, name, first, later, revealed, timeMs }
   Ranking: most first-try answers, then fewest revealed, then fastest time, then earliest. */
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

const GAMES = [ /* game id => number of questions */
  'us-states' => 50, 'br-states' => 27,
  'world-world' => 197, 'world-africa' => 54, 'world-asia' => 49, 'world-europe' => 45,
  'world-north-america' => 23, 'world-south-america' => 12, 'world-oceania' => 14,
];
const TOP = 10;
const MIN_MS_PER_QUESTION = 200;   /* faster than this is not a person playing */
const MIN_SECONDS_BETWEEN_SAVES = 15;

function out(int $status, array $body): void { http_response_code($status); echo json_encode($body); exit; }

$cfgFile = __DIR__ . '/config.php';
if (!is_file($cfgFile)) out(500, ['error' => 'Scoreboard is not configured']);
$cfg = require $cfgFile;
try {
  $db = new PDO($cfg['dsn'], $cfg['user'] ?? null, $cfg['pass'] ?? null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
  ]);
} catch (PDOException $e) {
  error_log('scores: db connect failed: ' . $e->getMessage()); /* details go to the server log, never to the player */
  out(503, ['error' => 'Scoreboard unavailable']);
}

function top(PDO $db, string $game): array {
  $q = $db->prepare('SELECT id, name, first_try, with_misses, revealed, time_ms FROM scores WHERE game = ?
                     ORDER BY first_try DESC, revealed ASC, time_ms ASC, id ASC LIMIT ' . TOP);
  $q->execute([$game]);
  return array_map(fn($r) => ['id' => (int)$r['id'], 'name' => $r['name'], 'first' => (int)$r['first_try'],
    'later' => (int)$r['with_misses'], 'revealed' => (int)$r['revealed'], 'timeMs' => (int)$r['time_ms']], $q->fetchAll());
}

$int = fn($v, int $min, int $max) => is_int($v) && $v >= $min && $v <= $max;

try {
  $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

  if ($method === 'GET') {
    $game = (string)($_GET['game'] ?? '');
    if (!isset(GAMES[$game])) out(400, ['error' => 'Unknown game']);
    out(200, ['top' => top($db, $game)]);
  }

  if ($method !== 'POST') { header('Allow: GET, POST'); out(405, ['error' => 'Method not allowed']); }

  $raw = file_get_contents('php://input', false, null, 0, 2048);
  $in = json_decode((string)$raw, true);
  if (!is_array($in)) out(400, ['error' => 'Invalid request']);

  $game = (string)($in['game'] ?? '');
  if (!isset(GAMES[$game])) out(400, ['error' => 'Unknown game']);
  $n = GAMES[$game];

  /* name: valid UTF-8, no control/invisible characters, spaces collapsed, 1-24 characters */
  $name = (string)($in['name'] ?? '');
  if (!preg_match('//u', $name)) out(400, ['error' => 'Invalid name']);
  $name = trim(preg_replace('/\s+/u', ' ', preg_replace('/[\p{C}]/u', '', $name)));
  $len = preg_match_all('/./su', $name); /* characters, not bytes; works without mbstring */
  if ($len < 1 || $len > 24) out(400, ['error' => 'Name must be 1 to 24 characters']);

  [$first, $later, $revealed, $time] = [$in['first'] ?? null, $in['later'] ?? null, $in['revealed'] ?? null, $in['timeMs'] ?? null];
  if (!$int($first, 0, $n) || !$int($later, 0, $n) || !$int($revealed, 0, $n) || $first + $later + $revealed !== $n
      || !$int($time, $n * MIN_MS_PER_QUESTION, 86400000)) out(400, ['error' => 'Invalid score']);

  /* one save per player every few seconds; the IP is stored only as a salted hash */
  $ipHash = hash('sha256', ($cfg['salt'] ?? '') . '|' . ($_SERVER['REMOTE_ADDR'] ?? ''));
  $now = time();
  $q = $db->prepare('SELECT COUNT(*) FROM scores WHERE ip_hash = ? AND created_unix > ?');
  $q->execute([$ipHash, $now - MIN_SECONDS_BETWEEN_SAVES]);
  if ((int)$q->fetchColumn() > 0) out(429, ['error' => 'Please wait a few seconds before saving again']);

  $db->prepare('INSERT INTO scores (game, name, first_try, with_misses, revealed, time_ms, ip_hash, created_unix)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
     ->execute([$game, $name, $first, $later, $revealed, $time, $ipHash, $now]);
  $id = (int)$db->lastInsertId();

  $q = $db->prepare('SELECT COUNT(*) FROM scores WHERE game = ? AND (first_try > ?
                       OR (first_try = ? AND revealed < ?)
                       OR (first_try = ? AND revealed = ? AND time_ms < ?)
                       OR (first_try = ? AND revealed = ? AND time_ms = ? AND id < ?))');
  $q->execute([$game, $first, $first, $revealed, $first, $revealed, $time, $first, $revealed, $time, $id]);
  out(201, ['id' => $id, 'rank' => (int)$q->fetchColumn() + 1, 'top' => top($db, $game)]);
} catch (PDOException $e) {
  error_log('scores: query failed: ' . $e->getMessage());
  out(503, ['error' => 'Scoreboard unavailable']);
}
