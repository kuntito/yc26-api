import { pgTable, serial, text } from "drizzle-orm/pg-core";

export const maleDormTN = "male_dorm";
export const maleDormTable = pgTable(maleDormTN, {
    maleDormId: serial("id")
        .primaryKey(),
    maleDormName: text("name")
        .unique()
        .notNull(),
});

export type MaleDormEntity = typeof maleDormTable.$inferSelect;
export type MaleDormInsertEntity = typeof maleDormTable.$inferInsert;