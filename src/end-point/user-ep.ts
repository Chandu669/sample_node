require("dotenv").config();
import { NextFunction, Request, Response } from "express";
import { Validation } from "../common/validation";
import { check, validationResult } from "express-validator";
import { DUser, UserRole, VerifiedStatus } from "../models/user-model";
import { UserDao } from "../dao/user-dao";
import multer = require("multer");
import { UploadDao } from "../dao/upload-dao";
import { DUpload, IUpload } from "../models/upload-model";
import * as path from "path";
import { StringOrObjectId } from "../common/util";
import { Types } from "mongoose";
let mongoose = require("mongoose");
var fs = require("fs");

export enum UploadCategory {
    PROFILE_IMAGE = "PROFILE_IMAGE",
}
export namespace UserEp {
    export async function registerUser(req: Request, res: Response, next: NextFunction) {
        const username = req.body.username;
        const password = req.body.password;
        const withdrawalPassword = req.body.withdrawalPassword;
        const role = req.body.role;
        const invitationCode = req.body.invitationCode;
        const verifiedStatus = VerifiedStatus.PENDING;

        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.sendError(errors.array()[0]["msg"]);
        }

        try {
            let user = await UserDao.getUserByUserName(username);
            if (!user) {
                let user = null;
                try {
                    // let isEmailUsed = await UserDao.getUserByEmail(email);

                    // if (isEmailUsed) {
                    //   return res.sendError("Provided email is already taken.");
                    // }
                } catch (error) {
                    return res.sendError(error);
                }
                if (role === UserRole.CUSTOMER) {
                    user = await UserDao.signUpWithUsers(username, password, withdrawalPassword, role, invitationCode, verifiedStatus);

                    return res.sendSuccess(user, "User Registered.");
                }
            } else {
                return res.sendError("User name alrady exists.");
            }
        } catch (error) {
            return res.sendError(error);
        }
    }

    export async function userLogin(req: Request, res: Response, next: NextFunction) {
        const username = req.body.username;
        const password = req.body.password;

        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.sendError(errors.array()[0]["msg"]);
        }
        try {
            let user = await UserDao.getUserByUserName(username);
            if (user) {
                if (!user.blockedByAdmin) {
                    if (user.verifiedStatus === VerifiedStatus.VERIFIED) {
                        let isMatch;

                        if (user.password) {
                            isMatch = await user.comparePassword(password);
                        } else {
                            return res.sendError("You have signed up to this account using social login. Please check.");
                        }

                        if (isMatch) {
                            let authToken = user.createAccessToken();

                            res.cookie("token", authToken, {
                                httpOnly: true,
                                secure: false,
                                maxAge: 24 * 60 * 60 * 1000,
                            });

                            return res.sendSuccess(authToken, "Successfully Logged.");

                        } else {
                            return res.sendError("Incorrect User Name/password combination.");
                        }
                    } else {
                        return res.sendError("User not verified.");
                    }

                } else {
                    return res.sendError(
                        "Your account has been suspended. Please reach out to support at life@.com for further assistance."
                    );
                }
            } else {
                return res.sendError("User not found.");
            }
        } catch (error) {
            return res.sendError(error);
        }
    }

    export async function getMe(req: Request, res: Response) {
        const userId = req.user._id;
        try {

            const user = await UserDao.getUserByUserId(userId);

            if (!user) {
                return res.sendError(
                    "Something went wrong while retrieving your details. Please try again later."
                );
            }

            return res.sendSuccess(user, "User received");
        } catch (error) {
            return res.sendError(error + "");
        }
    }


    export async function updateProfileImage(req: Request, res: Response) {
        const userId = req.user._id;
        const uploadCategory = UploadCategory.PROFILE_IMAGE;

        const storage = multer.diskStorage({
            destination: async (req, FileRes, cb) => {
                await updateProfileImageValidationRules(req, cb);
            },
        });

        async function updateProfileImageValidationRules(req: any, cb: any) {
            let destination = `${process.env.UPLOAD_PATH}/${uploadCategory}`;
            try {
                fs.access(destination, (error: any) => {
                    if (error) {
                        return fs.mkdir(destination, (error: any) =>
                            cb(error, "destination")
                        );
                    } else {
                        return cb(null, destination);
                    }
                });
            } catch (error) {
                return cb(Error(error), null);
            }
        }

        async function deleteOldPhoto(uploadId: StringOrObjectId) {
            let isDeleted = false;
            let resultHandler = async function (error: any) { };

            try {
                let oldPhoto = await UploadDao.getUpload(uploadId.toString());
                await fs.unlink(oldPhoto.path, resultHandler);
                await UploadDao.deleteUploadById(new mongoose.Types.ObjectId(uploadId));
                isDeleted = true;
            } catch (error) {
                isDeleted = false;
            }
            return isDeleted;
        }

        const upload = multer({ storage: storage }).single("profileImage");

        try {
            upload(req, res, async function (error: any) {
                if (error) {
                    return res.sendError(error + " ");
                } else {
                    if (req.file == null || req.file === undefined) {
                        return res.sendError("Image not found.");
                    } else {
                        const image = req.file;

                        let signRequired: boolean = false;

                        if (req.body.signRequired !== undefined) {
                            signRequired = req.body.signRequired;
                        }

                        const data: DUpload = {
                            userId: userId as unknown as Types.ObjectId,
                            originalName: image.originalname.replace(/ /g, ""),
                            name: image.filename,
                            type: image.mimetype,
                            path: image.path,
                            fileSize: image.size,
                            extension: path.extname(image.originalname) || req.body.extension,
                            category: uploadCategory,
                            signRequired: signRequired,
                        };

                        try {
                            let user = await UserDao.getUserByUserId(userId);
                            let uploadedImage: any = null;

                            if (user.profileImageId) {
                                let isFileDeleted = await deleteOldPhoto(user.profileImageId);
                                if (isFileDeleted) {
                                    uploadedImage = await UploadDao.createUpload(data);

                                    if (uploadedImage == null) {
                                        return res.sendError("Error while uploading the image.");
                                    }

                                    const userDetails: DUser = {
                                        profileImageId: uploadedImage._id,
                                    };

                                    let updatedUser = await UserDao.updateUser(
                                        userId,
                                        userDetails
                                    );

                                    if (updatedUser == null) {
                                        return res.sendError("User could not be updated.");
                                    }

                                    return res.sendSuccess(updatedUser, "Success");
                                } else {
                                    return res.sendError("Error while deleting the file.");
                                }
                            } else {
                                uploadedImage = await UploadDao.createUpload(data);

                                if (uploadedImage == null) {
                                    return res.sendError("Error while uploading the image.");
                                }

                                const userDetails: DUser = {
                                    profileImageId: uploadedImage._id,
                                };

                                let updatedUser = await UserDao.updateUser(userId, userDetails);

                                if (updatedUser == null) {
                                    return res.sendError("User could not be updated.");
                                }

                                return res.sendSuccess(updatedUser, "Success");
                            }
                        } catch (error) {
                            return res.sendError(error);
                        }
                    }
                }
            });
        } catch (error) {
            return res.sendError("Failed to upload image. " + error);
        }
    }

}
