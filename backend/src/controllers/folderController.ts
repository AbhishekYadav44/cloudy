import type { Request, Response, NextFunction } from "express";
import { db } from "../prisma/db.js";
import { dirname } from "node:path";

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

export async function createDirectory(req: Request, res: Response, next: NextFunction) {
    try {
        const userId = req.user?.userId;

        const parentDirId = req.params.parentDirId;
        const dirName = req.body.name;
        if (!userId || !parentDirId || typeof dirName !== "string") {
            return res.status(400).json({
                message: "Required fields are missing"
            });
        }

        const parentFolderId = Number(parentDirId); // because req.params se hame ye string foorm me milta h

        if (!Number.isInteger(parentFolderId) || parentFolderId <= 0) {
            return res.status(400).json({
                message: "Invalid parent folder ID"
            });
        }

        const folderName = dirName.trim();


        const parentFolder = await db.orm.public.Folder
            .where({
                id: parentFolderId,
                userId,
                deleted: false
            }).first();

        if (!parentFolder) {
            return res.status(404).json({
                message: "Parent folder not found"
            });
        }

        const existingDir = await db.orm.public.Folder
            .where({
                userId,
                parentFolderId,
                name: folderName,
                deleted: false
            })
            .first();

        if (existingDir) {
            return res.status(409).json({
                message: "Folder already exists"
            });
        }

        const newFolder = await db.orm.public.Folder.create({
            name: folderName,
            userId,
            parentFolderId
        });
        return res.status(201).json({
            message: "Folder created successfully",
            folder: {
                ...newFolder,
                size: newFolder.size.toString()
            }
        });

    } catch (err) {
        next(err);
    }
}

export async function renameDirectory(req: Request, res: Response, next: NextFunction) {
    try {
        const userId = req.user?.userId;
        const rawFolderId = req.params.folderId;
        const newName = req.body.newName;
        console.log(userId, rawFolderId, newName)

        if (!userId || typeof rawFolderId !== "string" || typeof newName !== "string") {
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

        const folderName = newName.trim();

        if (!folderName) {
            return res.status(400).json({
                message: "Folder name cannot be empty"
            });
        }

        const folder = await db.orm.public.Folder
            .where({
                id: folderId,
                userId,
                deleted: false
            })
            .first();

        if (!folder) {
            return res.status(404).json({
                message: "Folder not found"
            });
        }

        const existingFolder = await db.orm.public.Folder
            .where({
                userId,
                parentFolderId: folder.parentFolderId,
                name: folderName,
                deleted: false
            })
            .first();

        if (existingFolder && existingFolder.id !== folderId) {
            return res.status(409).json({
                message: "Folder with this name already exists"
            });
        }

        const updatedFolder = await db.orm.public.Folder
            .where({
                id: folderId,
                userId,
                deleted: false
            })
            .update({
                name: folderName
            });

        console.log(updatedFolder)



        return res.status(200).json({
            message: "Folder renamed successfully",
            folder: {
                ...updatedFolder,
                size: updatedFolder!.size.toString()
            }
        });

    } catch (e) {
        next(e);
    }
}

export async function deleteDirectory(req: Request, res: Response, next: NextFunction) {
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
                deleted: false
            })
            .first();

        if (!folder) {
            return res.status(404).json({
                message: "Folder not found"
            });
        }


        const user = await db.orm.public.User
            .where({ id: userId })
            .first();

        if (user?.rootFolderId === folderId) {
            return res.status(400).json({
                message: "Root folder cannot be deleted"
            });
        }

        const folderIds: number[] = [];

        await collectFolderIds(folderId, userId, folderIds);

        const result = await db.transaction(async (tx) => {

            const deletedFiles = await tx.orm.public.File
                .where((f) => f.parentFolderId.in(folderIds))
                .where({
                    userId,
                    deleted: false
                })
                .updateAndCount({
                    deleted: true
                });

            const deletedFolders = await tx.orm.public.Folder
                .where((f) => f.id.in(folderIds))
                .where({
                    userId,
                    deleted: false
                })
                .updateAndCount({
                    deleted: true
                });

            return {
                deletedFiles,
                deletedFolders
            };
        });

        return res.status(200).json({
            message: "Folder moved to trash successfully",
            result
        });

    } catch (e) {
        next(e);
    }
}

async function collectFolderIds(folderId: number, userId: number, folderIds: number[]) {
    folderIds.push(folderId);
    const childFolders = await db.orm.public.Folder
        .where({
            parentFolderId: folderId,
            userId,
            deleted: false
        })
        .all();

    for (const child of childFolders) {
        await collectFolderIds(child.id, userId, folderIds);
    }
}