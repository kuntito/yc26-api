import { pgTable, serial, text } from "drizzle-orm/pg-core";

export const surveyQuestionTableName = 'survey_question';
export const surveyQuestionTable = pgTable(surveyQuestionTableName, {
    questionId: serial("id")
        .primaryKey(),
    questionText: text("question_text")
        .notNull(),
});

export type SurveyQuestionEntity = typeof surveyQuestionTable.$inferSelect;
export type SurveyQuestionInsertEntity = typeof surveyQuestionTable.$inferInsert;