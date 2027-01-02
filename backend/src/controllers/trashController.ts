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
export async function restoreFolderController(req: Request, res: Response, next: NextFunction) {
    try {
        const userId = req.user?.userId;
        const rawFolderId = req.params.folderId;

        if (!userId || typeof rawFolderId !== "string") {
            return res.status(400).json({
                message: "Required fields are missing"
            });
        }

        const folderId = Number(rawFolderId);

        if (!Number.isInteger(folderId) || folderId <= 0) {
            return res.status(400).json({
                message: "Invalid folder ID"
            });
        }

        const folder = await db.orm.public.Folder
            .where({
                id: folderId,
                userId,
                deleted: true
            })
            .first();

        if (!folder) {
            return res.status(404).json({
                message: "Deleted folder not found"
            });
        }

        if (folder.parentFolderId !== null) {
            const parentFolder = await db.orm.public.Folder
                .where({
                    id: folder.parentFolderId,
                    userId,
                    deleted: false
                })
                .first();

            if (!parentFolder) {
                return res.status(409).json({
                    message: "Parent folder is not available"
                });
            }
        }

        const folderIds: number[] = [];

        await collectDeletedFolderIds(folderId, userId, folderIds);

        const result = await db.transaction(async (tx) => {

            const restoredFiles = await tx.orm.public.File
                .where((f) => f.parentFolderId.in(folderIds))
                .where({
                    userId,
                    deleted: true
                })
                .updateAndCount({
                    deleted: false
                });

            const restoredFolders = await tx.orm.public.Folder
                .where((f) => f.id.in(folderIds))
                .where({
                    userId,
                    deleted: true
                })
                .updateAndCount({
                    deleted: false
                });

            return {
                restoredFiles,
                restoredFolders
            };
        });

        return res.status(200).json({
            message: "Folder restored successfully",
            result
        });

    } catch (error) {
        next(error);
    }
}
async function collectDeletedFolderIds(folderId: number,userId: number,folderIds: number[]) {
    folderIds.push(folderId);

    const childFolders = await db.orm.public.Folder
        .where({
            parentFolderId: folderId,
            userId,
            deleted: true
        })
        .all();

    for (const child of childFolders) {
        await collectDeletedFolderIds(
            child.id,
            userId,
            folderIds
        );
    }
}