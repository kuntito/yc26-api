import express from "express";
import { getRegDropdownsRh } from "./requestHandlers/getRegDropdownsRh";
import {  registerCamperRh } from "./requestHandlers/registerCamperRh";
import { getCamperProfileRh } from "./requestHandlers/getCamperProfile.rh";
import { getRegStatusRh } from "./requestHandlers/getRegStatus.rh";
import { getCoordRegDropdownsRh } from "./requestHandlers/getCoordRegDropdowns";
import { registerCoordinatorRh } from "./requestHandlers/registerCoordinator.rh";
import { addPhoneNumberRh } from "./requestHandlers/addPhoneNumber.rh";
import { getSurveyQuestionsRh } from "./requestHandlers/getSurveyQuestions.rh";
import { submitSurveyResponseRh } from "./requestHandlers/submitSurveyResponse.rh";
import { getSurveyResponsesRh } from "./requestHandlers/getSurveyResponses.rh";

const yc26Router = express.Router();

yc26Router.get(
    '/getRegDropdowns',
    getRegDropdownsRh,
)

yc26Router.get(
    '/getCoordRegDropdowns',
    getCoordRegDropdownsRh,
)

yc26Router.post(
    '/register',
    registerCamperRh,
);

yc26Router.patch(
    '/add-phone-number',
    addPhoneNumberRh,
);

yc26Router.post(
    '/register-coordinator',
    registerCoordinatorRh,
)

yc26Router.get(
    '/camper-profile/:camperMail',
    getCamperProfileRh
)

yc26Router.get(
    '/reg-status',
    getRegStatusRh
)

yc26Router.get(
    '/survey/questions',
    getSurveyQuestionsRh
)

yc26Router.post(
    '/survey/respond',
    submitSurveyResponseRh
)

yc26Router.get(
    '/survey/responses',
    getSurveyResponsesRh
)

export default yc26Router;