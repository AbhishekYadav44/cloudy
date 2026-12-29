import type { NextFunction, Request, Response } from "express";
import { db } from "../prisma/db.js";
import bcrypt from 'bcrypt';
import { generateAccesToken } from "../utils/jwt.js";
import { generateRefreshToken, getRefreshTokenExpiry, hashRefreshToken } from "../utils/refreshToken.js";
import { randomUUID } from "node:crypto";
import strict from "node:assert/strict";


export async function signupController(req: Request, res: Response) {

    const { name, email, username, password, otp } = req.body;
    if (!name || !email || !username || !password || !otp) {
        return res.json({
            message: "all feilds are required"
        })
    }

    const verifyOtp = await db.orm.public.Otp.where({ email, verified: true }).first();
    if (!verifyOtp) {
        return res.json({
            message: "otp is not valid!"
        })
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    try {
        const user = await db.orm.public.User.create({

            name,
            email,
            password: hashedPassword,
            username
        })

        const rootFolder = await db.orm.public.Folder.create({
            name: `root${email}`,
            userId: user.id,
            parentFolderId: null


        })

        await db.orm.public.User.where({ id: user.id }).update({
            rootFolderId: rootFolder.id
        })


        await db.orm.public.Otp.where({ email }).delete();

        return res.json({
            message: "user succesfully registered!"
        })

    } catch (e) {
        return res.json({
            e,
            message: " error while signup!"
        })
    }


}

export async function loginController(req: Request, res: Response, next: NextFunction) {

    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required!"
            });
        }

        const user = await db.orm.public.User.where({ email }).first();

        if (!user) {
            return res.status(404).json({
                message: "User not found. Please register first."
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid email or password!"
            });
        }
        const accessToken = generateAccesToken(user.id);
        const refreshToken = generateRefreshToken();
        const tokenHash = hashRefreshToken(refreshToken);
        const familyId = randomUUID();
        const expiresAt = getRefreshTokenExpiry();




        await db.orm.public.RefreshToken.create({
            userId: user.id,
            tokenHash,
            familyId,
            expiresAt
        })

        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 7 * 24 * 60 * 60 * 1000,
            path: "/auth"
        });

        return res.status(200).json({
            message: "User logged in successfully!",
            accessToken
        });

    } catch (e) {
        next(e);
    }
}

export async function refreshTokenController(req: Request, res: Response, next: NextFunction) {

    try {
        const refreshToken = req.cookies?.refreshToken;

        if (!refreshToken) {
            return res.status(401).json({
                message: "Refresh token is missing!"
            });
        }

        const tokenHash = hashRefreshToken(refreshToken);
        const storedToken = await db.orm.public.RefreshToken.where({ tokenHash }).first();
        if (!storedToken) {
            return res.status(401).json({
                message: "Invalid refresh token!"
            });
        }

        if (storedToken.revokedAt) {

            await db.transaction(async (tx) => {

                await tx.orm.public.RefreshToken
                    .where({
                        familyId: storedToken.familyId,
                        revokedAt: null
                    })
                    .update({
                        revokedAt: new Date()
                    });

            });

            res.clearCookie("refreshToken", {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
                path: "/auth"
            });

            return res.status(401).json({
                message: "Refresh token reuse detected! Please login again."
            });
        }

        if (new Date() >= storedToken.expiresAt) {
            return res.status(401).json({
                message: "Refresh token has expired!"
            });
        }

        const accessToken = generateAccesToken(storedToken.userId);

        const newRefreshToken = generateRefreshToken();

        const newTokenHash = hashRefreshToken(newRefreshToken);

        const expiresAt = getRefreshTokenExpiry();
        await db.transaction(async (tx) => {

            await tx.orm.public.RefreshToken
                .where({ id: storedToken.id })
                .update({
                    revokedAt: new Date()
                });


            await tx.orm.public.RefreshToken.create({
                userId: storedToken.userId,
                tokenHash: newTokenHash,
                familyId: storedToken.familyId,
                expiresAt
            });

        });
        res.cookie("refreshToken", newRefreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 7 * 24 * 60 * 60 * 1000,
            path: "/auth"
        });

        return res.status(200).json({
            message: "Token refreshed successfully!",
            accessToken
        });

    } catch (e) {
        next(e);
    }

}

export async function logOutController(req: Request, res: Response) {

    try {
        const refreshToken = req.cookies.refreshToken;

        const tokenHash = hashRefreshToken(refreshToken);

        if (!refreshToken) {
            res.clearCookie("refreshToken", {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
                path: "/auth"
            });

            return res.status(200).json({
                message: "You are logged out successfully!"
            });
        }

        const storedToken = await db.orm.public.RefreshToken.where({ tokenHash }).first();

        if (storedToken) {
            await db.transaction(async (tx) => {
                await tx.orm.public.RefreshToken
                    .where({
                        familyId: storedToken.familyId,
                        revokedAt: null
                    })
                    .update({
                        revokedAt: new Date()
                    });
            });
        }

        res.clearCookie("refreshToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: "/auth"
        })
        return res.status(200).json({
            message: "you are logged out succesfully!"
        })
    } catch (e) {
        return res.status(500).json({
            message: "error while log out!"
        })
    }

}

