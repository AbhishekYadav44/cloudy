import type { Request, Response, NextFunction } from "express";
import { db } from "../prisma/db.js";


export async function getTrashController(req: Request, res: Response, next: NextFunction) {
    try {
        const userId = req.user?.userId;

        if (!userId) {
            return res.status(401).json({
                message: "Unauthorized"
            });
        }

        const deletedFolders = await db.orm.public.Folder
            .where({
                userId,
                deleted: true
            })
            .all();

        const deletedFiles = await db.orm.public.File
            .where({
                userId,
                deleted: true
            })
            .all();

        const formattedFolders = deletedFolders.map((folder) => ({
            ...folder,
            size: folder.size.toString()
        }));

        const formattedFiles = deletedFiles.map((file) => ({
            ...file,
            size: file.size.toString()
        }));

        return res.status(200).json({
            message: "Trash fetched successfully",
            trash: {
                folders: formattedFolders,
                files: formattedFiles
            }
        });

    } catch (error) {
        next(error);
    }
}