export type SubmitSurveyResponseRequest = {
    ibadanBranchId: number;
    answers: { 
        questionId: number;
        answer: string
    }[];
}


export type SubmitSurveyResponseResponse =
    | {
        success: true;
    }
    | {
        success: false;
        clientMessage?: string;
        debug?: object;
    }