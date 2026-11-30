import {
    createFarm,
    updateFarm,
    deleteFarm,
    scopeFarmToFar,
    restoreFarm,
    getFarms,
    getFarmMap,
} from "../services/farm.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createFarmHandler = asyncHandler(async (req, res) => {
    const farm = await createFarm(await scopeFarmToFar(req.body, req.user), req.user?._id);

    return res.status(201).json({
        message: "Farm created successfully",
        farm,
    });
});

export const updateFarmHandler = asyncHandler(async (req, res) => {
    const farm = await updateFarm(req.params.id, await scopeFarmToFar(req.body, req.user));

    return res.status(200).json({
        message: "Farm updated successfully",
        farm,
    });
});

export const deleteFarmHandler = asyncHandler(async (req, res) => {
    const farm = await deleteFarm(req.params.id);

    return res.status(200).json({
        message: "Farm deleted successfully",
        farm,
    });
});

export const getFarmsHandler = asyncHandler(async (req, res) => {
    const { farms, pagination } = await getFarms(req.query);

    return res.status(200).json({
        message: "Farms fetched successfully",
        farms,
        pagination,
    });
});

export const getFarmMapHandler = asyncHandler(async (req, res) => {
    const { farms } = await getFarmMap(req.query);
    return res.status(200).json({ message: "Farm map fetched successfully", farms });
});

export const restoreFarmHandler = asyncHandler(async (req, res) => {
    const farm = await restoreFarm(req.params.id);

    return res.status(200).json({
        message: "Farm restored successfully",
        farm,
    });
});
