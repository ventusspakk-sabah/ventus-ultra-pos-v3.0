import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';

import { countOpenOrdersByStatus } from './shiftLogic';

describe('countOpenOrdersByStatus', () => {
  it('應計算 status=pending_room / in_progress 的未作廢訂單數', () => {
    const db = new Database(':memory:');
    db.exec(`
      CREATE TABLE orders (
        id TEXT PRIMARY KEY,
        status TEXT,
        is_void INTEGER DEFAULT 0,
        is_hold INTEGER DEFAULT 0
      );
    `);
    db.prepare('INSERT INTO orders (id, status, is_void, is_hold) VALUES (?,?,?,?)').run('o1', 'pending_room', 0, 0);
    db.prepare('INSERT INTO orders (id, status, is_void, is_hold) VALUES (?,?,?,?)').run('o2', 'in_progress', 0, 0);
    db.prepare('INSERT INTO orders (id, status, is_void, is_hold) VALUES (?,?,?,?)').run('o3', 'paid', 0, 0);
    db.prepare('INSERT INTO orders (id, status, is_void, is_hold) VALUES (?,?,?,?)').run('o4', 'pending_room', 1, 0);

    expect(countOpenOrdersByStatus(db)).toBe(2);
  });
});

