<?php
declare(strict_types=1);

class Auth
{
    public static function require(): array
    {
        $headers = function_exists('getallheaders') ? getallheaders() : [];
        $auth = '';
        foreach ($headers as $name => $value) {
            if (strtolower($name) === 'authorization') {
                $auth = $value;
                break;
            }
        }

        if (!str_starts_with($auth, 'Bearer ')) {
            Response::error('No autorizado', 401);
        }

        $payload = JWT::verify(substr($auth, 7));
        if ($payload === false) {
            Response::error('Token inválido o expirado', 401);
        }

        return $payload;
    }
}
