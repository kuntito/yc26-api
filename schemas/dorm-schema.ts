import { pgTable, integer, serial, text, unique } from "drizzle-orm/pg-core";
import { genderTable } from "./gender-schema";

export const dormTN = "dorm";
export const dormTable = pgTable(dormTN, {
    dormId: serial("id").primaryKey(),
    dormName: text("name")
        .notNull(),
    genderId: integer("gender_id")
        .notNull()
        .references(
            () => genderTable.genderId
        ),
    capacity: integer("capacity")
        .notNull(),
}, (table) => ({
    uniqueDormPerGender: unique()
        .on(
            table.dormName,
            table.genderId
        ),
}));

export type DormEntity = typeof dormTable.$inferSelect;
export type DormInsertEntity = typeof dormTable.$inferInsert;