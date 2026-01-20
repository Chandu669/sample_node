import * as mongoose from "mongoose";
import { StringOrObjectId } from "../common/util";

export enum UserRole {
  SUPER_ADMIN = "SUPER_ADMIN",
  CUSTOMER = "CUSTOMER",
}

export enum VerifiedStatus {
  PENDING = "PENDING",
  VERIFIED = "VERIFIED",
  BLOCKED = "BLOCKED",
}
export enum Permission { }
interface Common {
  namusername?: string;
  password?: string;
  withdrawalPassword?: string;
  role?: string;
  invitationCode?: string;
  profileImageId?: mongoose.Types.ObjectId;
  verifiedStatus?: string;
  adminApproved?: boolean;
  blockedByAdmin?: boolean;
  totalAmount?: number;
}

export interface DUser extends Common {
  _id?: StringOrObjectId;
}

export interface IUser extends Common, mongoose.Document {
  readonly role: UserRole;

  lastLogin: Date;

  createAccessToken(): string;

  comparePassword(password: string): Promise<boolean>;

  compareVerificationCode(verificationCode: string): Promise<boolean>;
}
