import { and, count, eq, ilike, sql } from "drizzle-orm";
import { ycDb } from "../../clients/dbClient";
import { branchTable } from "../../schemas/branch-schema";
import { fellowshipTable } from "../../schemas/fellowship-schema";
import { genderTable } from "../../schemas/gender-schema";
import { registrantsTable } from "../../schemas/registrants-schema";
import { unitTable } from "../../schemas/unit-schema";
import { CamperProfile, CoordinatorDetails } from "./getCamperProfile.rh";
import { logDbError } from "../../util/helpers";
import { familyTable } from "../../schemas/family-schema";
import { coordinatorsTable } from "../../schemas/coordinators-schema";
import { dormTable } from "../../schemas/dorm-schema";


export type GetCamperProfileResult =
    | { 
        kind: 'has record', 
        type: 'camper',
        profile: CamperProfile 
    }
    | { 
        kind: 'has record', 
        type: 'coordinator',
        details: CoordinatorDetails 
    }
    | { kind: 'no record' }
    | { kind: 'duplicate' }
    | { kind: 'db error' }

export const getProfile = async (
    email: string,
): Promise<GetCamperProfileResult> => {
    
    const coordProfile = await getCoordinatorProfile(email);

    if (coordProfile != null) {
        return {
            kind: 'has record',
            type: 'coordinator',
            details: coordProfile,
        };
    }

    const camperProfile = await getCamperProfile(email);
    if (camperProfile.kind === 'has record') {
        return camperProfile;
    }    

    const isDuplicate = await checkEmailExistsButUnavailable(email);
    if (isDuplicate) {
        return { kind: 'duplicate' };
    }
    return { kind: 'no record' };
}


export const checkEmailExistsButUnavailable = async (
    email: string,
): Promise<boolean> => {
    try {
        const rows = await ycDb
            .select({
                email: registrantsTable.email,
            })
            .from(registrantsTable)
            .where(
                and(
                    ilike(registrantsTable.email, email),
                    eq(registrantsTable.isAvailable, false),
                )
            )
            .limit(1);

        console.log('checked is duplicate');
            
        return rows.length > 0;
    } catch (e) {
        logDbError(
            `couldn't check if email is unavailable, ${email}`,
            e,
        );
    }
    return false;
};


const getCoordinatorProfile = async (
    email: string,
): Promise<CoordinatorDetails | null> => {
    try {
        const rows = await ycDb
            .select({
                coordinatorId: coordinatorsTable.coordinatorId,
                firstName: coordinatorsTable.firstName,
                lastName: coordinatorsTable.lastName,
                familyName: familyTable.familyName,
                familyInfoMdText: familyTable.familyInfo,
            })
            .from(coordinatorsTable)
            .leftJoin(
                familyTable,
                eq(
                    coordinatorsTable.familyId,
                    familyTable.familyId,
                )
            )
            .where(
                ilike(
                    coordinatorsTable.email,
                    email,
                )
            )
            .limit(1);

        if (rows.length === 0) return null;

        return rows[0];
    } catch (e) {
        logDbError(
            `couldn't fetch coordinator profile, email=${email}`,
            e,
        );
    }
    return null;
}


const getCamperProfile = async (
    camperMail: string,
): Promise<GetCamperProfileResult> => {
    try {
        const rows = await ycDb
            .select({
                camperId: registrantsTable.registrantId,
                firstName: registrantsTable.firstName,
                lastName: registrantsTable.lastName,
                genderName: genderTable.genderName,
                branchName: branchTable.branchName,
                fellowshipName: fellowshipTable.fellowshipName,
                unitName: unitTable.unitName,
                unitDutiesMdText: unitTable.unitDuties,
                unitGroupChatLink: unitTable.groupChatLink,
                isRegPhoneNumber: sql<boolean>`${registrantsTable.phoneNumber} IS NOT NULL`,
                familyName: familyTable.familyName,
                familyInfoMdText: familyTable.familyInfo,
                roomName: dormTable.dormName,
            })
            .from(registrantsTable)
            .innerJoin(
                genderTable,
                eq(
                    registrantsTable.genderId,
                    genderTable.genderId,
                )
            )
            .innerJoin(
                branchTable,
                eq(
                    registrantsTable.branchId,
                    branchTable.branchId,
                )
            )
            .innerJoin(
                fellowshipTable,
                eq(
                    registrantsTable.fellowshipId,
                    fellowshipTable.fellowshipId,
                )
            )
            .innerJoin(
                unitTable,
                eq(
                    registrantsTable.unitId,
                    unitTable.unitId,
                )
            )
            .leftJoin(
                familyTable,
                eq(
                    registrantsTable.familyId,
                    familyTable.familyId,
                )
            )
            .leftJoin(
                dormTable,
                eq(
                    registrantsTable.dormId,
                    dormTable.dormId,
                )
            )
            .where(
                and(
                    ilike(
                        registrantsTable.email,
                        camperMail,
                    ),
                    eq(
                        registrantsTable.isAvailable,
                        true,
                    )
                )
            )
            .limit(1);

        if (rows.length === 0) {
            return { kind: 'no record' };
        }

        return {
            kind: 'has record',
            type: 'camper',
            profile: rows[0],
        };
    } catch (e) {
        logDbError(
            `couldn't fetch camper profile, email=${camperMail}`,
            e,
        );
    }

    return { kind: 'db error' };
};


