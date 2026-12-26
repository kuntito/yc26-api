import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { surveyQuestionTable } from "./surveyQuestion-schema";

export const surveyResponseTableName = 'survey_response';
export const surveyResponseTable = pgTable(surveyResponseTableName, {
    responseId: serial("id")
        .primaryKey(),
    questionId: integer("question_id")
        .notNull()
        .references(() => surveyQuestionTable.questionId),
    answer: text("answer")
        .notNull(),
    createdAt: timestamp("created_at")
        .defaultNow()
        .notNull(),
});

export type SurveyResponseEntity = typeof surveyResponseTable.$inferSelect;
export type SurveyResponseInsertEntity = typeof surveyResponseTable.$inferInsert;