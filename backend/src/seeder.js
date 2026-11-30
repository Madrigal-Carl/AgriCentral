import "./config/env.js";
import mongoose from "mongoose";
import { seedMaintenance } from "./seeders/maintenance.seeder.js";
import { seedTitles } from "./seeders/title.seeder.js";
import Role from "./models/role.model.js";
import { syncRolesAndPermissions } from "./services/permission.service.js";

import { wipeAssociations, seedAssociations } from "./seeders/association.seeder.js";
import { wipeUsers, seedUsers } from "./seeders/user.seeder.js";
import { wipeFarmers, seedFarmers } from "./seeders/farmer.seeder.js";
import { wipeCrops, seedCrops } from "./seeders/crop.seeder.js";
import { wipeFarms, seedFarms } from "./seeders/farm.seeder.js";
import { wipeHarvests, seedHarvests } from "./seeders/harvest.seeder.js";
import { wipeLivestocks, seedLivestocks } from "./seeders/livestock.seeder.js";
import { wipeEquipments, seedEquipments } from "./seeders/equipment.seeder.js";
import { wipeReports, seedReports } from "./seeders/report.seeder.js";
import { wipeLogs, seedLogs } from "./seeders/log.seeder.js";
import { wipeRequests, seedRequests } from "./seeders/request.seeder.js";
import { wipeNotifications, seedNotifications } from "./seeders/notification.seeder.js";

// Order matters: each entry is listed after every seeder whose output it
// depends on, so foreign keys always point at documents that already
// exist by the time they're referenced.
//
//   Maintenance  -> verified locations and shared inventory reference data
//   Titles       -> generalized request/report titles (Maintenance lists)
//   Associations -> needs Maintenance
//   Users        -> needs Associations (one FAR per association)
//   Farmers      -> needs Associations
//   Crops        -> needs Farmers (association is copied from the farmer)
//   Farms        -> needs Associations, Farmers, Crops (each farm now
//                   comes with assignedFarmers + crops already embedded)
//   Harvests     -> needs Farms (crops embedded on each farm) and Crops
//   Livestock    -> needs Farmers
//   Equipment    -> needs Farmers
//   Reports      -> needs Farms, Livestock, Equipment (reported items are
//                   pulled from these) and Users (aew/coordinator approvers)
//   Requests     -> needs Livestock, Equipment (unassigned items only),
//                   Associations, and Users (coordinator/governor/head approvers)
//   Logs         -> needs all entities, Reports, Requests, and final assignments
//   Notifications -> needs Logs (the newest are copied to their recipients) and Users
//
// To add a new model seeder later: create seeders/xxx.seeder.js exporting
// wipeXxx()/seedXxx(context), import it above, and add one entry below in
// the right spot relative to what it depends on.
const SEEDERS = [
    // Wiping resets every role to its default permissions in constants/permissions.js.
    { name: "Roles & permissions", wipe: () => Role.deleteMany({}), seed: syncRolesAndPermissions },
    { name: "Maintenance", wipe: async () => {}, seed: seedMaintenance },
    { name: "Titles", wipe: async () => {}, seed: seedTitles },
    { name: "Associations", wipe: wipeAssociations, seed: seedAssociations },
    { name: "Users", wipe: wipeUsers, seed: seedUsers },
    { name: "Farmers", wipe: wipeFarmers, seed: seedFarmers },
    { name: "Crops", wipe: wipeCrops, seed: seedCrops },
    { name: "Farms", wipe: wipeFarms, seed: seedFarms },
    { name: "Harvests", wipe: wipeHarvests, seed: seedHarvests },
    { name: "Livestock", wipe: wipeLivestocks, seed: seedLivestocks },
    { name: "Equipment", wipe: wipeEquipments, seed: seedEquipments },
    { name: "Reports", wipe: wipeReports, seed: seedReports },
    { name: "Requests", wipe: wipeRequests, seed: seedRequests },
    { name: "Logs", wipe: wipeLogs, seed: seedLogs },
    { name: "Notifications", wipe: wipeNotifications, seed: seedNotifications },
];

async function runSeeders() {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri) {
        throw new Error("MONGO_URI is not set in your environment/.env file");
    }

    // Apply indexes explicitly after wiping so old duplicate positions cannot
    // cause an automatic index build to race the reset.
    await mongoose.connect(mongoUri, { autoIndex: false });
    console.log("Connected to MongoDB\n");

    console.log("Wiping existing data...");
    for (const seeder of [...SEEDERS].reverse()) {
        console.log(`- ${seeder.name}`);
        await seeder.wipe();
    }
    console.log("");

    console.log("Synchronizing database indexes...");
    for (const Model of Object.values(mongoose.models)) {
        // deleteMany() preserves old indexes. Reconcile changed partial filters
        // and obsolete definitions before creating the current schema indexes.
        const dropped = await Model.syncIndexes();
        console.log(`  ${Model.modelName}: indexes synchronized${dropped.length ? ` (replaced/removed: ${dropped.join(", ")})` : ""}.`);
    }
    console.log("");

    console.log("Seeding fresh data...");
    let context = {};
    for (const seeder of SEEDERS) {
        console.log(`--- ${seeder.name} ---`);
        const result = await seeder.seed(context);
        context = { ...context, ...result };
        console.log("");
    }

    console.log("All seeders completed.");
    await mongoose.disconnect();
}

runSeeders()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error("Seeding failed:", err);
        process.exit(1);
    });
