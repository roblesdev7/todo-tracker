<?php
declare(strict_types=1);

require_once __DIR__ . '/config/Database.php';
require_once __DIR__ . '/helpers/JWT.php';
require_once __DIR__ . '/helpers/Response.php';
require_once __DIR__ . '/helpers/RecurrenceHelper.php';
require_once __DIR__ . '/middleware/Auth.php';
require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/AdminController.php';
require_once __DIR__ . '/controllers/ListController.php';
require_once __DIR__ . '/controllers/TaskController.php';
require_once __DIR__ . '/controllers/SubtaskController.php';

$cfg = require __DIR__ . '/config/config.php';
JWT::init($cfg['jwt_secret'], $cfg['jwt_expiry']);

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $cfg['allowed_origins'], true)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$method   = $_SERVER['REQUEST_METHOD'];
$rawUri   = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$basePath = rtrim(dirname($_SERVER['SCRIPT_NAME']), '/');
$uri      = '/' . ltrim(substr($rawUri, strlen($basePath)), '/');
$uri      = preg_replace('#^/index\.php#', '', $uri) ?: '/';
$segments = array_values(array_filter(explode('/', $uri)));

if (empty($segments)) {
    Response::success(['status' => 'Todo Tracker API', 'version' => '1.0']);
}

$s0 = $segments[0] ?? '';
$s1 = $segments[1] ?? '';
$s2 = $segments[2] ?? '';

$id = null;
if (isset($segments[2]) && is_numeric($segments[2])) {
    $id = (int) $segments[2];
} elseif (is_numeric($s1)) {
    $id = (int) $s1;
}

if ($s0 === 'auth' && $method === 'GET' && $s1 === 'config') {
    $cfg = require __DIR__ . '/config/config.php';
    Response::success([
        'allow_public_registration' => (bool) ($cfg['allow_public_registration'] ?? false),
    ]);
}

if ($s0 === 'auth') {
    $ctrl = new AuthController(Database::getConnection());
    match ([$method, $s1]) {
        ['POST', 'register'] => $ctrl->register(),
        ['POST', 'login']    => $ctrl->login(),
        default              => Response::error('Ruta no encontrada', 404),
    };
    exit;
}

$payload = Auth::require();
$userId  = (int) $payload['sub'];
$db      = Database::getConnection();

match (true) {

    $s0 === 'auth' && $s1 === 'me' && $method === 'GET'
        => (new AuthController($db))->me($userId),

    $s0 === 'auth' && $s1 === 'profile' && $method === 'PUT'
        => (new AuthController($db))->updateProfile($userId),

    $s0 === 'admin' && $s1 === 'users' && $method === 'GET'
        => (new AdminController($db))->indexUsers($userId),

    $s0 === 'admin' && $s1 === 'users' && $method === 'POST'
        => (new AdminController($db))->storeUser($userId),

    $s0 === 'admin' && $s1 === 'users' && $id !== null && $method === 'PUT'
        => (new AdminController($db))->updateUser($userId, $id),

    $s0 === 'dashboard' && $method === 'GET'
        => (new TaskController($db))->summary($userId),

    $s0 === 'lists' && $method === 'GET'
        => (new ListController($db))->index($userId),

    $s0 === 'lists' && $method === 'POST'
        => (new ListController($db))->store($userId),

    $s0 === 'lists' && $id !== null && $method === 'PUT'
        => (new ListController($db))->update($userId, $id),

    $s0 === 'lists' && $id !== null && $method === 'DELETE'
        => (new ListController($db))->destroy($userId, $id),

    $s0 === 'tasks' && $method === 'GET' && $id === null
        => (new TaskController($db))->index($userId),

    $s0 === 'tasks' && $id !== null && $method === 'GET' && ($s2 === '' || !isset($segments[2]))
        => (new TaskController($db))->show($userId, $id),

    $s0 === 'tasks' && $method === 'POST' && $id === null
        => (new TaskController($db))->store($userId),

    $s0 === 'tasks' && $id !== null && $s2 === 'complete' && $method === 'POST'
        => (new TaskController($db))->complete($userId, $id),

    $s0 === 'tasks' && $id !== null && $s2 === 'reopen' && $method === 'POST'
        => (new TaskController($db))->reopen($userId, $id),

    $s0 === 'tasks' && $id !== null && $s2 === 'reschedule' && $method === 'POST'
        => (new TaskController($db))->reschedule($userId, $id),

    $s0 === 'tasks' && $id !== null && $method === 'PUT'
        => (new TaskController($db))->update($userId, $id),

    $s0 === 'tasks' && $id !== null && $method === 'DELETE'
        => (new TaskController($db))->destroy($userId, $id),

    $s0 === 'tasks' && $id !== null && $s2 === 'subtasks' && $method === 'GET'
        => (new SubtaskController($db))->index($userId, $id),

    $s0 === 'tasks' && $id !== null && $s2 === 'subtasks' && $method === 'POST'
        => (new SubtaskController($db))->store($userId, $id),

    $s0 === 'subtasks' && $id !== null && $method === 'PUT'
        => (new SubtaskController($db))->update($userId, $id),

    $s0 === 'subtasks' && $id !== null && $s2 === 'toggle' && $method === 'POST'
        => (new SubtaskController($db))->toggle($userId, $id),

    $s0 === 'subtasks' && $id !== null && $method === 'DELETE'
        => (new SubtaskController($db))->destroy($userId, $id),

    default => Response::error('Ruta no encontrada', 404),
};
