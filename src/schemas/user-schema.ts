import * as mongoose from "mongoose";
import { Schema } from "mongoose";
import * as bcrypt from "bcryptjs";
import { IUser } from "../models/user-model";
import Upload from "./upload-schema";

const jwt = require("jsonwebtoken");

export const UserSchemaOptions: mongoose.SchemaOptions = {
  _id: true,
  id: false,
  timestamps: true,
  skipVersioning: { key: true },
  strict: false,
  discriminatorKey: "role",
  toJSON: {
    getters: true,
    virtuals: true,
    transform: (doc, ret) => {
      // delete ret._id;
      delete ret.password;
    },
  },
};
export const userSchema = new mongoose.Schema(
  {
    username: {
      type: Schema.Types.String,
      required: true,
      minlength: 6,
      maxlength: 16,
    },
    password: {
      type: Schema.Types.String,
      required: true,
      minlength: 6,
      maxlength: 16,
      match: /^[a-zA-Z0-9]+$/,
    },
    profileImageId: {
      type: Schema.Types.ObjectId,
      require: false,
      ref: Upload.modelName,
    },
    withdrawalPassword: {
      type: Schema.Types.String,
      required: true,
      minlength: 6,
      maxlength: 16,
    },
    role: {
      type: Schema.Types.String,
      required: true,
    },
    invitationCode: {
      type: Schema.Types.String,
      required: true,
    },
    verifiedStatus: {
      type: Schema.Types.String,
      require: false,
    },
    adminApproved: {
      type: Schema.Types.Boolean,
      required: false
    },
    blockedByAdmin: {
      type: Schema.Types.Boolean,
      required: false
    },
    totalAmount: {
      type: Schema.Types.Number,
      required: true,
    }
  },
  UserSchemaOptions
);

userSchema.virtual("profileImage", {
  ref: "Upload",
  localField: "profileImageId",
  foreignField: "_id",
  justOne: true,
});

userSchema.pre("save", function (next) {
  const user: any = this;

  // only hash the password if it has been modified (or is new)
  if (!user.isModified("password")) return next();

  // generate a salt
  // noinspection JSIgnoredPromiseFromCall
  bcrypt.genSalt(10, function (err, salt) {
    if (err) return next(err);

    // hash the password using our new salt
    // noinspection JSIgnoredPromiseFromCall
    bcrypt.hash(user.password, salt, function (err, hash) {
      if (err) return next(err);

      user.password = hash;
      next();
    });
  });
});

// @ts-ignore
userSchema.methods.createAccessToken = function (this: IUser) {
  return jwt.sign({ user_id: this._id }, process.env.JWT_SECRET);
};

userSchema.methods.comparePassword = function (
  password: any
): Promise<boolean> {
  return new Promise((resolve, reject) => {
    // noinspection JSIgnoredPromiseFromCall
    // @ts-ignore
    bcrypt.compare(password, this.password, function (err, isMatch) {
      if (err) {
        return reject(err);
      }
      return resolve(isMatch);
    });
  });
};




const User = mongoose.model<IUser>("User", userSchema);
export default User;
