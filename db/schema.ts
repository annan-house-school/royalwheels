import { sqliteTable, text } from 'drizzle-orm/sqlite-core';
export const records = sqliteTable('records', { id: text('id').primaryKey(), userId:text('user_id').notNull(), kind:text('kind').notNull(), payload:text('payload').notNull(), createdAt:text('created_at').notNull() });
export const inventory = sqliteTable('inventory', { id:text('id').primaryKey(), payload:text('payload').notNull() });
