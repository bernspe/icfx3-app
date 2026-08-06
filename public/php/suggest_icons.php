<?php
// suggest_icons.php
// POST { nodes: [{ id, label, question? }] }
// Returns { [nodeId]: "iconify:name" }
// Caches results in cache/icon-cache.json — LLM only called for unknown nodes

declare(strict_types=1);
ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

$env = getenv('APP_ENV') ?: 'local';
loadEnv($env === 'local' ? __DIR__ . '/../../.env.server' : '/home/.env.server');

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST')    { jsonError(405, 'Method not allowed'); }

$body  = json_decode(file_get_contents('php://input'), true);
$nodes = $body['nodes'] ?? [];

if (!is_array($nodes) || count($nodes) === 0) {
    echo json_encode((object)[]); exit;
}

// ── Load server-side cache ───────────────────────────────────────────────────
$cacheFile = __DIR__ . '/../../cache/icon-cache.json';
$cache = [];
if (file_exists($cacheFile)) {
    $cache = json_decode(file_get_contents($cacheFile), true) ?: [];
}

// ── Find nodes not yet in cache ──────────────────────────────────────────────
$uncached = array_values(array_filter($nodes, fn($n) => !isset($cache[$n['id'] ?? ''])));

if (!empty($uncached)) {
    $suggested = callLlm(
        $uncached,
        rtrim($_ENV['LLM_BASE_URL'] ?? '', '/'),
        $_ENV['LLM_API_KEY'] ?? '',
        $_ENV['LLM_MODEL']   ?? '',
    );
    // Only cache icons that actually exist in Iconify
    $suggested = validateIcons($suggested);
    foreach ($suggested as $id => $icon) {
        if (is_string($id) && is_string($icon) && $id !== '') {
            $cache[$id] = $icon;
        }
    }
    @mkdir(dirname($cacheFile), 0755, true);
    file_put_contents($cacheFile, json_encode($cache, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
}

// ── Return only the requested ids ───────────────────────────────────────────
$result = [];
foreach ($nodes as $n) {
    $id = $n['id'] ?? '';
    if ($id !== '' && isset($cache[$id])) {
        $result[$id] = $cache[$id];
    }
}

echo json_encode($result, JSON_UNESCAPED_UNICODE);


// ════════════════════════════════════════════════════════════════════════════
// Helpers
// ════════════════════════════════════════════════════════════════════════════

function callLlm(array $nodes, string $baseUrl, string $apiKey, string $model): array
{
    $lines = array_map(fn($n) =>
        sprintf('{"id":"%s","label":"%s"%s}',
            addslashes($n['id']      ?? ''),
            addslashes($n['label']   ?? ''),
            isset($n['question']) && $n['question'] !== '' ? ',"question":"' . addslashes($n['question']) . '"' : '',
        ),
        $nodes
    );

    $systemPrompt = <<<'PROMPT'
You are an icon suggestion assistant for a health and daily-life survey app.
Given a list of survey question nodes (id, label, optional question text), suggest the most semantically fitting Iconify icon for each.

Rules:
- Use ONLY lowercase letters and hyphens in icon names — no underscores, no camelCase.
- Prefer SHORT, SIMPLE names. Icons with 1–3 hyphenated words exist far more reliably than long compounds.
- Prefer the "mdi" set (Material Design Icons). Also allowed: lucide, ri, mingcute, healthicons, medical-icon.
- When uncertain, choose a safe generic icon (mdi:help-circle) rather than inventing a specific name.
- Return ONLY a valid JSON object: { "nodeId": "set:icon-name", ... } — no markdown, no explanation.

Proven mdi examples for health and daily-life topics (use as reference):
walking / mobility      → mdi:walk
sleep / rest            → mdi:sleep
pain / discomfort       → mdi:emoticon-sad-outline
vision / eyes           → mdi:eye
hearing                 → mdi:ear-hearing
hand / grip             → mdi:hand
memory / cognition      → mdi:brain
fatigue / energy        → mdi:battery-low
social / participation  → mdi:account-group
work / employment       → mdi:briefcase
communication / speech  → mdi:chat
self-care / hygiene     → mdi:shower-head
mood / emotions         → mdi:emoticon-outline
cardiovascular          → mdi:heart-pulse
nutrition / eating      → mdi:food-apple
sport / exercise        → mdi:run
wheelchair / aids       → mdi:wheelchair-accessibility
mental health           → mdi:head-heart
PROMPT;

    $userMsg = "Suggest icons for these nodes:\n[\n" . implode(",\n", $lines) . "\n]";

    $payload = json_encode([
        'model'       => $model,
        'temperature' => 0.1,
        'messages'    => [
            ['role' => 'system', 'content' => $systemPrompt],
            ['role' => 'user',   'content' => $userMsg],
        ],
    ], JSON_UNESCAPED_UNICODE);

    $response = @file_get_contents(
        "$baseUrl/chat/completions",
        false,
        stream_context_create(['http' => [
            'method'        => 'POST',
            'header'        => "Content-Type: application/json\r\nAuthorization: Bearer $apiKey",
            'content'       => $payload,
            'timeout'       => 30,
            'ignore_errors' => true,
        ]])
    );

    if ($response === false) return [];

    $data = json_decode($response, true);
    $raw  = $data['choices'][0]['message']['content'] ?? '{}';

    $cleaned = preg_replace('/```(?:json)?|```/', '', $raw);
    $start   = strpos($cleaned, '{');
    $end     = strrpos($cleaned, '}');
    if ($start === false || $end === false) return [];

    $parsed = json_decode(substr($cleaned, $start, $end - $start + 1), true);
    return is_array($parsed) ? $parsed : [];
}

/**
 * Validates suggested icons against the Iconify API.
 * Removes any icon names that don't exist in their set.
 * Falls back to including all icons if the API is unreachable.
 */
function validateIcons(array $suggested): array
{
    $byPrefix = [];
    foreach ($suggested as $nodeId => $iconRef) {
        $parts = explode(':', $iconRef, 2);
        if (count($parts) !== 2 || !$parts[0] || !$parts[1]) continue;
        [$prefix, $name] = $parts;
        $byPrefix[$prefix][] = ['nodeId' => $nodeId, 'name' => $name];
    }

    $valid = [];
    foreach ($byPrefix as $prefix => $icons) {
        $names    = implode(',', array_column($icons, 'name'));
        $url      = "https://api.iconify.design/{$prefix}.json?icons=" . rawurlencode($names);
        $response = @file_get_contents($url, false, stream_context_create([
            'http' => ['timeout' => 5, 'ignore_errors' => true],
        ]));
        if ($response === false) {
            // API unreachable — include all rather than silently dropping valid icons
            foreach ($icons as $icon) $valid[$icon['nodeId']] = "{$prefix}:{$icon['name']}";
            continue;
        }
        $data     = json_decode($response, true);
        $notFound = array_flip($data['not_found'] ?? []);
        foreach ($icons as $icon) {
            if (!isset($notFound[$icon['name']])) {
                $valid[$icon['nodeId']] = "{$prefix}:{$icon['name']}";
            }
        }
    }
    return $valid;
}

function loadEnv(string $path): void
{
    if (!file_exists($path)) return;
    foreach (file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        if (str_starts_with(trim($line), '#')) continue;
        [$k, $v] = array_map('trim', explode('=', $line, 2)) + ['', ''];
        $_ENV[$k] = $v = trim($v, '"\'');
        putenv("$k=$v");
    }
}

function jsonError(int $code, string $msg): never
{
    http_response_code($code);
    echo json_encode(['error' => $msg]);
    exit;
}
