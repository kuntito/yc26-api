export type SurveyResponseItem = {
    responseId: number;
    ibadanBranchId: number;
    branchName: string;
    questionText: string;
    answer: string;
    createdAt: string;
}

export type GetSurveyResponsesResponse =
    | {
        success: true;
        responses: SurveyResponseItem[];
    }
    | {
        success: false;
        debug?: object;
    }