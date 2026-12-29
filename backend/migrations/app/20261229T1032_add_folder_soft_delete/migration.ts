#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/f02fdc68da2a245e762c305d14e64ebd46ac8467587d99c4dd3b18b11662b785/contract';
import endContract from '../../snapshots/f02fdc68da2a245e762c305d14e64ebd46ac8467587d99c4dd3b18b11662b785/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/f200c4e155620067104806d7d04736ee0d06c25d4d1de3b0603a09c630464309/contract';
import startContract from '../../snapshots/f200c4e155620067104806d7d04736ee0d06c25d4d1de3b0603a09c630464309/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'files',
        columns: [
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('deleted', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('mime_type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('parent_folder_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('s3_key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('size', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'folders',
        column: col('deleted', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'files',
        constraint: 'files_s3_key_key',
        columns: ['s3_key'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'files',
        index: 'files_parent_folder_id_idx_fd954482',
        columns: ['parent_folder_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'files',
        index: 'files_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'files',
        foreignKey: {
          name: 'files_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'files',
        foreignKey: {
          name: 'files_parent_folder_id_fkey',
          columns: ['parent_folder_id'],
          references: { schema: 'public', table: 'folders', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
