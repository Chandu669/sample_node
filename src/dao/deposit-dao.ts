import { AppLogger } from "../common/logging";
import { StringOrObjectId } from "../common/util";
import { DDeposit, IDeposit } from "../models/deposit-model";
import Deposit from "../schemas/deposit-schema";

export namespace DepositDao {
    export async function createDeposit(deposit: DDeposit): Promise<IDeposit> {
        const request = new Deposit(deposit);
        let response = await request.save();
        return response;
    }

    export async function getAllUserDeposits(
        userId: StringOrObjectId,
        limit?: number,
        offset?: number
    ): Promise<IDeposit[]> {
        const response = await Deposit.find({
            userId: userId,
        }).sort({ createdAt: -1 }).skip(offset).limit(limit);
        return response;
    }

    export async function getDepositById(id: StringOrObjectId): Promise<any> {
        let deposit: IDeposit = await Deposit.findById(id).populate([{ path: "transferScreenshot" }]);
        return deposit
    }

    export async function updateDeposit(
        id: StringOrObjectId,
        data: Partial<DDeposit>
      ): Promise<IDeposit> {
        let user = await Deposit.findByIdAndUpdate(
          id,
          { $set: data },
          { new: true }
        ).populate([{ path: "transferScreenshot" }]);
        AppLogger.info(`Updated user, userID: ${user?._id}`);
    
        return user;
      }
    
}
