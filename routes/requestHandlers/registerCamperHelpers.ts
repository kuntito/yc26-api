import { ycDb } from "../../clients/dbClient";
import { branchTable } from "../../schemas/branch-schema";
import { fellowshipTable } from "../../schemas/fellowship-schema";
import { RegistrantInsertEntity, registrantsTable } from "../../schemas/registrants-schema";
import { unitTable } from "../../schemas/unit-schema";
import { and, eq, ilike, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { capitalize, logDbError, sendEmail } from "../../util/helpers";
import { genderTable } from "../../schemas/gender-schema";
import { familyTable, familyTableName } from "../../schemas/family-schema";
import { UnadoptedCoordinator } from "./registerCoordinator.helpers";
import { dormTable } from "../../schemas/dorm-schema";


interface CamperDetails {
    firstName: string;
    lastName: string;
    email: string;
    genderId: number;
    branchId: number;
    fellowshipId: number;
    unitId: number;
    phoneNumber: string;
}


type CamperDetailsValidation = 
    | { 
        isValid: true;
        details: CamperDetails
    }
    | {
        isValid: false;
        reason: string;
    }


export const validateCamperDetails = (
    body: any
): CamperDetailsValidation => {
    if (body == undefined) {
        return { 
            isValid: false, 
            reason: "camper details are missing" };
    }

    const {
        firstName,
        lastName,
        email,
        genderId: genderIdStr,
        branchId: branchIdStr,
        fellowshipId: fellowshipIdStr,
        unitId: unitIdStr,
        phoneNumber,
    } = body;

    if (!firstName?.trim()) {
        return { 
            isValid: false, 
            reason: "can't register, no first name" 
        };
    }

    if (!lastName?.trim()) {
        return {
            isValid: false,
            reason: "can't register, no last name",
        };
    }

    if (!email?.trim()) {
        return {
            isValid: false,
            reason: "can't register, no email",
        };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
        return {
            isValid: false,
            reason: "can't register, email should look like 'sample@email.com'",
        };
    }

    const genderId = Number(genderIdStr);
    if (isNaN(genderId)) {
        return {
            isValid: false,
            reason: "can't register, invalid gender",
        };
    }


    const branchId = Number(branchIdStr);
    if (isNaN(branchId)) {
        return {
            isValid: false,
            reason: "can't register, invalid branch",
        };
    }
    
    const fellowshipId = Number(fellowshipIdStr);
    if (isNaN(fellowshipId)) {
        return {
            isValid: false,
            reason: "can't register, invalid fellowship",
        };
    }
    
    const unitId = Number(unitIdStr);
    if (isNaN(unitId)) {
        return {
            isValid: false,
            reason: "can't register, invalid unit",
        };
    }

    if (!phoneNumber?.trim()) {
        return {
            isValid: false,
            reason: "can't register, no whatsapp phone number",
        }
    }

    const phoneRegex = /^\+?[0-9]{9,15}$/;
    if (!phoneRegex.test(phoneNumber.trim().replace(/\s+/g, ""))) {
        return {
            isValid: false,
            reason: "can't register, whatsapp phone number should be 9-15 digits",
        };
    }

    return {
        isValid: true,
        details: {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: email.trim(),
            genderId: genderId,
            branchId: branchId,
            fellowshipId: fellowshipId,
            unitId: unitId,
            phoneNumber: phoneNumber,
        }
    }
}


export type RegisteredCamperDetails = {
    camperId: number;
    firstName: string;
    lastName: string;
    email: string;
    genderName: string;
    branchName: string;
    fellowshipName: string;
    unitName: string;
    phoneNumber: string | null;
};

export const registerCamper = async (
    camperDetails: CamperDetails,
): Promise<RegisteredCamperDetails | null> => {
    try {
        const registrant: RegistrantInsertEntity = {
            firstName: camperDetails.firstName,
            lastName: camperDetails.lastName,
            email: camperDetails.email.toLowerCase(),
            genderId: camperDetails.genderId,
            branchId: camperDetails.branchId,
            fellowshipId: camperDetails.fellowshipId,
            unitId: camperDetails.unitId,
            phoneNumber: camperDetails.phoneNumber,
        };
        console.log("inserting:", registrant);

        await ycDb
            .insert(registrantsTable)
            .values(registrant);

        const rows = await ycDb
            .select({
                camperId: registrantsTable.registrantId,
                firstName: registrantsTable.firstName,
                lastName: registrantsTable.lastName,
                email: registrantsTable.email,
                genderName: genderTable.genderName,
                branchName: branchTable.branchName,
                fellowshipName: fellowshipTable.fellowshipName,
                unitName: unitTable.unitName,
                phoneNumber: registrantsTable.phoneNumber,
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
            .where(
                ilike(
                    registrantsTable.email,
                    camperDetails.email,
                )
            )
            .limit(1);

        if (rows.length === 0) return null;

        return rows[0];
    } catch (e) {
        logDbError(
            `couldn't register camper with email=${camperDetails.email}`,
            e,
        );
    }

    return null;
};


export const checkEmailExists = async (
    email: string,
): Promise<boolean | null> => {
    try {
        const rows = await ycDb
            .select({ 
                email: registrantsTable.email 
            })
            .from(registrantsTable)
            .where(
                ilike(
                    registrantsTable.email,
                    email
                )
            )
            .limit(1);

        return rows.length > 0;
    } catch (e) {
        logDbError(
            `couldn't check if email exists, ${email}`,
            e,
        );
    }
    return null;
};

export const constructConfirmationMail = (
    firstName: string,
    lastName: string,
    unitName: string,
): string => {
    const messageTemplate = `
    <div style="position: relative; font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #F9F9F9;">
        <img 
            src="https://camp26-eight.vercel.app/algc_logo.png"
            style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 200px; opacity: 0.18; pointer-events: none;"
        />
        <p>hello, <strong style="font-weight: bold; color: #00003F;">${firstName} ${lastName}</strong></p>

        <p>you're registered for <strong>Abundant Life's Youth Camp, 2026</strong>.</p>

        <p>you're in the <strong>${unitName}</strong> unit.<br/>
        your unit's duties would be communicated shortly.</p>

        <p>this year, campers would be grouped into families.<br/>
        once the grouping is finalized, you will be notified.</p>

        <p>check your camp details <a href="https://www.algcmediaibadan.org/my-details" style="color: #00003F; font-weight: bold;">here</a>.</p>

        <p>speak to you soon.</p>

        <p style="font-weight: bold; color: #00003F;">
            Registration Team, Life Champions<br/>
            Ibadan.
        </p>
    </div>
    `

    return messageTemplate;
}


export const sendMailRegConfirmation = async (
    details: RegisteredCamperDetails,
): Promise<boolean> => {
    const firstName = capitalize(details.firstName);
    const lastName = capitalize(details.lastName);
    const unitName = details.unitName;

    const to = details.email;
    const subject = "Registration Confirmation"

    const emailMessage = constructConfirmationMail(
        firstName,
        lastName,
        unitName,
    )

    try {
        await sendEmail(
            to,
            subject,
            emailMessage,
        )

        console.log(`confirmation mail sent to: ${details.email}`);
        
        return true;
    } catch (e) {
        console.error(
            `couldn't send registration email, userId = ${details.camperId}, email=${details.email}`, 
            e
        );
    }
    return false;
}

// FIXME at time of writing, these values represent db data
// and have case-sensitive usage, if db data changes, this could misbehave.
export type GenderName = "male" | "female";
export type FellowshipName = "Single" | "Teenager";
export type BranchName = "Oyo" | "Lagos" | "Kwara" | "Kogi" | "Ogun" | "Edo";
export type FamilyName = "Jephthah" | "Gideon" | "Abner" | "Esther" | "Abigail" | "Nehemiah";


export interface UnadoptedCamper {
    camperId: number;
    genderName: GenderName;
    fellowshipName: FellowshipName;
    branchName: BranchName;
}


export const toUnadoptedCamper = (
    details: RegisteredCamperDetails
): UnadoptedCamper => ({
    camperId: details.camperId,
    genderName: details.genderName as GenderName,
    fellowshipName: details.fellowshipName as FellowshipName,
    branchName: details.branchName as BranchName,
});


export class CampFamily {
    id: number;
    name: string;
    members: UnadoptedCamper[];
    coordinators: UnadoptedCoordinator[];
    
    constructor(
        id: number,
        name: string,
        members: UnadoptedCamper[],
        coordinators: UnadoptedCoordinator[],
    ) {
        this.id = id;
        this.name = name;
        this.members = members;
        this.coordinators = coordinators;
    }


    addMember(
        unadoptedCamper: UnadoptedCamper,
    ) {
        this.members.push(
            unadoptedCamper
        );
    }

    addCoordinator(
        coordinator: UnadoptedCoordinator,
    ) {
        this.coordinators.push(coordinator);
    }

    howMany(
        unadoptedCamper: UnadoptedCamper
    ): number {
        return this.members.filter(m =>
            m.genderName === unadoptedCamper.genderName &&
            m.fellowshipName === unadoptedCamper.fellowshipName &&
            m.branchName === unadoptedCamper.branchName
        ).length;
    }

    howManyCoord(
        coord: UnadoptedCoordinator,
    ): number {
        return this.coordinators.filter(m =>
            m.genderName === coord.genderName &&
            m.branchName === coord.branchName
        ).length;
    }
}


const whichFamilyIsLacking = (
    camper: UnadoptedCamper,
    families: CampFamily[],
): CampFamily | null => {
    if (families.length === 0) return null;

    const sortedFamilies = families
        .map(f => ({
            family: f,
            count: f.howMany(camper),
            size: f.members.length
        }))
        .sort((a, b) => {
            if (a.count !== b.count) return a.count - b.count;
            return a.size - b.size;
        });

    return sortedFamilies[0].family;
}


export const fetchFamilyRows = async () => {
    try {
        return await ycDb
            .select()
            .from(familyTable);
    } catch (e) {
        logDbError("couldn't fetch family rows", e);
    }
    return null;
};


const fetchAdoptedCampers = async () => {
    try {
        return await ycDb
            .select({
                camperId: registrantsTable.registrantId,
                genderName: genderTable.genderName,
                fellowshipName: fellowshipTable.fellowshipName,
                branchName: branchTable.branchName,
                familyId: registrantsTable.familyId,
            })
            .from(registrantsTable)
            .innerJoin(
                genderTable,
                eq(
                    registrantsTable.genderId,
                    genderTable.genderId
                )
            )
            .innerJoin(
                fellowshipTable,
                eq(registrantsTable.fellowshipId, fellowshipTable.fellowshipId)
            )
            .innerJoin(
                branchTable,
                eq(registrantsTable.branchId, branchTable.branchId)
            )
            .where(
                and(
                    isNotNull(registrantsTable.familyId),
                    eq(registrantsTable.isAvailable, true),
                )
            );
    } catch (e) {
        logDbError("couldn't fetch adopted campers", e);
    }
    return null;
};


const getCampFamilies = async (): Promise<CampFamily[] | null> => {
    const familyRows = await fetchFamilyRows();
    if (familyRows == null) return null;

    const memberRows = await fetchAdoptedCampers();
    if (memberRows == null) return null;

    return familyRows.map(f => new CampFamily(
        f.familyId,
        f.familyName,
        memberRows
            .filter(m => m.familyId === f.familyId)
            .map(m => ({
                camperId: m.camperId,
                genderName: m.genderName as GenderName,
                fellowshipName: m.fellowshipName as FellowshipName,
                branchName: m.branchName as BranchName,
            })),
        [] // coordinators are not needed for assigning campers to families.
    ));
};

/**
 * on success, returns the family name.
 * 
 * else null
 */
export const addCamperToFamily = async (
    camper: UnadoptedCamper,
): Promise<string | null> => {

    const campFamilies = await getCampFamilies();
    if (campFamilies == null) {
        console.log(`list of camp families is null`);
        return null;
    }

    const family = whichFamilyIsLacking(
        camper, 
        campFamilies
    );
    if (family == null) {
        return null;
    }
    
    try {
        const queryRes = await ycDb
            .update(registrantsTable)
            .set({ familyId: family.id })
            .where(
                eq(
                    registrantsTable.registrantId,
                    camper.camperId,
                )
            );

        return queryRes.rowCount === 1 ? family.name : null;
    } catch (e) {
        logDbError(
            `couldn't assign camper ${camper.camperId} to family ${family.id}`,
            e
        );
    }
    return null;
}

interface MaleUnhousedCamper {
    camperId: number;
    fellowshipName: FellowshipName;
    branchName: BranchName;
    familyName: FamilyName;
}


class MaleDorm {
    id: number;
    occupants: MaleUnhousedCamper[];
    
    constructor(
        id: number,
        occupant: MaleUnhousedCamper[]
    ) {
        this.id = id;
        this.occupants = occupant;
    }
    
    addOccupant(
        camper: MaleUnhousedCamper
    ) {
        this.occupants.push(
            camper
        );
    }
    
    howMany(
        maleUnhousedCamper: MaleUnhousedCamper
    ): number {
        return this.occupants.filter(o =>
            o.branchName === maleUnhousedCamper.branchName &&
            o.familyName === maleUnhousedCamper.familyName &&
            o.fellowshipName === maleUnhousedCamper.fellowshipName
        ).length;
    }
}

// TODO matches db entry at time of writing
const idMaleGender = 1;
const idFemaleGender = 2;

const fetchHousedMaleCampers = async () => {
    try {
        return await ycDb
            .select({
                camperId: registrantsTable.registrantId,
                fellowshipName: fellowshipTable.fellowshipName,
                branchName: branchTable.branchName,
                familyName: familyTable.familyName,
                dormId: registrantsTable.dormId,
            })
            .from(registrantsTable)
            .innerJoin(
                fellowshipTable,
                eq(registrantsTable.fellowshipId, fellowshipTable.fellowshipId)
            )
            .innerJoin(
                branchTable,
                eq(registrantsTable.branchId, branchTable.branchId)
            )
            .innerJoin(
                familyTable,
                eq(registrantsTable.familyId, familyTable.familyId)
            )
            .where(
                and(
                    eq(registrantsTable.genderId, idMaleGender),
                    isNotNull(registrantsTable.dormId),
                    eq(registrantsTable.isAvailable, true),
                )
            );
    } catch (e) {
        logDbError(
            "couldn't fetch housed male campers",
            e
        );
    }
    return null;
};


const getMaleDorms = async (

): Promise<MaleDorm[] | null> => {
    try {
        const dormRows = await ycDb
            .select()
            .from(dormTable)
            .where(
                eq(
                    dormTable.genderId,
                    idMaleGender
                )
            );

        const housedMaleCampers = await fetchHousedMaleCampers();
        if (housedMaleCampers == null) return null;

        return dormRows.map(
            d => new MaleDorm(
                d.dormId,
                housedMaleCampers
                    .filter(c => c.dormId === d.dormId)
                    .map(c => ({
                        camperId: c.camperId,
                        fellowshipName: c.fellowshipName as FellowshipName,
                        branchName: c.branchName as BranchName,
                        familyName: c.familyName as FamilyName
                    }))
            )
        );
    } catch (e) {
        logDbError(
            "couldn't fetch male dorms",
            e
        );
    }

    return null;
}

/**
 * finds the best dorm for a camper.
 * 
 * picks the dorm with the fewest campers like them.
 * "like them" means same branch, family, and fellowship.
 * 
 * if there's a tie, smallest dorm wins.
 * if still tied, returns any of the smallest dorms.
 */
const whichDormFitsMaleCamper = (
    camper: MaleUnhousedCamper,
    maleDorms: MaleDorm[],
): MaleDorm | null => {
    if (maleDorms.length === 0) return null;
    
    const sortedMaleDorms = maleDorms
        .map(d => ({
            dorm: d,
            noOfSameCamper: d.howMany(camper),
            numberInDorm: d.occupants.length,
        }))
        .sort((a, b) => {
            if (a.noOfSameCamper !== b.noOfSameCamper){
                return a.noOfSameCamper - b.noOfSameCamper;
            }
            return a.numberInDorm - b.numberInDorm
        });

    return sortedMaleDorms[0].dorm;
}

const addRoomToMaleCamper = async (
    camperId: number,
    maleDormId: number,
): Promise<boolean> => {
    try {
        const result = await ycDb
            .update(registrantsTable)
            .set({ dormId: maleDormId })
            .where(
                eq(
                    registrantsTable.registrantId,
                    camperId,
                )
            );

        return result.rowCount === 1;
    } catch (e) {
        logDbError(
            `couldn't assign dorm ${maleDormId} to camper ${camperId}`,
            e
        );
    }

    return false;
}

const addMaleCamperToDorm = async (
    camper: MaleUnhousedCamper,
): Promise<boolean> => {
    const maleDorms = await getMaleDorms();
    if (maleDorms == null) return false;

    const bestFitDorm = whichDormFitsMaleCamper(
        camper,
        maleDorms
    );
    if (bestFitDorm == null) return false;

    const isAdded = await addRoomToMaleCamper(
        camper.camperId,
        bestFitDorm.id
    );
    return isAdded;
}

interface FemaleUnhousedCamper {
    camperId: number;
    fellowshipName: FellowshipName;
    branchName: BranchName;
    familyName: FamilyName;
}

class FemaleDorm {
    id: number;
    name: string;
    members: FemaleUnhousedCamper[];

    constructor(
        id: number,
        name: string,
        members: FemaleUnhousedCamper[]
    ) {
        this.id = id;
        this.name = name;
        this.members = members;
    }

    addMember(
        camper: FemaleUnhousedCamper,
    ) {
        this.members.push(
            camper
        );
    }

    howMany(
        femaleUnhousedCamper: FemaleUnhousedCamper
    ): number {
        return this.members.filter(o =>
            o.branchName === femaleUnhousedCamper.branchName &&
            o.familyName === femaleUnhousedCamper.familyName &&
            o.fellowshipName === femaleUnhousedCamper.fellowshipName
        ).length;
    }
}

const fetchHousedFemaleCampers = async () => {
    try {
        return await ycDb
            .select({
                camperId: registrantsTable.registrantId,
                fellowshipName: fellowshipTable.fellowshipName,
                branchName: branchTable.branchName,
                familyName: familyTable.familyName,
                dormId: registrantsTable.dormId,
            })
            .from(registrantsTable)
            .innerJoin(
                fellowshipTable,
                eq(registrantsTable.fellowshipId, fellowshipTable.fellowshipId)
            )
            .innerJoin(
                branchTable,
                eq(registrantsTable.branchId, branchTable.branchId)
            )
            .innerJoin(
                familyTable,
                eq(registrantsTable.familyId, familyTable.familyId)
            )
            .where(
                and(
                    eq(registrantsTable.genderId, idFemaleGender),
                    isNotNull(registrantsTable.dormId),
                    eq(registrantsTable.isAvailable, true),
                )
            );
    } catch (e) {
        logDbError("couldn't fetch housed female campers", e);
    }
    return null;
};

const getFemaleDorms =  async (

): Promise<FemaleDorm[] | null> => { 
    try {
        const dormRows = await ycDb
            .select()
            .from(dormTable)
            .where(
                and(
                    eq(
                        dormTable.genderId, 
                        idFemaleGender
                    ),
                    inArray(
                        sql`lower(${dormTable.dormName})`,
                        ['majestic', 'imperial', 'royale']
                    ),
                )
            );

        const housedFemales = await fetchHousedFemaleCampers();
        if (housedFemales == null) return null;


        return dormRows.map(
                r => new FemaleDorm(
                    r.dormId,
                    r.dormName,
                    housedFemales
                        .filter(f => f.dormId === r.dormId)
                        .map(f => ({
                            camperId: f.camperId,
                            fellowshipName: f.fellowshipName as FellowshipName,
                            branchName: f.branchName as BranchName,
                            familyName: f.familyName as FamilyName,
                        }))
                )
        );
    } catch (e) {
        logDbError("couldn't fetch female rooms", e);
    }
    return null;
}

const getBestFitDormFemaleCamper = (
    camper: FemaleUnhousedCamper,
    femaleDorms: FemaleDorm[],
): FemaleDorm | null => {
    if (femaleDorms.length === 0) return null;

    const sortedDorms = femaleDorms
        .map(d => ({
            dorm: d,
            noOfSameCamper: d.howMany(camper),
            numberInDorm: d.members.length,
        }))
        .sort((a, b) => {
            if (a.noOfSameCamper !== b.noOfSameCamper) {
                return a.noOfSameCamper - b.noOfSameCamper;
            }

            return a.numberInDorm - b.numberInDorm;
        })

    return sortedDorms[0].dorm;
}


const addDormToFemaleCamper = async (
    camperId: number,
    femaleDormId: number
): Promise<boolean> => {
    try {
        const result = await ycDb
        .update(registrantsTable)
        .set({ dormId: femaleDormId })
        .where(
            eq(
                registrantsTable.registrantId,
                camperId,
            )
        );

    return result.rowCount === 1;

    } catch (e) {
        logDbError(
            `couldn't assign dorm ${femaleDormId} to ${camperId}`,
            e
        );
    }

    return false;
}


const addFemaleCamperToDorm = async (
    camper: FemaleUnhousedCamper,
): Promise<boolean> => {
    const femaleDorms = await getFemaleDorms();
    if (femaleDorms == null) return false;

    const bestFitDorm = getBestFitDormFemaleCamper(
        camper,
        femaleDorms,
    );

    if (bestFitDorm == null) return false;

    const isAdded = await addDormToFemaleCamper(
        camper.camperId,
        bestFitDorm.id,
    );

    return isAdded;
}

export const assignCamperRoom = async (
    registeredCamperDetails: RegisteredCamperDetails,
    camperFamilyName: string,
): Promise<boolean> => {
    if (
        // TODO, at time of writing, gender name in db is 'male'
        registeredCamperDetails.genderName === 'male'
    ) {
        const isAdded = await addMaleCamperToDorm(
            {
                camperId: registeredCamperDetails.camperId,
                branchName: registeredCamperDetails.branchName as BranchName,
                fellowshipName: registeredCamperDetails.fellowshipName as FellowshipName,
                familyName: camperFamilyName as FamilyName,
            }
        )

        return isAdded;
    } else if (
        // TODO, at time of writing, gender name in db is 'female'
        registeredCamperDetails.genderName === 'female'
    ) {

        const isAdded = await addFemaleCamperToDorm(
            {
                camperId: registeredCamperDetails.camperId,
                branchName: registeredCamperDetails.branchName as BranchName,
                fellowshipName: registeredCamperDetails.fellowshipName as FellowshipName,
                familyName: camperFamilyName as FamilyName,
            }
        )
        return isAdded;
    }

    return false;
}