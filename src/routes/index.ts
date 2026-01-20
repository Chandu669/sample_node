import { Express, Request, Response } from "express";
import { initAdminRoutes } from "./admin";
import { initUserRoutes } from "./user";
import { initUploadRoutes } from "./upload";

export function initRoutes(app: Express) {
  /* TOP LEVEL */
  app.get("/api", (req: Request, res: Response) =>
    res.sendSuccess("ConmenGmall™ Api", "Success")
  );

  initAdminRoutes(app);
  initUserRoutes(app);
  initUploadRoutes(app);
  /* ALL INVALID REQUESTS */
  app.get("/", (req: Request, res: Response) => res.redirect(301, "/api"));
  app.all("*", (req: Request, res: Response) =>
    res.sendError("Route Not Found")
  );
}
