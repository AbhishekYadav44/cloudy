import type { Request, Response, NextFunction } from "express";
import { db } from "../prisma/db.js";

export async function getFolderController(req: Request, res: Response, next: NextFunction) {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({
                message: "Unauthorized"
            });
        }

        const user = await db.orm.public.User.where({ id: userId }).first();
        if (!user || user.deleted) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const folderId = req.params.id ? Number(req.params.id) : user.rootFolderId;
        if (!folderId || !Number.isInteger(folderId)) {
            return res.status(400).json({
                message: "Invalid folder ID"
            });
        }

        const folder = await db.orm.public.Folder.where(
            {
                userId: userId,
                id: folderId,
                deleted: false
            }
        ).first()

        if (!folder) {
            return res.status(404).json({
                message: "Folder not found"
            });
        }

        const childFolders = await db.orm.public.Folder
            .where({
                parentFolderId: folderId,
                userId: userId,
                deleted: false
            })
            .all();
        const files = await db.orm.public.File
            .where({
                parentFolderId: folderId,
                userId,
                deleted: false
            })
            .all();

        return res.status(200).json({
            message: "Folder fetched successfully",
            folder: {
                ...folder,
                size: folder.size.toString()
            },
            childFolders: childFolders.map(child => ({
                ...child,
                size: child.size.toString()
            })),
            files: files.map(file => ({
                ...file,
                size: file.size.toString()
            }))
        });
    } catch (error) {
        next(error);
    }
}