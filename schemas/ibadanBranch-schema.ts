import { pgTable, serial, text } from "drizzle-orm/pg-core";

export const ibadanBranchTableName = 'ibadan_branch';
export const ibadanBranchTable = pgTable(ibadanBranchTableName, {
    ibadanBranchId: serial("id")
        .primaryKey(),
    ibadanBranchName: text("name")
        .notNull()
        .unique(),
});

export type IbadanBranchEntity = typeof ibadanBranchTable.$inferSelect;
export type IbadanBranchInsertEntity = typeof ibadanBranchTable.$inferInsert;