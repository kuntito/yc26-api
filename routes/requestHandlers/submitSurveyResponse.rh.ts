import { Request, Response } from "express";
import { SubmitSurveyResponseResponse } from "./submitSurveyResponse.types";
import { insertSurveyResponses, validateSurveyResponse } from "./submitSurveyResponse.helpers";


const submitSurveyResponseRh = async (
    req: Request,
    res: Response<SubmitSurveyResponseResponse>
) => {
    const validationRes = validateSurveyResponse(req.body);

    if (!validationRes.isValid) {
        return res
            .status(400)
            .json({
                success: false,
                clientMessage: validationRes.reason,
                debug: {
                    errorMessage: "survey response validation failed."
                }
            });
    }

    const isInserted = await insertSurveyResponses(validationRes.data);

    if (isInserted) {
        return res
            .status(200)
            .json({
                success: true,
            });
    } else {
        return res
        .status(500)
        .json({
            success: false,
            clientMessage: "submission failed",
            debug: {
                errorMessage: "couldn't insert survey responses"
            }
        });
    }
}

export { submitSurveyResponseRh };