<?php
declare(strict_types=1);

class ListController
{
    public function __construct(private PDO $db) {}

    public function index(int $userId): void
    {
        $stmt = $this->db->prepare('
            SELECT l.*,
                (SELECT COUNT(*) FROM tasks t
                 WHERE t.list_id = l.id AND t.user_id = ? AND t.is_done = 0) AS open_count
            FROM lists l
            WHERE l.user_id = ? AND l.is_archived = 0
            ORDER BY l.sort_order ASC, l.name ASC
        ');
        $stmt->execute([$userId, $userId]);
        Response::success($stmt->fetchAll());
    }

    public function store(int $userId): void
    {
        $body = json_decode(file_get_contents('php://input'), true) ?? [];
        $name = trim($body['name'] ?? '');
        if (empty($name)) Response::error('Nombre requerido', 422);

        $stmt = $this->db->prepare('SELECT id FROM lists WHERE user_id = ? AND name = ?');
        $stmt->execute([$userId, $name]);
        if ($stmt->fetch()) Response::error('Ya existe una lista con ese nombre', 409);

        $stmt = $this->db->prepare('
            INSERT INTO lists (user_id, name, color, icon, sort_order)
            VALUES (?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $userId,
            $name,
            $body['color'] ?? '#6366f1',
            $body['icon'] ?? '📋',
            (int) ($body['sort_order'] ?? 0),
        ]);

        Response::success(['id' => (int) $this->db->lastInsertId()], 201);
    }

    public function update(int $userId, int $id): void
    {
        $this->assertOwned($userId, $id);
        $body = json_decode(file_get_contents('php://input'), true) ?? [];

        $stmt = $this->db->prepare('
            UPDATE lists SET name = ?, color = ?, icon = ?, sort_order = ?, is_archived = ?
            WHERE id = ? AND user_id = ?
        ');
        $stmt->execute([
            trim($body['name'] ?? ''),
            $body['color'] ?? '#6366f1',
            $body['icon'] ?? '📋',
            (int) ($body['sort_order'] ?? 0),
            (int) ($body['is_archived'] ?? 0),
            $id,
            $userId,
        ]);

        Response::success(['id' => $id]);
    }

    public function destroy(int $userId, int $id): void
    {
        $this->assertOwned($userId, $id);
        $this->db->prepare('UPDATE tasks SET list_id = NULL WHERE list_id = ? AND user_id = ?')
            ->execute([$id, $userId]);
        $this->db->prepare('DELETE FROM lists WHERE id = ? AND user_id = ?')->execute([$id, $userId]);
        Response::success(null, 204);
    }

    private function assertOwned(int $userId, int $id): void
    {
        $stmt = $this->db->prepare('SELECT id FROM lists WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $userId]);
        if (!$stmt->fetch()) Response::error('Lista no encontrada', 404);
    }
}
