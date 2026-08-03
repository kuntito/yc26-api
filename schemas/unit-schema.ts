import { pgTable, serial, text } from "drizzle-orm/pg-core";

export const unitTableName = 'unit';
export const unitTable = pgTable(unitTableName, {
    unitId: serial("id")
        .primaryKey(),
    unitName: text("name")
        .notNull(),
    unitDuties: text("duties"),
    groupChatLink: text("group_chat_link")
});

export type UnitEntity = typeof unitTable.$inferSelect;
export type UnitInsertEntity = typeof unitTable.$inferInsert;