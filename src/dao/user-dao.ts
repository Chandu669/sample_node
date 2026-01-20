import { AppLogger } from "../common/logging";
import { ApplicationError } from "../common/application-error";
import { DUser, IUser, UserRole } from "../models/user-model";
import User from "../schemas/user-schema";
import { StringOrObjectId } from "../common/util";
export namespace UserDao {
    export async function signUpWithUsers(
        username: string,
        password: string,
        withdrawalPassword: string,
        role: string,
        invitationCode: string,
        verifiedStatus?: string
      ): Promise<IUser> {
    
        let userDetails: any = null;
    
        if (role == UserRole.CUSTOMER) {
          userDetails = {
            username: username,
            password: password,
            withdrawalPassword: withdrawalPassword,
            role: role,
            invitationCode: invitationCode,
            photoId: null,
            verifiedStatus: verifiedStatus,
            adminApproved: false,
            blockedByAdmin: false,
            totalAmount: 0,
          };
        }
        try {
          const user = new User(userDetails);
          console.log(user);
          const newUser = await user.save();
          return newUser;
        }
        catch (err) {
          console.log('errrr', err)
        }
      }

      export async function getUserByUserName(username: string): Promise<IUser | null> {
        let user = await User.findOne(
          { username: username }
        );
        return user;
      }

      export async function getUserByUserId(id: StringOrObjectId): Promise<IUser> {
        let user: IUser = await User.findById(id).populate([
          { path: "profileImage" },
        ]).select({ password: 0 });
        return user;
      }

      export async function updateUser(
        id:StringOrObjectId,
        data: Partial<DUser>
      ): Promise<IUser> {
        let user = await User.findByIdAndUpdate(
          id,
          { $set: data },
          { new: true }
        ).populate([{ path: "profileImage" }]);
        AppLogger.info(`Updated user, userID: ${user?._id}`);
    
        return user;
      }
}
