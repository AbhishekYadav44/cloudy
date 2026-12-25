import { randomBytes , createHash } from "node:crypto";


const refreshTokenExpiryTime = Number( process.env.REFRESH_TOKEN_EXPIRY_DAYS)
if(!refreshTokenExpiryTime){
    throw new Error("refreshTokenExpTime is not provided or probably undefined")
}
export function generateRefreshToken(): string {
    return randomBytes(32).toString("hex");
}


export function hashRefreshToken(token: string): string {
    return createHash("sha256")
        .update(token)
        .digest("hex");
}

export function getRefreshTokenExpiry(): Date {
    const expiry = new Date();

    expiry.setDate(
        expiry.getDate() + refreshTokenExpiryTime
    );

    return expiry;
}