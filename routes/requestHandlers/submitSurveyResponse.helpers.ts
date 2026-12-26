import { ycDb } from "../../clients/dbClient";
import { surveyResponseTable } from "../../schemas/surveyResponse-schema";
import { isValidId, logDbError, removeExtraSpaces } from "../../util/helpers";
import { ValidationResult } from "../../util/types";
import { SubmitSurveyResponseRequest } from "./submitSurveyResponse.types";
import crypto from "crypto";


export const validateSurveyResponse = (
    body: any,
): ValidationResult<SubmitSurveyResponseRequest> => {
    if (!isValidId(body?.ibadanBranchId)) {
        return {
            isValid: false,
            reason: "branch id must be a whole number above zero",
        };
    }

    if (!Array.isArray(body?.answers)) {
        return {
            isValid: false,
            reason: "answers must be a list",
        };
    }

    const validatedAnswers: { questionId: number; answer: string }[] = [];

    for (let i = 0; i < body.answers.length; i++) {
        const entry = body.answers[i];
        const label = `answer ${i + 1}`;

        if (entry == null || typeof entry !== "object") {
            return {
                isValid: false,
                reason: `${label}: must be an object`,
            };
        }

        if (!isValidId(entry.questionId)) {
            return {
                isValid: false,
                reason: `${label}: question id must be a whole number above zero`,
            };
        }

        if (typeof entry.answer !== "string" || entry.answer.trim() === "") {
            return {
                isValid: false,
                reason: `${label}: answer must be a non-empty string`,
            };
        }

        validatedAnswers.push({
            questionId: entry.questionId,
            answer: removeExtraSpaces(entry.answer),
        });
    }

    return {
        isValid: true,
        data: {
            ibadanBranchId: body.ibadanBranchId,
            answers: validatedAnswers,
        },
    };
}


export const insertSurveyResponses = async (
    details: SubmitSurveyResponseRequest,
): Promise<boolean> => {
    try {
        const submissionId = crypto.randomUUID();

        await ycDb
            .insert(surveyResponseTable)
            .values(
                details.answers.map(a => ({
                    submissionId: submissionId,
                    ibadanBranchId: details.ibadanBranchId,
                    questionId: a.questionId,
                    answer: a.answer,
                }))
            );

        return true;
    } catch (e) {
        logDbError(
            `couldn't insert survey responses`,
            e
        );
    }

    return false;
}