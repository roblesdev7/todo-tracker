#!/usr/bin/env bash
# Local DB setup: mysql -u root -p todo_tracker < database/schema.sql
set -euo pipefail
DB="${1:-todo_tracker}"
mysql -u root -p "$DB" < "$(dirname "$0")/database/schema.sql"
echo "✓ Schema loaded into $DB"
