import { ENV } from "@/config/env";
import { authMockService } from "./mock/auth.mock";
import { sgaProfileMockService } from "./mock/sga-profile.mock";
import { ukmProfileMockService } from "./mock/ukm-profile.mock";
import { cakfestMockService } from "./mock/cakfest.mock";

/**
 * Titik pusat akses data CMS.
 * Selama unintegrated (VITE_DATA_MODE="mock"), seluruh service diarahkan ke MockAdapter.
 * Saat fase integrasi BE tiba, cukup ganti implementasi ke ApiAdapter (gatewayRequest).
 */
export const services = {
  mode: ENV.DATA_MODE,
  auth: authMockService,
  sgaProfile: sgaProfileMockService,
  ukmProfile: ukmProfileMockService,
  cakfest: cakfestMockService,
};
