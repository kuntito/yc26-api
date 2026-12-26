import { ycDb } from "../../clients/dbClient";
import { IbadanBranchEntity, ibadanBranchTable } from "../../schemas/ibadanBranch-schema";
import { SurveyQuestionEntity, surveyQuestionTable } from "../../schemas/surveyQuestion-schema";
import { logDbError } from "../../util/helpers";



export type SurveyFormData = {
    questions: SurveyQuestionEntity[];
    branches: IbadanBranchEntity[];
}

let cachedSurveyFormData: SurveyFormData | null = null;

export const getSurveyFormData = async (): Promise<SurveyFormData | null> => {
    if (cachedSurveyFormData != null) return cachedSurveyFormData;

    try {
        const [questions, branches] = await Promise.all([
            ycDb
                .select()
                .from(surveyQuestionTable),
            ycDb
                .select()
                .from(ibadanBranchTable),
        ]);

        cachedSurveyFormData = {
            questions: questions,
            branches: branches,
        };

        return cachedSurveyFormData;
    } catch (e) {
        logDbError(
            `couldn't fetch survey form data`,
            e
        );
    }

    return null;
}