import {
    createUser,
    updateUser,
    deleteUser,
    restoreUser,
    denyUser,
    getUsers,
} from "../services/user.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createUserHandler = asyncHandler(async (req, res) => {
    const user = await createUser(req.body, req.user._id);

    return res.status(201).json({
        message: "User created successfully",
        user,
    });
});

export const updateUserHandler = asyncHandler(async (req, res) => {
    const user = await updateUser(req.params.id, req.body, req.user);

    return res.status(200).json({
        message: "User updated successfully",
        user,
    });
});

export const deleteUserHandler = asyncHandler(async (req, res) => {
    const user = await deleteUser(req.params.id, req.user._id);

    return res.status(200).json({
        message: "User archived successfully",
        user,
    });
});

export const restoreUserHandler = asyncHandler(async (req, res) => {
    const user = await restoreUser(req.params.id);
    return res.status(200).json({ message: "User restored successfully", user });
});

export const denyUserHandler = asyncHandler(async (req, res) => {
    const user = await denyUser(req.params.id, req.body.reason);
    return res.status(200).json({ message: "Registration denied", user });
});

export const getUsersHandler = asyncHandler(async (req, res) => {
    const { users, pagination } = await getUsers(req.query);

    return res.status(200).json({
        message: "Users fetched successfully",
        users,
        pagination,
    });
});