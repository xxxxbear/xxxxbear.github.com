<?php
declare(strict_types=1);

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedPrefixes = [
    'https://www.tinyint.top',
    'http://www.tinyint.top',
    'https://tinyint.top',
    'http://tinyint.top',
    'https://xxxxbear.github.io',
    'http://localhost',
    'http://127.0.0.1',
];
foreach ($allowedPrefixes as $prefix) {
    if ($origin !== '' && strpos($origin, $prefix) === 0) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Vary: Origin');
        break;
    }
}
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'POST only']);
    exit;
}

$raw = file_get_contents('php://input');
$body = json_decode($raw ?: '', true);
if (!is_array($body)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid JSON body']);
    exit;
}

$apiKey = trim((string)($body['apiKey'] ?? ''));
$limit = (int)($body['limit'] ?? 5);
$activityType = trim((string)($body['activityType'] ?? 'running'));

if ($apiKey === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Missing apiKey']);
    exit;
}
if ($limit < 1) {
    $limit = 1;
}
if ($limit > 20) {
    $limit = 20;
}

$base = 'https://personal.connectapi.garmin.com';

function http_request(string $method, string $url, array $headers, ?string $postBody = null): array
{
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    curl_setopt($ch, CURLOPT_TIMEOUT, 45);
    if ($postBody !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $postBody);
    }
    $content = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    return [$code, $content === false ? '' : $content, $err];
}

[$code, $token, $err] = http_request(
    'POST',
    $base . '/personalapitoken-service/personal-api/personal-api-key/token',
    ['Authorization: ApiKey ' . $apiKey]
);

if ($token === '' || $code < 200 || $code >= 300) {
    http_response_code(502);
    echo json_encode(['error' => 'Token request failed', 'status' => $code, 'detail' => $err ?: substr($token, 0, 200)]);
    exit;
}

$accessToken = trim($token);
$query = http_build_query([
    'start' => 0,
    'limit' => $limit,
    'activityType' => $activityType,
]);
[$code, $actJson, $err] = http_request(
    'GET',
    $base . '/activitylist-service/activities/search/activities?' . $query,
    [
        'Authorization: Bearer ' . $accessToken,
        'Accept: application/json',
    ]
);

if ($code < 200 || $code >= 300) {
    http_response_code(502);
    echo json_encode(['error' => 'Activities request failed', 'status' => $code, 'detail' => $err ?: substr($actJson, 0, 300)]);
    exit;
}

$list = json_decode($actJson, true);
if (!is_array($list)) {
    $list = [];
}
if (isset($list['activities']) && is_array($list['activities'])) {
    $list = $list['activities'];
}

function pick(array $row, array $keys)
{
    foreach ($keys as $k) {
        if (array_key_exists($k, $row) && $row[$k] !== null && $row[$k] !== '') {
            return $row[$k];
        }
    }
    return null;
}

function km_from_m($m): ?float
{
    if ($m === null) {
        return null;
    }
    $v = (float)$m;
    if ($v <= 0) {
        return null;
    }
    return round($v / 1000.0, 2);
}

function pace_str($distanceM, $durationSec): ?string
{
    if ($distanceM === null || $durationSec === null) {
        return null;
    }
    $d = (float)$distanceM;
    $s = (float)$durationSec;
    if ($d <= 0 || $s <= 0) {
        return null;
    }
    $pace = $s / ($d / 1000.0);
    $min = (int)floor($pace / 60);
    $sec = (int)round(fmod($pace, 60));
    if ($sec === 60) {
        $min++;
        $sec = 0;
    }
    return sprintf('%d:%02d', $min, $sec);
}

$runs = [];
foreach ($list as $a) {
    if (!is_array($a)) {
        continue;
    }
    $startLocal = pick($a, ['startTimeLocal', 'beginTimestamp', 'startTime']);
    $dateStr = null;
    $timeStr = null;
    if (is_string($startLocal) && strlen($startLocal) >= 10) {
        $dateStr = substr($startLocal, 0, 10);
        if (strlen($startLocal) >= 19) {
            $timeStr = substr($startLocal, 11, 8);
        }
    }
    $distanceM = pick($a, ['distance', 'sumDistance']);
    $duration = pick($a, ['duration', 'movingDuration', 'elapsedDuration']);
    $durationSec = $duration !== null ? (float)$duration : null;
    if ($durationSec !== null && $durationSec > 86400) {
        $durationSec = $durationSec / 1000.0;
    }
    $avgHr = pick($a, ['averageHR', 'avgHr', 'averageHeartRate']);

    $runs[] = [
        'id' => pick($a, ['activityId', 'activityID', 'id']),
        'name' => (string)(pick($a, ['activityName', 'name']) ?: '跑步'),
        'date' => $dateStr,
        'timeLocal' => $timeStr,
        'distanceKm' => km_from_m($distanceM),
        'durationMin' => $durationSec !== null ? round($durationSec / 60.0, 1) : null,
        'pace' => pace_str($distanceM, $durationSec),
        'avgHr' => $avgHr !== null ? (int)$avgHr : null,
    ];
}

$payload = [
    'updatedAt' => gmdate('Y-m-d\TH:i:s\Z'),
    'source' => 'garmin-connect-personal-api',
    'activityFilter' => $activityType,
    'runs' => $runs,
];

echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);