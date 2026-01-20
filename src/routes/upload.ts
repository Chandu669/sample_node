import { Express } from "express";
import { UploadEp} from "../end-point/upload-ep";

export function initUploadRoutes(app: Express) {
    app.get('/api/public/file/:imageId/:name', UploadEp.getImageFromId);
}