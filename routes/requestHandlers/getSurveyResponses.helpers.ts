import { eq } from "drizzle-orm";
import { ycDb } from "../../clients/dbClient";
import { surveyResponseTable } from "../../schemas/surveyResponse-schema";
import { surveyQuestionTable } from "../../schemas/surveyQuestion-schema";
import { ibadanBranchTable } from "../../schemas/ibadanBranch-schema";
import { logDbError } from "../../util/helpers";
import { SurveyResponseItem } from "./getSurveyResponses.types";


export const getSurveyResponses = async (): Promise<SurveyResponseItem[] | null> => {
    try {
        const rows = await ycDb
            .select({
                responseId: surveyResponseTable.responseId,
                submissionId: surveyResponseTable.submissionId,
                ibadanBranchId: surveyResponseTable.ibadanBranchId,
                branchName: ibadanBranchTable.ibadanBranchName,
                questionText: surveyQuestionTable.questionText,
                answer: surveyResponseTable.answer,
                createdAt: surveyResponseTable.createdAt,
            })
            .from(surveyResponseTable)
            .innerJoin(
                surveyQuestionTable,
                eq(surveyResponseTable.questionId, surveyQuestionTable.questionId)
            )
            .innerJoin(
                ibadanBranchTable,
                eq(surveyResponseTable.ibadanBranchId, ibadanBranchTable.ibadanBranchId)
            );

        return rows.map(r => ({
            responseId: r.responseId,
            submissionId: r.submissionId,
            ibadanBranchId: r.ibadanBranchId,
            branchName: r.branchName,
            questionText: r.questionText,
            answer: r.answer,
            createdAt: r.createdAt.toISOString(),
        }));
    } catch (e) {
        logDbError(
            `couldn't fetch survey responses`,
            e
        );
    }

    return null;
}