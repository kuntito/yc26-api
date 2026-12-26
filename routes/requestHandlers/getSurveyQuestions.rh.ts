import { Request, Response } from "express";
import { GetSurveyQuestionsResponse } from "./getSurveyQuestions.types";
import { getSurveyFormData } from "./getSurveyQuestions.helpers";

export const getSurveyQuestionsRh = async (
    req: Request,
    res: Response<GetSurveyQuestionsResponse>
) => {
    const formData = await getSurveyFormData();

    if (formData == null) {
        return res
            .status(500)
            .json({
                success: false,
                debug: {
                    errorMessage: "couldn't fetch survey data"
                }
            });
    }

    return res
        .status(200)
        .json({
            success: true,
            questions: formData.questions,
            branches: formData.branches,
        });
}