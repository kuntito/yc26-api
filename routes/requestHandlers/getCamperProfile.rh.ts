import { Request, Response } from "express";
import { getProfile } from "./getCamperProfile.helpers";

export type CamperProfile = {
    camperId: number;
    firstName: string;
    lastName: string;
    genderName: string;
    branchName: string;
    fellowshipName: string;
    unitName: string;
    unitDutiesMdText: string | null;
    unitGroupChatLink: string | null;
    isRegPhoneNumber: boolean;
    familyName: string | null;
    familyInfoMdText: string | null;
    roomName: string | null;
}

export type CoordinatorDetails = {
    coordinatorId: number;
    firstName: string;
    lastName: string;
    familyName: string | null;
    familyInfoMdText: string | null;
}

type CamperProfileResponse = 
    | {
        success: true;
        type: "camper";
        profile: CamperProfile;
    }
    | {
        success: true;
        type: "coordinator";
        details: CoordinatorDetails;
    }
    | {
        success: false;
        clientMessage?: string;
        debug?: object;
    }

const getCamperProfileRh = async (
    req: Request,
    res: Response<CamperProfileResponse>
) => {
    const { camperMail } = req.params;
    if (camperMail == undefined) {
        return res
            .status(400)
            .json({
                success: false,
                clientMessage: "email is required",
            });
    }

    const camperProfileRes = await getProfile(camperMail as string);

    switch(camperProfileRes.kind) {
        case 'duplicate':
            return res
                .status(409)
                .json({
                    success: false,
                    clientMessage: "double registration flagged, use last email.",
                });
        case 'no record':
            return res
                .status(404)
                .json({
                    success: false,
                    clientMessage: `that's not your registration email`,
                });
        case 'db error':
            return res
                .status(404)
                .json({
                    success: false,
                    clientMessage: `sumn' wrong.`
                })
        case 'has record':
            if (camperProfileRes.type === 'camper') {
                return res
                    .status(200)
                    .json({
                        success: true,
                        type: 'camper',
                        profile: camperProfileRes.profile
                    });
            } else {
                return res
                    .status(200)
                    .json({
                        success: true,
                        type: 'coordinator',
                        details: camperProfileRes.details,
                    });
            }
    }
}

export { getCamperProfileRh };