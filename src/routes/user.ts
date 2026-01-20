import { Express } from "express";
import { UserEp } from "../end-point/user-ep";
import { Authentication } from "../middleware/authentication";

export function initUserRoutes(app: Express) {
  app.post("/api/public/register", UserEp.registerUser);
  app.post("/api/public/login", UserEp.userLogin);
  app.get("/api/auth/me", Authentication.customerSuperAdminVerification, UserEp.getMe);
  app.post("/api/auth/updateProfileImage", Authentication.customerVerification, UserEp.updateProfileImage);
}
