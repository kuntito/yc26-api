import { Request, Response } from "express";
import { GetSurveyResponsesResponse } from "./getSurveyResponses.types";
import { getSurveyResponses } from "./getSurveyResponses.helpers";


export const getSurveyResponsesRh = async (
    req: Request,
    res: Response<GetSurveyResponsesResponse>
) => {
    const responses = await getSurveyResponses();

    if (responses == null) {
        return res
            .status(500)
            .json({
                success: false,
                debug: {
                    errorMessage: "couldn't fetch survey responses"
                }
            });
    }

    return res
        .status(200)
        .json({
            success: true,
            responses: responses,
        });
}