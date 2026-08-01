<?php
declare(strict_types=1);

class SubtaskController
{
    public function __construct(private PDO $db) {}

    public function index(int $userId, int $taskId): void
    {
        $this->assertTaskOwned($userId, $taskId);
        $stmt = $this->db->prepare(
            'SELECT * FROM subtasks WHERE task_id = ? ORDER BY sort_order ASC, id ASC'
        );
        $stmt->execute([$taskId]);
        Response::success(array_map(fn($r) => $this->format($r), $stmt->fetchAll()));
    }

    public function store(int $userId, int $taskId): void
    {
        $this->assertTaskOwned($userId, $taskId);
        $body  = json_decode(file_get_contents('php://input'), true) ?? [];
        $title = trim($body['title'] ?? '');
        if (empty($title)) Response::error('Título requerido', 422);

        $stmt = $this->db->prepare(
            'INSERT INTO subtasks (task_id, title, sort_order) VALUES (?, ?, ?)'
        );
        $stmt->execute([$taskId, $title, (int) ($body['sort_order'] ?? 0)]);
        Response::success(['id' => (int) $this->db->lastInsertId()], 201);
    }

    public function update(int $userId, int $id): void
    {
        $sub = $this->assertSubtaskOwned($userId, $id);
        $body = json_decode(file_get_contents('php://input'), true) ?? [];

        $stmt = $this->db->prepare('UPDATE subtasks SET title = ?, is_done = ? WHERE id = ?');
        $stmt->execute([
            trim($body['title'] ?? $sub['title']),
            (int) ($body['is_done'] ?? $sub['is_done']),
            $id,
        ]);
        Response::success(['id' => $id]);
    }

    public function toggle(int $userId, int $id): void
    {
        $sub = $this->assertSubtaskOwned($userId, $id);
        $new = $sub['is_done'] ? 0 : 1;
        $this->db->prepare('UPDATE subtasks SET is_done = ? WHERE id = ?')->execute([$new, $id]);
        Response::success(['id' => $id, 'is_done' => (bool) $new]);
    }

    public function destroy(int $userId, int $id): void
    {
        $this->assertSubtaskOwned($userId, $id);
        $this->db->prepare('DELETE FROM subtasks WHERE id = ?')->execute([$id]);
        Response::success(null, 204);
    }

    private function assertTaskOwned(int $userId, int $taskId): void
    {
        $stmt = $this->db->prepare('SELECT id FROM tasks WHERE id = ? AND user_id = ?');
        $stmt->execute([$taskId, $userId]);
        if (!$stmt->fetch()) Response::error('Tarea no encontrada', 404);
    }

    private function assertSubtaskOwned(int $userId, int $id): array
    {
        $stmt = $this->db->prepare('
            SELECT s.* FROM subtasks s
            JOIN tasks t ON s.task_id = t.id
            WHERE s.id = ? AND t.user_id = ?
        ');
        $stmt->execute([$id, $userId]);
        $row = $stmt->fetch();
        if (!$row) Response::error('Subtarea no encontrada', 404);
        return $row;
    }

    private function format(array $r): array
    {
        return [
            'id'         => (int) $r['id'],
            'task_id'    => (int) $r['task_id'],
            'title'      => $r['title'],
            'is_done'    => (bool) $r['is_done'],
            'sort_order' => (int) $r['sort_order'],
        ];
    }
}
