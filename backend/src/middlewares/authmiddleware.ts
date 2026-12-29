import type { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt.js";

export function authMiddleware(req: Request, res: Response, next: NextFunction) {


    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "accesstoken is missing"
            })
        }

        const token = authHeader.split(' ')[1];
        console.log(token)
        const decoded = verifyAccessToken(token);
        if (
            typeof decoded === "string" ||
            typeof decoded.userId !== "number"
        ) {
            return res.status(401).json({
                message: "Invalid access token"
            });
        }

        req.user = {
            userId: decoded.userId
        }
        next();
    }
    catch (error) {
        return res.status(401).json({
            message: "Invalid or expired access token"
        });
    }

}