import {
    createFarmer,
    updateFarmer,
    deleteFarmer,
    restoreFarmer,
    getFarmers,
    getFarmersByAssociationId,
    getCropsByFarmerId,
} from "../services/farmer.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createFarmerHandler = asyncHandler(async (req, res) => {
    const farmer = await createFarmer(req.body, req.user?._id);

    return res.status(201).json({
        message: "Farmer created successfully",
        farmer,
    });
});

export const updateFarmerHandler = asyncHandler(async (req, res) => {
    const farmer = await updateFarmer(req.params.id, req.body);

    return res.status(200).json({
        message: "Farmer updated successfully",
        farmer,
    });
});

export const deleteFarmerHandler = asyncHandler(async (req, res) => {
    const farmer = await deleteFarmer(req.params.id);

    return res.status(200).json({
        message: "Farmer deleted successfully",
        farmer,
    });
});

export const getFarmersByAssociationIdHandler = asyncHandler(async (req, res) => {
    const farmers = await getFarmersByAssociationId(req.params.associationId);

    return res.status(200).json({
        message: "Farmers fetched successfully",
        farmers,
    });
});

export const getCropsByFarmerIdHandler = asyncHandler(async (req, res) => {
    const crops = await getCropsByFarmerId(req.params.id);

    return res.status(200).json({
        message: "Farmer's crops fetched successfully",
        crops,
    });
});

export const getFarmersHandler = asyncHandler(async (req, res) => {
    const { farmers, pagination } = await getFarmers(req.query);

    return res.status(200).json({
        message: "Farmers fetched successfully",
        farmers,
        pagination,
    });
});
export const restoreFarmerHandler = asyncHandler(async (req, res) => {
    const farmer = await restoreFarmer(req.params.id);

    return res.status(200).json({
        message: "Farmer restored successfully",
        farmer,
    });
});
