import { IbadanBranchEntity } from "../../schemas/ibadanBranch-schema";
import { SurveyQuestionEntity } from "../../schemas/surveyQuestion-schema";

export type GetSurveyQuestionsResponse =
    | {
        success: true;
        questions: SurveyQuestionEntity[];
        branches: IbadanBranchEntity[];
    }
    | {
        success: false;
        debug?: object;
    }