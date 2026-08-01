<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/RecurrenceHelper.php';

class TaskController
{
    public function __construct(private PDO $db) {}

    public function index(int $userId): void
    {
        $view    = $_GET['view'] ?? 'today';
        $listId  = isset($_GET['list_id']) ? (int) $_GET['list_id'] : null;
        $search  = trim($_GET['q'] ?? '');
        $today   = date('Y-m-d');
        $weekEnd = date('Y-m-d', strtotime('+7 days'));

        $where  = 'WHERE t.user_id = ?';
        $params = [$userId];

        switch ($view) {
            case 'inbox':
                $where .= ' AND t.list_id IS NULL AND t.is_done = 0';
                break;
            case 'today':
                $where .= ' AND t.is_done = 0 AND (t.due_date = ? OR t.pinned_to_today = 1)';
                $params[] = $today;
                break;
            case 'overdue':
                $where .= ' AND t.is_done = 0 AND t.due_date < ?';
                $params[] = $today;
                break;
            case 'upcoming':
                $where .= ' AND t.is_done = 0 AND t.due_date > ? AND t.due_date <= ?';
                $params[] = $today;
                $params[] = $weekEnd;
                break;
            case 'done':
                $where .= ' AND t.is_done = 1';
                break;
            case 'list':
                if (!$listId) Response::error('list_id requerido', 422);
                $where .= ' AND t.list_id = ? AND t.is_done = 0';
                $params[] = $listId;
                break;
            case 'search':
                $where .= ' AND t.is_done = 0';
                if ($search === '') Response::error('q requerido', 422);
                break;
            default:
                $where .= ' AND t.is_done = 0';
        }

        if ($search !== '') {
            $where .= ' AND (t.title LIKE ? OR t.notes LIKE ?)';
            $params[] = "%$search%";
            $params[] = "%$search%";
        }

        $stmt = $this->db->prepare("
            SELECT t.*, l.name AS list_name, l.color AS list_color, l.icon AS list_icon,
                rr.frequency AS recurrence_frequency
            FROM tasks t
            LEFT JOIN lists l ON t.list_id = l.id
            LEFT JOIN recurrence_rules rr ON t.recurrence_id = rr.id
            $where
            ORDER BY
                CASE t.priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END,
                t.due_date IS NULL, t.due_date ASC,
                t.sort_order ASC, t.created_at DESC
            LIMIT 200
        ");
        $stmt->execute($params);
        Response::success(array_map(fn($r) => $this->formatTask($r), $stmt->fetchAll()));
    }

    public function summary(int $userId): void
    {
        $today = date('Y-m-d');
        $weekEnd = date('Y-m-d', strtotime('+7 days'));

        $counts = fn(string $sql, array $p) => (int) $this->db->prepare($sql)->execute($p)
            ?: 0;

        $stmt = $this->db->prepare('SELECT COUNT(*) FROM tasks WHERE user_id = ? AND is_done = 0 AND list_id IS NULL');
        $stmt->execute([$userId]);
        $inbox = (int) $stmt->fetchColumn();

        $stmt = $this->db->prepare('
            SELECT COUNT(*) FROM tasks WHERE user_id = ? AND is_done = 0
            AND (due_date = ? OR pinned_to_today = 1)
        ');
        $stmt->execute([$userId, $today]);
        $todayCount = (int) $stmt->fetchColumn();

        $stmt = $this->db->prepare('
            SELECT COUNT(*) FROM tasks WHERE user_id = ? AND is_done = 0 AND due_date < ?
        ');
        $stmt->execute([$userId, $today]);
        $overdue = (int) $stmt->fetchColumn();

        $stmt = $this->db->prepare('
            SELECT COUNT(*) FROM tasks WHERE user_id = ? AND is_done = 0
            AND due_date > ? AND due_date <= ?
        ');
        $stmt->execute([$userId, $today, $weekEnd]);
        $upcoming = (int) $stmt->fetchColumn();

        Response::success(compact('inbox', 'todayCount', 'overdue', 'upcoming'));
    }

    public function show(int $userId, int $id): void
    {
        $stmt = $this->db->prepare("
            SELECT t.*, l.name AS list_name, l.color AS list_color, l.icon AS list_icon,
                rr.frequency AS recurrence_frequency
            FROM tasks t
            LEFT JOIN lists l ON t.list_id = l.id
            LEFT JOIN recurrence_rules rr ON t.recurrence_id = rr.id
            WHERE t.id = ? AND t.user_id = ?
        ");
        $stmt->execute([$id, $userId]);
        $row = $stmt->fetch();
        if (!$row) Response::error('Tarea no encontrada', 404);

        $sub = $this->db->prepare(
            'SELECT * FROM subtasks WHERE task_id = ? ORDER BY sort_order ASC, id ASC'
        );
        $sub->execute([$id]);
        $subtasks = array_map(fn($s) => [
            'id'      => (int) $s['id'],
            'title'   => $s['title'],
            'is_done' => (bool) $s['is_done'],
        ], $sub->fetchAll());

        Response::success([...$this->formatTask($row), 'subtasks' => $subtasks]);
    }

    public function store(int $userId): void
    {
        $body = json_decode(file_get_contents('php://input'), true) ?? [];
        $title = trim($body['title'] ?? '');
        if (empty($title)) Response::error('Título requerido', 422);

        $recurrenceId = null;
        if (!empty($body['recurrence'])) {
            $recurrenceId = $this->createRecurrence($userId, $body);
        }

        $stmt = $this->db->prepare('
            INSERT INTO tasks
                (user_id, list_id, recurrence_id, title, notes, due_date, priority, pinned_to_today)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $userId,
            !empty($body['list_id']) ? (int) $body['list_id'] : null,
            $recurrenceId,
            $title,
            $body['notes'] ?? null,
            $body['due_date'] ?? null,
            in_array($body['priority'] ?? '', ['low', 'normal', 'high'], true)
                ? $body['priority'] : 'normal',
            (int) ($body['pinned_to_today'] ?? 0),
        ]);

        $id = (int) $this->db->lastInsertId();
        Response::success(['id' => $id], 201);
    }

    public function update(int $userId, int $id): void
    {
        $task = $this->assertOwned($userId, $id);
        $body = json_decode(file_get_contents('php://input'), true) ?? [];

        $stmt = $this->db->prepare('
            UPDATE tasks SET list_id = ?, title = ?, notes = ?, due_date = ?,
                priority = ?, pinned_to_today = ?
            WHERE id = ? AND user_id = ?
        ');
        $stmt->execute([
            array_key_exists('list_id', $body)
                ? ($body['list_id'] ? (int) $body['list_id'] : null)
                : $task['list_id'],
            trim($body['title'] ?? $task['title']),
            $body['notes'] ?? $task['notes'],
            array_key_exists('due_date', $body) ? $body['due_date'] : $task['due_date'],
            in_array($body['priority'] ?? $task['priority'], ['low', 'normal', 'high'], true)
                ? ($body['priority'] ?? $task['priority']) : 'normal',
            (int) ($body['pinned_to_today'] ?? $task['pinned_to_today']),
            $id,
            $userId,
        ]);

        Response::success(['id' => $id]);
    }

    public function complete(int $userId, int $id): void
    {
        $task = $this->assertOwned($userId, $id);

        $stmt = $this->db->prepare('
            UPDATE tasks SET is_done = 1, completed_at = NOW() WHERE id = ? AND user_id = ?
        ');
        $stmt->execute([$id, $userId]);

        if ($task['recurrence_id']) {
            $this->spawnNextRecurrence($userId, (int) $task['recurrence_id'], $task);
        }

        Response::success(['id' => $id, 'is_done' => true]);
    }

    public function reopen(int $userId, int $id): void
    {
        $this->assertOwned($userId, $id);
        $stmt = $this->db->prepare('
            UPDATE tasks SET is_done = 0, completed_at = NULL WHERE id = ? AND user_id = ?
        ');
        $stmt->execute([$id, $userId]);
        Response::success(['id' => $id, 'is_done' => false]);
    }

    public function reschedule(int $userId, int $id): void
    {
        $this->assertOwned($userId, $id);
        $body = json_decode(file_get_contents('php://input'), true) ?? [];
        $dueDate = $body['due_date'] ?? null;
        if (!$dueDate) Response::error('due_date requerido', 422);

        $stmt = $this->db->prepare('
            UPDATE tasks SET due_date = ?, pinned_to_today = 0 WHERE id = ? AND user_id = ?
        ');
        $stmt->execute([$dueDate, $id, $userId]);
        Response::success(['id' => $id, 'due_date' => $dueDate]);
    }

    public function destroy(int $userId, int $id): void
    {
        $this->assertOwned($userId, $id);
        $stmt = $this->db->prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $userId]);
        Response::success(null, 204);
    }

    private function createRecurrence(int $userId, array $body): int
    {
        $rec = $body['recurrence'];
        $frequency = $rec['frequency'] ?? 'daily';
        if (!in_array($frequency, ['daily', 'weekly', 'monthly', 'yearly'], true)) {
            Response::error('Frecuencia inválida', 422);
        }

        $dueDate = $body['due_date'] ?? date('Y-m-d');
        $stmt = $this->db->prepare('
            INSERT INTO recurrence_rules
                (user_id, list_id, title, notes, priority, frequency, interval_value,
                 days_of_week, day_of_month, month_of_year, next_due_date, end_date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $userId,
            !empty($body['list_id']) ? (int) $body['list_id'] : null,
            trim($body['title'] ?? ''),
            $body['notes'] ?? null,
            in_array($body['priority'] ?? '', ['low', 'normal', 'high'], true)
                ? $body['priority'] : 'normal',
            $frequency,
            max(1, (int) ($rec['interval_value'] ?? 1)),
            isset($rec['days_of_week']) ? json_encode($rec['days_of_week']) : null,
            $rec['day_of_month'] ?? null,
            $rec['month_of_year'] ?? null,
            $dueDate,
            $rec['end_date'] ?? null,
        ]);

        return (int) $this->db->lastInsertId();
    }

    private function spawnNextRecurrence(int $userId, int $recurrenceId, array $completedTask): void
    {
        $stmt = $this->db->prepare('SELECT * FROM recurrence_rules WHERE id = ? AND user_id = ? AND is_active = 1');
        $stmt->execute([$recurrenceId, $userId]);
        $rule = $stmt->fetch();
        if (!$rule) return;

        $fromDate = $completedTask['due_date'] ?? date('Y-m-d');
        $nextDue = RecurrenceHelper::nextDueDate($rule, $fromDate);
        if (!$nextDue) {
            $this->db->prepare('UPDATE recurrence_rules SET is_active = 0 WHERE id = ?')->execute([$recurrenceId]);
            return;
        }

        $this->db->prepare('UPDATE recurrence_rules SET next_due_date = ? WHERE id = ?')
            ->execute([$nextDue, $recurrenceId]);

        $stmt = $this->db->prepare('
            INSERT INTO tasks
                (user_id, list_id, recurrence_id, title, notes, due_date, priority)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $userId,
            $rule['list_id'],
            $recurrenceId,
            $rule['title'],
            $rule['notes'],
            $nextDue,
            $rule['priority'],
        ]);
    }

    private function assertOwned(int $userId, int $id): array
    {
        $stmt = $this->db->prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $userId]);
        $task = $stmt->fetch();
        if (!$task) Response::error('Tarea no encontrada', 404);
        return $task;
    }

    private function formatTask(array $r): array
    {
        return [
            'id'                   => (int) $r['id'],
            'list_id'              => $r['list_id'] ? (int) $r['list_id'] : null,
            'list_name'            => $r['list_name'],
            'list_color'           => $r['list_color'],
            'list_icon'            => $r['list_icon'],
            'recurrence_id'        => $r['recurrence_id'] ? (int) $r['recurrence_id'] : null,
            'recurrence_frequency' => $r['recurrence_frequency'],
            'title'                => $r['title'],
            'notes'                => $r['notes'],
            'due_date'             => $r['due_date'],
            'priority'             => $r['priority'],
            'pinned_to_today'      => (bool) $r['pinned_to_today'],
            'is_done'              => (bool) $r['is_done'],
            'completed_at'         => $r['completed_at'],
            'is_overdue'           => !$r['is_done'] && $r['due_date'] && $r['due_date'] < date('Y-m-d'),
        ];
    }
}
