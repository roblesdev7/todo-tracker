#!/usr/bin/env bash
# Promote first user to admin — run once after schema
UPDATE users SET role = 'admin' WHERE email = 'roblesdev07@gmail.com';
